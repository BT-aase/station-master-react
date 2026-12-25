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

/**
 * Maps the backend timing interpretation into the presentation model used by the timing component.
 * The backend remains authoritative for timing decisions; this helper formats UTC instants in
 * London time and builds display labels/styles without falling back to raw event timestamps.
 */
export const getTimingPresentation = (timingInterpretation) => {
  const timing =
    timingInterpretation && typeof timingInterpretation === "object"
      ? timingInterpretation
      : {};

  if (timing.state === "cancelled") {
    // Do not show an actual/expected primary time after cancellation; keep schedule only as context.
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

    // The backend has already chosen the source and calculated comparison; only build display text.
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
    // A scheduled primary is shown once, without implying an update or a performance comparison.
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
