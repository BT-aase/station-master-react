const clockTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const formatClockTime = (instant) =>
  clockTimeFormatter.format(new Date(instant));

const formatComparison = (label, comparison) => {
  if (comparison.kind === "on-time") return `${label} · On time`;
  return `${label} · ${comparison.minutes} min ${comparison.kind}`;
};

const emptyPresentation = () => ({
  state: "none",
  primary: null,
  secondaryText: null,
  status: null,
  scheduled: null,
});

export const getTimingPresentation = (timingInterpretation) => {
  const timing =
    timingInterpretation && typeof timingInterpretation === "object"
      ? timingInterpretation
      : {};

  if (timing.state === "cancelled") {
    return {
      state: "cancelled",
      primary: null,
      secondaryText: "Cancelled",
      status: null,
      scheduled: timing.scheduledInstant
        ? {
            time: formatClockTime(timing.scheduledInstant),
            style: "cancelled",
          }
        : null,
    };
  }

  if (timing.state === "updated") {
    const label = timing.primarySource === "actual" ? "Actual" : "Expected";

    return {
      state: "updated",
      primary: {
        kind: timing.primarySource,
        time: formatClockTime(timing.primaryInstant),
      },
      secondaryText: timing.comparison
        ? formatComparison(label, timing.comparison)
        : label,
      status: timing.comparison,
      scheduled: timing.scheduledInstant
        ? {
            time: formatClockTime(timing.scheduledInstant),
            style: "normal",
          }
        : null,
    };
  }

  if (timing.state === "scheduled-only") {
    return {
      state: "scheduled-only",
      primary: {
        kind: timing.primarySource,
        time: formatClockTime(timing.primaryInstant),
      },
      secondaryText: "No updated time available",
      status: null,
      scheduled: null,
    };
  }

  return emptyPresentation();
};
