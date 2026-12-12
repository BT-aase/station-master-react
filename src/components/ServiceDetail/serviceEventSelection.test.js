import { getStopTimings, isValidStopIndex } from "./serviceEventSelection";

const makeEvent = (time = "10:00") => {
  if (!time) return null;

  const instant = `2026-01-15T${time}:00.000Z`;
  return {
    timingInterpretation: {
      state: "scheduled-only",
      primarySource: "scheduled",
      primaryInstant: instant,
      scheduledInstant: instant,
      comparison: null,
      timestampStatus: {
        scheduleAdvertised: "valid",
        realtimeActual: "missing",
        realtimeForecast: "missing",
      },
    },
  };
};

const makeStop = (arrivalTime = "10:00", departureTime = "10:05") => ({
  arrival: makeEvent(arrivalTime),
  departure: makeEvent(departureTime),
  hasArrived: true,
  hasDeparted: true,
});

const labelsAt = (stop, index, selectedStation, stopsLength, boardType) =>
  getStopTimings({
    stop,
    index,
    selectedStation,
    stopsLength,
    boardType,
  }).map(({ label }) => label);

describe("getStopTimings", () => {
  test.each([
    ["a", 1, ["Departure"]],
    ["a", 2, ["Arrival"]],
    ["a", 3, ["Arrival"]],
    ["d", 1, ["Departure"]],
    ["d", 2, ["Departure"]],
    ["d", 3, ["Arrival"]],
  ])(
    "board type %s selects the expected event at stop %i",
    (type, index, expected) => {
      expect(labelsAt(makeStop(), index, 2, 5, type)).toEqual(expected);
    },
  );

  test("no board context uses endpoint events and both intermediate events", () => {
    const stop = makeStop();

    expect(labelsAt(stop, 0, null, 5, null)).toEqual(["Departure"]);
    expect(labelsAt(stop, 2, null, 5, null)).toEqual(["Arrival", "Departure"]);
    expect(labelsAt(stop, 4, null, 5, null)).toEqual(["Arrival"]);
  });

  test("index zero is a valid selected station", () => {
    expect(isValidStopIndex(0, 3)).toBe(true);
    expect(labelsAt(makeStop(), 0, 0, 3, "a")).toEqual(["Arrival"]);
  });

  test("invalid context falls back to independent-service rules", () => {
    expect(labelsAt(makeStop(), 2, 2, 5, "invalid")).toEqual([
      "Arrival",
      "Departure",
    ]);
    expect(labelsAt(makeStop(), 2, null, 5, "d")).toEqual([
      "Arrival",
      "Departure",
    ]);
    expect(isValidStopIndex(5, 5)).toBe(false);
    expect(labelsAt(makeStop(), 2, 5, 5, "d")).toEqual([
      "Arrival",
      "Departure",
    ]);
  });

  test("does not substitute another event when the selected event is missing", () => {
    const stop = makeStop(null, "10:05");

    expect(labelsAt(stop, 2, 2, 5, "a")).toEqual([]);
  });

  test("omits an event when the backend interpretation has no displayable timing", () => {
    const stop = {
      ...makeStop(),
      arrival: {
        timingInterpretation: {
          state: "none",
          primarySource: "none",
          primaryInstant: null,
          scheduledInstant: null,
          comparison: null,
        },
      },
    };

    expect(labelsAt(stop, 2, 2, 5, "a")).toEqual([]);
  });

  test("uses backend interpretation instead of legacy raw event fields", () => {
    const stop = {
      ...makeStop(),
      arrival: {
        scheduledTime: "Unknown",
        expectedTime: "Unknown",
        timingInterpretation: makeEvent().timingInterpretation,
      },
    };

    expect(labelsAt(stop, 2, 2, 5, "a")).toEqual(["Arrival"]);
  });

  test("keeps a cancelled selected event visible without any times", () => {
    const stop = {
      ...makeStop(),
      arrival: {
        timingInterpretation: {
          state: "cancelled",
          primarySource: "none",
          primaryInstant: null,
          scheduledInstant: null,
          comparison: null,
        },
      },
    };

    expect(labelsAt(stop, 2, 2, 5, "a")).toEqual(["Arrival"]);
  });
});
