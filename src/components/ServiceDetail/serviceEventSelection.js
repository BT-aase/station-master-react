import { getTimingPresentation } from "./serviceTimingPresentation";

export const isValidStopIndex = (index, stopsLength) =>
  Number.isInteger(index) && index >= 0 && index < stopsLength;

/**
 * Selects which stop events to display based on board navigation context and route position.
 * Timing interpretation stays with the backend; this function chooses arrival/departure events
 * and passes their interpretation to the presentation helper.
 * Returns labeled entries only for events with a displayable timing state.
 */
export const getStopTimings = ({
  stop,
  index,
  selectedStation,
  stopsLength,
  boardType,
}) => {
  if (!isValidStopIndex(index, stopsLength)) return [];

  // A selected station is directional context only when its index and the board type are valid.
  const hasBoardContext =
    isValidStopIndex(selectedStation, stopsLength) &&
    (boardType === "a" || boardType === "d");

  let eventTypes;

  // Without valid board context, use route position:
  // departure at origin, arrival at destination, both at intermediate stops.
  if (hasBoardContext) {
    // Before the selected stop show departure; after it show arrival; at it match the board type.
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
