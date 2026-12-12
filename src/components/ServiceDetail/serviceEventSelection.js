import { getTimingPresentation } from "./serviceTimingPresentation";

export const isValidStopIndex = (index, stopsLength) =>
  Number.isInteger(index) && index >= 0 && index < stopsLength;

export const getStopTimings = ({
  stop,
  index,
  selectedStation,
  stopsLength,
  boardType,
}) => {
  if (!isValidStopIndex(index, stopsLength)) return [];

  const hasBoardContext =
    isValidStopIndex(selectedStation, stopsLength) &&
    (boardType === "a" || boardType === "d");

  let eventTypes;

  if (hasBoardContext) {
    if (index < selectedStation) {
      eventTypes = ["departure"];
    } else if (index > selectedStation) {
      eventTypes = ["arrival"];
    } else {
      eventTypes = [boardType === "a" ? "arrival" : "departure"];
    }
  } else if (index === 0) {
    eventTypes = ["departure"];
  } else if (index === stopsLength - 1) {
    eventTypes = ["arrival"];
  } else {
    eventTypes = ["arrival", "departure"];
  }

  return eventTypes.flatMap((eventType) => {
    const timing = stop[eventType];
    const presentation = getTimingPresentation(
      timing?.timingInterpretation,
    );
    if (presentation.state === "none") return [];

    return [
      {
        label: eventType === "arrival" ? "Arrival" : "Departure",
        timing,
        presentation,
      },
    ];
  });
};
