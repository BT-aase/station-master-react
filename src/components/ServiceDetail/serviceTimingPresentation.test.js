import { getTimingPresentation } from "./serviceTimingPresentation";

const makeInterpretation = (overrides = {}) => ({
  state: "updated",
  primarySource: "actual",
  primaryInstant: "2026-01-15T20:35:00.000Z",
  scheduledInstant: "2026-01-15T20:30:00.000Z",
  comparison: { kind: "late", minutes: 5 },
  timestampStatus: {
    scheduleAdvertised: "valid",
    realtimeActual: "valid",
    realtimeForecast: "missing",
  },
  ...overrides,
});

describe("getTimingPresentation", () => {
  test("presents actual time and backend lateness comparison", () => {
    expect(getTimingPresentation(makeInterpretation())).toEqual({
      state: "updated",
      primary: { kind: "actual", time: "20:35" },
      secondaryText: "Actual · 5 min late",
      status: { kind: "late", minutes: 5 },
      scheduled: { time: "20:30", style: "normal" },
    });
  });

  test("presents expected time and backend early comparison", () => {
    expect(
      getTimingPresentation(
        makeInterpretation({
          primarySource: "expected",
          primaryInstant: "2026-01-15T20:26:00.000Z",
          comparison: { kind: "early", minutes: 4 },
        }),
      ),
    ).toEqual({
      state: "updated",
      primary: { kind: "expected", time: "20:26" },
      secondaryText: "Expected · 4 min early",
      status: { kind: "early", minutes: 4 },
      scheduled: { time: "20:30", style: "normal" },
    });
  });

  test("uses backend on-time comparison", () => {
    expect(
      getTimingPresentation(
        makeInterpretation({
          comparison: { kind: "on-time", minutes: 0 },
        }),
      ).secondaryText,
    ).toBe("Actual · On time");
  });

  test.each(["actual", "expected"])(
    "labels updated-only %s time without a comparison",
    (primarySource) => {
      const label = primarySource === "actual" ? "Actual" : "Expected";

      expect(
        getTimingPresentation(
          makeInterpretation({
            primarySource,
            scheduledInstant: null,
            comparison: null,
          }),
        ),
      ).toEqual({
        state: "updated",
        primary: { kind: primarySource, time: "20:35" },
        secondaryText: label,
        status: null,
        scheduled: null,
      });
    },
  );

  test("presents scheduled-only time without implying an update", () => {
    expect(
      getTimingPresentation(
        makeInterpretation({
          state: "scheduled-only",
          primarySource: "scheduled",
          primaryInstant: "2026-01-15T20:30:00.000Z",
          scheduledInstant: "2026-01-15T20:30:00.000Z",
          comparison: null,
          timestampStatus: {
            scheduleAdvertised: "valid",
            realtimeActual: "missing",
            realtimeForecast: "missing",
          },
        }),
      ),
    ).toEqual({
      state: "scheduled-only",
      primary: { kind: "scheduled", time: "20:30" },
      secondaryText: "No updated time available",
      status: null,
      scheduled: null,
    });
  });

  test("returns no time for a backend none state", () => {
    expect(
      getTimingPresentation(
        makeInterpretation({
          state: "none",
          primarySource: "none",
          primaryInstant: null,
          scheduledInstant: null,
          comparison: null,
          timestampStatus: {
            scheduleAdvertised: "invalid",
            realtimeActual: "ambiguous",
            realtimeForecast: "missing",
          },
        }),
      ),
    ).toEqual({
      state: "none",
      primary: null,
      secondaryText: null,
      status: null,
      scheduled: null,
    });
  });

  test("returns no time when the interpretation is missing", () => {
    expect(getTimingPresentation(null)).toEqual({
      state: "none",
      primary: null,
      secondaryText: null,
      status: null,
      scheduled: null,
    });
  });

  test("presents cancellation with scheduled time struck-through styling", () => {
    expect(
      getTimingPresentation(
        makeInterpretation({
          state: "cancelled",
          primarySource: "none",
          primaryInstant: null,
          scheduledInstant: "2026-01-15T20:30:00.000Z",
          comparison: null,
        }),
      ),
    ).toEqual({
      state: "cancelled",
      primary: null,
      secondaryText: "Cancelled",
      status: null,
      scheduled: { time: "20:30", style: "cancelled" },
    });
  });

  test("presents cancellation even without scheduled time", () => {
    expect(
      getTimingPresentation(
        makeInterpretation({
          state: "cancelled",
          primarySource: "none",
          primaryInstant: null,
          scheduledInstant: null,
          comparison: null,
        }),
      ),
    ).toEqual({
      state: "cancelled",
      primary: null,
      secondaryText: "Cancelled",
      status: null,
      scheduled: null,
    });
  });

  test("formats backend-normalized winter instants in London time", () => {
    expect(
      getTimingPresentation(
        makeInterpretation({
          primaryInstant: "2026-01-15T12:05:00.000Z",
          scheduledInstant: "2026-01-15T12:00:00.000Z",
          comparison: { kind: "late", minutes: 5 },
        }),
      ).primary,
    ).toEqual({ kind: "actual", time: "12:05" });
  });

  test("formats backend-normalized summer instants in London time", () => {
    expect(
      getTimingPresentation(
        makeInterpretation({
          primarySource: "expected",
          primaryInstant: "2026-07-15T11:05:00.000Z",
          scheduledInstant: "2026-07-15T11:00:00.000Z",
          comparison: { kind: "late", minutes: 5 },
        }),
      ),
    ).toMatchObject({
      primary: { kind: "expected", time: "12:05" },
      scheduled: { time: "12:00", style: "normal" },
    });
  });
});
