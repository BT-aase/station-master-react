import "./ServiceEventTiming.scss";

const ServiceEventTiming = ({ presentation, className = "" }) => {
  if (!presentation || presentation.state === "none") return null;

  const classes = ["eventTiming", className].filter(Boolean).join(" ");
  const secondaryClass = presentation.status
    ? `eventTiming__secondary--${presentation.status.kind}`
    : presentation.state === "cancelled"
      ? "eventTiming__secondary--cancelled"
      : "";

  return (
    <div className={classes}>
      {presentation.primary && (
        <div className="eventTiming__primary">
          {presentation.primary.time}
        </div>
      )}
      {presentation.secondaryText && (
        <div className={`eventTiming__secondary ${secondaryClass}`.trim()}>
          {presentation.secondaryText}
        </div>
      )}
      {presentation.scheduled && (
        <div className="eventTiming__scheduled">
          <span>Scheduled: </span>
          <span
            className={`eventTiming__scheduledTime ${
              presentation.scheduled.style === "cancelled"
                ? "eventTiming__scheduledTime--cancelled"
                : ""
            }`.trim()}
          >
            {presentation.scheduled.time}
          </span>
        </div>
      )}
    </div>
  );
};

export default ServiceEventTiming;
