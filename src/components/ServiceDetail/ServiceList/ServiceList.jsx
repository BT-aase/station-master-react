import "./ServiceList.scss";
import {
  getStopTimings,
  isValidStopIndex,
} from "../serviceEventSelection";
import ServiceEventTiming from "../ServiceEventTiming";

const ServiceList = ({ service, boardType }) => {
  const selectedStation = service.selectedStation;
  const hasSelectedStation = isValidStopIndex(
    selectedStation,
    service.stops.length,
  );

  const getStopColor = (index) => {
    if (!hasSelectedStation) return "";
    if (index < selectedStation) return "before";
    if (index > selectedStation) return "after";
    return "";
  };

  const getSegmentColor = (startIndex) => {
    if (!hasSelectedStation) return "";
    return startIndex < selectedStation ? "before" : "after";
  };

  const generateStop = (stop, index) => {
    const isOrigin = index === 0;
    const isDestination = index === service.stops.length - 1;
    const isSelected = service.selectedStation === index;
    const previousStop = index > 0 ? service.stops[index - 1] : null;

    const markerSize =
      isOrigin || isDestination || isSelected ? "1.875em" : "1.375em";
    const color = getStopColor(index);
    const timings = getStopTimings({
      stop,
      index,
      selectedStation,
      stopsLength: service.stops.length,
      boardType,
    });

    return (
      <div
        className="contain"
        key={`${stop.name || "stop"}-${index}`}
      >
        <div className="timeContainer">
          <div className={stop.status}>
            {typeof stop.hasDeparted !== "undefined"
              ? stop.hasDeparted && <span>Departed</span>
              : stop.hasArrived && <span>Arrived</span>}
            {timings.map(({ label, presentation }) => (
              <div className="eventTimingItem" key={label}>
                <span className="eventTimingLabel">{label}</span>
                <ServiceEventTiming presentation={presentation} />
              </div>
            ))}
          </div>
        </div>
        <div className="timelineCell">
          {previousStop && (
            <span
              className={`lineSegment incoming ${getSegmentColor(index - 1)} ${
                previousStop.hasDeparted ? "departed" : "notDeparted"
              }`}
            />
          )}
          <div
            className={`stopMarker ${color}`}
            style={{
              "--marker-size": markerSize,
            }}
          />
          {!isDestination && (
            <span
              className={`lineSegment outgoing ${getSegmentColor(index)} ${
                stop.hasDeparted ? "departed" : "notDeparted"
              }`}
            />
          )}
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
