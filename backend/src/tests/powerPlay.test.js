const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const originalLoad = Module._load;

let mockClient;
let queryHandler;

const fakePool = {
  connect: async () => mockClient,
};

Module._load = function (request, parent, isMain) {
  if (request === "../config/db") {
    return { pool: fakePool };
  }

  return originalLoad.call(this, request, parent, isMain);
};

const {
  activatePowerPlay,
} = require("../services/scoringService");

Module._load = originalLoad;

const validState = () => ({
  innings_id: "innings-1",
  match_id: "match-1",
  total_runs: 24,
  wickets: 1,
  legal_balls: 12,
  is_completed: false,
  innings_type: "regular",
  striker_id: "player-1",
  non_striker_id: "player-2",
  current_bowler_id: "player-3",
  next_batting_position: 4,
  last_event_number: 7,
  match_status: "in_progress",
  overs_per_innings: 20,
});

const setupMock = ({
  state = validState(),
  existingPowerPlay = false,
  existingDelivery = false,
  stateMissing = false,
  failAuditInsert = false,
} = {}) => {
  const calls = [];

  mockClient = {
    releaseCalled: false,

    release() {
      this.releaseCalled = true;
    },

    async query(sql, params = []) {
      const normalizedSql = sql.replace(/\s+/g, " ").trim();
      calls.push({ sql: normalizedSql, params });

      if (normalizedSql === "BEGIN") {
        return { rows: [], rowCount: 0 };
      }

      if (normalizedSql === "COMMIT") {
        return { rows: [], rowCount: 0 };
      }

      if (normalizedSql === "ROLLBACK") {
        return { rows: [], rowCount: 0 };
      }

      if (normalizedSql.includes("FROM innings i")) {
        return {
          rows: stateMissing ? [] : [state],
          rowCount: stateMissing ? 0 : 1,
        };
      }

      if (normalizedSql.includes("FROM innings_events") &&
          normalizedSql.includes("event_type = 'activate_power_play'")) {
        return {
          rows: existingPowerPlay ? [{ id: "event-1" }] : [],
          rowCount: existingPowerPlay ? 1 : 0,
        };
      }

      if (normalizedSql.includes("FROM deliveries d")) {
        return {
          rows: existingDelivery ? [{ "?column?": 1 }] : [],
          rowCount: existingDelivery ? 1 : 0,
        };
      }

      if (normalizedSql.includes("INSERT INTO score_audit_logs")) {
        if (failAuditInsert) {
          throw new Error("Audit insert failed");
        }

        return { rows: [], rowCount: 1 };
      }

      return { rows: [], rowCount: 1 };
    },
  };

  queryHandler = calls;
  return calls;
};

// SUCCESSFUL ACTIVATION

test("activates Power Play for the current over", async () => {
  const calls = setupMock();

  const result = await activatePowerPlay({
    inningsId: "innings-1",
    actorMemberId: "member-1",
    actorLabel: "Scorer",
  });

  assert.equal(result.inningsId, "innings-1");
  assert.equal(result.powerPlayActive, true);
  assert.equal(result.overNumber, 3);
  assert.equal(result.eventNumber, 8);
  assert.equal(result.state.totalRuns, 24);

  assert.ok(
    calls.some((call) =>
      call.sql.includes("INSERT INTO innings_events")
    )
  );

  assert.ok(
    calls.some((call) =>
      call.sql.includes("INSERT INTO score_audit_logs")
    )
  );

  assert.ok(
    calls.some((call) => call.sql === "COMMIT")
  );

  assert.equal(mockClient.releaseCalled, true);
});

test("activates Power Play in the first over before any delivery", async () => {
  setupMock({
    state: {
      ...validState(),
      legal_balls: 0,
      last_event_number: 0,
    },
  });

  const result = await activatePowerPlay({
    inningsId: "innings-1",
  });

  assert.equal(result.overNumber, 1);
  assert.equal(result.eventNumber, 1);
});

// VALIDATION

test("rejects activation when innings does not exist", async () => {
  setupMock({ stateMissing: true });

  await assert.rejects(
    activatePowerPlay({ inningsId: "innings-1" }),
    /Innings or scoring state not found/
  );

  assert.equal(mockClient.releaseCalled, true);
});

test("rejects Power Play in a Super Over", async () => {
  setupMock({
    state: {
      ...validState(),
      innings_type: "super_over",
    },
  });

  await assert.rejects(
    activatePowerPlay({ inningsId: "innings-1" }),
    /only in regular innings/
  );
});

test("rejects activation in a completed innings", async () => {
  setupMock({
    state: {
      ...validState(),
      is_completed: true,
    },
  });

  await assert.rejects(
    activatePowerPlay({ inningsId: "innings-1" }),
    /already been completed/
  );
});

test("rejects activation when match is not in progress", async () => {
  setupMock({
    state: {
      ...validState(),
      match_status: "scheduled",
    },
  });

  await assert.rejects(
    activatePowerPlay({ inningsId: "innings-1" }),
    /not currently in progress/
  );
});

test("rejects activation after all overs are completed", async () => {
  setupMock({
    state: {
      ...validState(),
      legal_balls: 120,
      overs_per_innings: 20,
    },
  });

  await assert.rejects(
    activatePowerPlay({ inningsId: "innings-1" }),
    /no remaining overs/
  );
});

test("rejects duplicate Power Play activation", async () => {
  setupMock({ existingPowerPlay: true });

  await assert.rejects(
    activatePowerPlay({ inningsId: "innings-1" }),
    /already been activated/
  );
});

test("rejects activation after a delivery in the current over", async () => {
  setupMock({ existingDelivery: true });

  await assert.rejects(
    activatePowerPlay({ inningsId: "innings-1" }),
    /before the first delivery/
  );
});

test("rejects an invalid innings ID", async () => {
  await assert.rejects(
    activatePowerPlay({ inningsId: "" }),
    /Innings ID/
  );
});

// TRANSACTION SAFETY

test("rolls back when Power Play activation fails", async () => {
  const calls = setupMock({
    failAuditInsert: true,
  });

  await assert.rejects(
    activatePowerPlay({ inningsId: "innings-1" }),
    /Audit insert failed/
  );

  assert.ok(
    calls.some((call) => call.sql === "ROLLBACK")
  );

  assert.equal(mockClient.releaseCalled, true);
});