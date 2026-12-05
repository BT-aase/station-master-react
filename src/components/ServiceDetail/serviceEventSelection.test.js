import { getStopTimings, isValidStopIndex } from "./serviceEventSelection";

const toTimestamp = (time) => (time ? `2026-01-15T${time}:00Z` : null);

const makeStop = (arrivalTime = "10:00", departureTime = "10:05") => ({
  arrival: arrivalTime ? { scheduledTime: toTimestamp(arrivalTime) } : null,
  departure: departureTime
    ? { scheduledTime: toTimestamp(departureTime) }
    : null,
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

  test("does not display an event with no displayable time", () => {
    const stop = {
      ...makeStop(),
      arrival: {
        scheduledTime: null,
        expectedTime: null,
        actualTime: null,
      },
    };

    expect(labelsAt(stop, 2, 2, 5, "a")).toEqual([]);
  });

  test("does not display an event with Unknown expected time and no schedule", () => {
    const stop = {
      ...makeStop(),
      arrival: { scheduledTime: null, expectedTime: "Unknown" },
    };

    expect(labelsAt(stop, 2, 2, 5, "a")).toEqual([]);
  });

  test("does not display an event with Unknown schedule and no update", () => {
    const stop = {
      ...makeStop(),
      arrival: { scheduledTime: "Unknown" },
    };

    expect(labelsAt(stop, 2, 2, 5, "a")).toEqual([]);
  });

  test.each([
    ["2026-01-15T10:00:00Z", "Unknown"],
    ["Unknown", "2026-01-15T10:00:00Z"],
  ])(
    "displays an event when one time is valid and the other is Unknown",
    (scheduledTime, expectedTime) => {
      const stop = {
        ...makeStop(),
        arrival: { scheduledTime, expectedTime },
      };

      expect(labelsAt(stop, 2, 2, 5, "a")).toEqual(["Arrival"]);
    },
  );

  test("keeps a cancelled selected event visible without any times", () => {
    const stop = {
      ...makeStop(),
      arrival: { isCancelled: true },
    };

    expect(labelsAt(stop, 2, 2, 5, "a")).toEqual(["Arrival"]);
  });
});
