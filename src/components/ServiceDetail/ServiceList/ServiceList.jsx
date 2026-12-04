import "./ServiceList.scss";

const ServiceList = ({ service }) => {
  const displayTime = (scheduledTime, realTime, hasDeparted) => {
    if (!scheduledTime || !realTime || realTime === "Unknown") {
      return null;
    }

    if (
      parseInt(scheduledTime.replace(":", ""), 10) <
      parseInt(realTime.replace(":", ""), 10)
    ) {
      return (
        <div className="late">
          <span>
            {!hasDeparted && "Expected"} {realTime}
          </span>
        </div>
      );
    }

    return (
      <div className="onTime">
        <span>On Time</span>
      </div>
    );
  };

  const generateStop = (stop, index) => {
    const isOrigin = index === 0;
    const isDestination = index === service.stops.length - 1;
    const isSelected = service.selectedStation === index;
    const isBefore =
      service.selectedStation !== null && index < service.selectedStation;
    const isAfter =
      service.selectedStation !== null && index > service.selectedStation;

    const markerSize =
      isOrigin || isDestination || isSelected ? "1.875em" : "1.375em";
    const adjustMargin = markerSize === "1.375em" ? "0.25em" : 0;
    const color = isBefore ? "before" : isAfter ? "after" : "";

    return (
      <div
        className="contain"
        key={`${stop.name || "stop"}-${index}`}
      >
        <div className="stopContainer">
          <div className="timeContainer">
            <span>{stop.bookedTime}</span>
            <div className={stop.status}>
              {typeof stop.hasDeparted !== "undefined"
                ? stop.hasDeparted && <span>Departed</span>
                : stop.hasArrived && <span>Arrived</span>}
              {displayTime(
                stop.bookedTime,
                stop.realTime,
                stop.hasDeparted,
              )}
            </div>
          </div>
          {!isDestination && (
            <div
              className={`lineSegment ${color} ${
                stop.hasDeparted ? "departed" : "notDeparted"
              }`}
            />
          )}
          <div
            className={`stopMarker ${color}`}
            style={{
              "--marker-size": markerSize,
              "--adjust-margin": adjustMargin,
            }}
          />
        </div>
        <div className="stationContainer">
          <span className="stationName">{stop.name}</span>
          {stop.platform !== undefined && (
            <span>{`Platform ${stop.platform}`}</span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="map">
      {service.stops.map((stop, index) => generateStop(stop, index))}
    </div>
  );
};


export default ServiceList;
