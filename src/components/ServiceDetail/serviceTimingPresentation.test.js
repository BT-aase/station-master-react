import { getTimingPresentation } from "./serviceTimingPresentation";

describe("getTimingPresentation", () => {
  test("uses actual time and reports lateness against scheduled time", () => {
    expect(
      getTimingPresentation({
        actualTime: "2026-01-15T20:35:00Z",
        scheduledTime: "2026-01-15T20:30:00Z",
      }),
    ).toEqual({
      state: "updated",
      primary: { kind: "actual", time: "20:35" },
      secondaryText: "Actual · 5 min late",
      status: { kind: "late", minutes: 5 },
      scheduled: { time: "20:30", style: "normal" },
    });
  });

  test("uses expected time and reports an early event", () => {
    expect(
      getTimingPresentation({
        expectedTime: "2026-01-15T20:26:00Z",
        scheduledTime: "2026-01-15T20:30:00Z",
      }).secondaryText,
    ).toBe("Expected · 4 min early");
  });

  test("reports on time when the rounded difference is zero", () => {
    expect(
      getTimingPresentation({
        actualTime: "2026-01-15T20:30:20Z",
        scheduledTime: "2026-01-15T20:30:00Z",
      }).secondaryText,
    ).toBe("Actual · On time");
  });

  test("actual time takes precedence over expected time", () => {
    expect(
      getTimingPresentation({
        actualTime: "2026-01-15T20:31:00Z",
        expectedTime: "2026-01-15T20:40:00Z",
        scheduledTime: "2026-01-15T20:30:00Z",
      }).primary,
    ).toEqual({ kind: "actual", time: "20:31" });
  });

  test("shows scheduled time when no updated time is available", () => {
    expect(
      getTimingPresentation({
        scheduledTime: "2026-01-15T20:30:00Z",
      }),
    ).toEqual({
      state: "scheduled-only",
      primary: { kind: "scheduled", time: "20:30" },
      secondaryText: "No updated time available",
      status: null,
      scheduled: null,
    });
  });

  test.each([
    ["actualTime", "actual"],
    ["expectedTime", "expected"],
  ])("labels an updated-only %s without comparison", (field, kind) => {
    expect(
      getTimingPresentation({
        [field]: "2026-01-15T20:30:00Z",
      }),
    ).toEqual({
      state: "updated",
      primary: { kind, time: "20:30" },
      secondaryText: kind === "actual" ? "Actual" : "Expected",
      status: null,
      scheduled: null,
    });
  });

  test("returns no time when all timing fields are missing or invalid", () => {
    expect(
      getTimingPresentation({
        actualTime: "Unknown",
        expectedTime: "",
        scheduledTime: null,
      }),
    ).toEqual({
      state: "none",
      primary: null,
      secondaryText: null,
      status: null,
      scheduled: null,
    });
  });

  test("falls back to expected time when actual time is invalid", () => {
    expect(
      getTimingPresentation({
        actualTime: "not-a-timestamp",
        expectedTime: "2026-01-15T20:35:00Z",
        scheduledTime: "2026-01-15T20:30:00Z",
      }).primary,
    ).toEqual({ kind: "expected", time: "20:35" });
  });

  test("does not compare against an invalid scheduled time", () => {
    expect(
      getTimingPresentation({
        actualTime: "2026-01-15T20:35:00Z",
        scheduledTime: "invalid",
      }),
    ).toEqual({
      state: "updated",
      primary: { kind: "actual", time: "20:35" },
      secondaryText: "Actual",
      status: null,
      scheduled: null,
    });
  });

  test("does not use estimated time as a substitute", () => {
    expect(
      getTimingPresentation({
        estimatedTime: "2026-01-15T20:35:00Z",
        scheduledTime: null,
      }).state,
    ).toBe("none");
  });

  test("suppresses updated times and status for a cancelled event", () => {
    expect(
      getTimingPresentation({
        isCancelled: true,
        actualTime: "2026-01-15T20:35:00Z",
        expectedTime: "2026-01-15T20:40:00Z",
        scheduledTime: "2026-01-15T20:30:00Z",
      }),
    ).toEqual({
      state: "cancelled",
      primary: null,
      secondaryText: "Cancelled",
      status: null,
      scheduled: { time: "20:30", style: "cancelled" },
    });
  });

  test("keeps a cancelled event visible without any times", () => {
    expect(
      getTimingPresentation({
        isCancelled: true,
        actualTime: null,
        expectedTime: null,
        scheduledTime: null,
      }),
    ).toEqual({
      state: "cancelled",
      primary: null,
      secondaryText: "Cancelled",
      status: null,
      scheduled: null,
    });
  });

  test("compares full timestamps across midnight", () => {
    expect(
      getTimingPresentation({
        expectedTime: "2026-01-16T00:04:00Z",
        scheduledTime: "2026-01-15T23:58:00Z",
      }).secondaryText,
    ).toBe("Expected · 6 min late");
  });

  test("respects explicit offsets and formats in London time", () => {
    expect(
      getTimingPresentation({
        expectedTime: "2026-07-01T13:00:00+02:00",
        scheduledTime: "2026-07-01T11:55:00+01:00",
      }),
    ).toEqual({
      state: "updated",
      primary: { kind: "expected", time: "12:00" },
      secondaryText: "Expected · 5 min late",
      status: { kind: "late", minutes: 5 },
      scheduled: { time: "11:55", style: "normal" },
    });
  });

  test("interprets an offsetless winter timestamp as London local time", () => {
    expect(
      getTimingPresentation({
        expectedTime: "2026-01-15T12:05:00",
        scheduledTime: "2026-01-15T12:00:00",
      }),
    ).toEqual({
      state: "updated",
      primary: { kind: "expected", time: "12:05" },
      secondaryText: "Expected · 5 min late",
      status: { kind: "late", minutes: 5 },
      scheduled: { time: "12:00", style: "normal" },
    });
  });

  test("interprets an offsetless summer timestamp as London local time", () => {
    expect(
      getTimingPresentation({
        expectedTime: "2026-07-15T12:05:00",
        scheduledTime: "2026-07-15T12:00:00",
      }),
    ).toMatchObject({
      primary: { time: "12:05" },
      secondaryText: "Expected · 5 min late",
    });
  });

  test.each([
    ["2026-03-29T01:30:00", "2026-03-29T02:00:00"],
    ["2026-10-25T01:30:00", "2026-10-25T02:00:00"],
  ])(
    "does not guess an instant for DST-transition time %s",
    (timestamp, scheduledTime) => {
      expect(
        getTimingPresentation({
          actualTime: timestamp,
          scheduledTime,
        }),
      ).toEqual({
        state: "scheduled-only",
        primary: { kind: "scheduled", time: "02:00" },
        secondaryText: "No updated time available",
        status: null,
        scheduled: null,
      });
    },
  );
});
