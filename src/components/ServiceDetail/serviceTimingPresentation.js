const TIME_ZONE = "Europe/London";
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

const zonedDateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

const clockTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const ISO_DATE_TIME_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(Z|[+-]\d{2}:\d{2})?$/;

const toUtcMillis = ({ year, month, day, hour, minute, second, millisecond }) => {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, millisecond);
  return date.getTime();
};

const getParts = (timestamp) => {
  const values = zonedDateTimeFormatter.formatToParts(new Date(timestamp));
  const get = (type) => Number(values.find((part) => part.type === type)?.value);

  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
};

const sameLocalTime = (left, right) =>
  left.year === right.year &&
  left.month === right.month &&
  left.day === right.day &&
  left.hour === right.hour &&
  left.minute === right.minute &&
  left.second === right.second;

const getLondonOffset = (timestamp) => {
  const parts = getParts(timestamp);
  const secondAlignedTimestamp = Math.floor(timestamp / 1000) * 1000;

  return (
    toUtcMillis({
      ...parts,
      millisecond: 0,
    }) - secondAlignedTimestamp
  );
};

const resolveOffsetlessTimestamp = (parts, wallClockMillis) => {
  const probeOffsets = [
    getLondonOffset(wallClockMillis - 36 * HOUR_MS),
    getLondonOffset(wallClockMillis),
    getLondonOffset(wallClockMillis + 36 * HOUR_MS),
  ];
  const candidates = new Set(
    probeOffsets
      .map((offset) => wallClockMillis - offset)
      .filter((timestamp) =>
        sameLocalTime(getParts(timestamp), parts),
      ),
  );

  return candidates.size === 1 ? [...candidates][0] : null;
};

const parseTimestamp = (value) => {
  if (
    typeof value !== "string" ||
    value.trim() === "" ||
    value.trim() === "Unknown"
  ) {
    return null;
  }

  const match = ISO_DATE_TIME_PATTERN.exec(value);
  if (!match) return null;

  const [
    ,
    yearText,
    monthText,
    dayText,
    hourText,
    minuteText,
    secondText = "0",
    fractionText = "",
    offsetText,
  ] = match;
  const parts = {
    year: Number(yearText),
    month: Number(monthText),
    day: Number(dayText),
    hour: Number(hourText),
    minute: Number(minuteText),
    second: Number(secondText),
    millisecond: Number(fractionText.padEnd(3, "0").slice(0, 3) || 0),
  };
  const lastDayOfMonth = new Date(0);
  lastDayOfMonth.setUTCFullYear(parts.year, parts.month, 0);
  const daysInMonth = lastDayOfMonth.getUTCDate();

  if (
    parts.month < 1 ||
    parts.month > 12 ||
    parts.day < 1 ||
    parts.day > daysInMonth ||
    parts.hour > 23 ||
    parts.minute > 59 ||
    parts.second > 59
  ) {
    return null;
  }

  const wallClockMillis = toUtcMillis(parts);
  let timestamp;

  if (!offsetText) {
    timestamp = resolveOffsetlessTimestamp(parts, wallClockMillis);
  } else if (offsetText === "Z") {
    timestamp = wallClockMillis;
  } else {
    const offsetMatch = /^([+-])(\d{2}):(\d{2})$/.exec(offsetText);
    if (!offsetMatch) return null;

    const offsetHours = Number(offsetMatch[2]);
    const offsetMinutes = Number(offsetMatch[3]);
    if (
      offsetHours > 14 ||
      offsetMinutes > 59 ||
      (offsetHours === 14 && offsetMinutes !== 0)
    ) {
      return null;
    }

    const direction = offsetMatch[1] === "+" ? 1 : -1;
    const offsetMillis =
      direction * (offsetHours * 60 + offsetMinutes) * MINUTE_MS;
    timestamp = wallClockMillis - offsetMillis;
  }

  return Number.isFinite(timestamp) ? { timestamp } : null;
};

const formatClockTime = (timestamp) =>
  clockTimeFormatter.format(new Date(timestamp));

const getComparison = (primary, scheduled) => {
  const difference = primary.timestamp - scheduled.timestamp;
  const roundedMinutes =
    Math.sign(difference) *
    Math.round(Math.abs(difference) / MINUTE_MS);

  if (roundedMinutes === 0) return { kind: "on-time", minutes: 0 };
  if (roundedMinutes > 0) return { kind: "late", minutes: roundedMinutes };
  return { kind: "early", minutes: Math.abs(roundedMinutes) };
};

const formatComparison = (label, comparison) => {
  if (comparison.kind === "on-time") return `${label} · On time`;
  return `${label} · ${comparison.minutes} min ${comparison.kind}`;
};

export const getTimingPresentation = (event) => {
  const timing = event && typeof event === "object" ? event : {};
  const scheduled = parseTimestamp(timing.scheduledTime);

  if (timing.isCancelled === true) {
    return {
      state: "cancelled",
      primary: null,
      secondaryText: "Cancelled",
      status: null,
      scheduled: scheduled
        ? { time: formatClockTime(scheduled.timestamp), style: "cancelled" }
        : null,
    };
  }

  const actual = parseTimestamp(timing.actualTime);
  const expected = actual ? null : parseTimestamp(timing.expectedTime);
  const updated = actual || expected;

  if (updated) {
    const kind = actual ? "actual" : "expected";
    const label = actual ? "Actual" : "Expected";
    const status = scheduled ? getComparison(updated, scheduled) : null;

    return {
      state: "updated",
      primary: { kind, time: formatClockTime(updated.timestamp) },
      secondaryText: status ? formatComparison(label, status) : label,
      status,
      scheduled: scheduled
        ? { time: formatClockTime(scheduled.timestamp), style: "normal" }
        : null,
    };
  }

  if (scheduled) {
    return {
      state: "scheduled-only",
      primary: {
        kind: "scheduled",
        time: formatClockTime(scheduled.timestamp),
      },
      secondaryText: "No updated time available",
      status: null,
      scheduled: null,
    };
  }

  return {
    state: "none",
    primary: null,
    secondaryText: null,
    status: null,
    scheduled: null,
  };
};
