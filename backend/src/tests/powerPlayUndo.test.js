const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const originalLoad = Module._load;

let mockClient;
let recordedCalls;

const fakePool = {
  connect: async () => mockClient,
};

Module._load = function (request, parent, isMain) {
  if (request === "../config/db") {
    return { pool: fakePool };
  }

  return originalLoad.call(this, request, parent, isMain);
};

const { undoLastEvent } = require("../services/scoringService");

Module._load = originalLoad;

const makeBeforeState = (overrides = {}) => ({
  strikerId: "player-1",
  nonStrikerId: "player-2",
  currentBowlerId: "player-3",
  nextBattingPosition: 4,
  totalRuns: 0,
  wickets: 0,
  legalBalls: 12,
  ...overrides,
});

const makeCurrentState = (overrides = {}) => ({
  innings_id: "innings-1",
  match_id: "match-1",
  total_runs: 2,
  wickets: 0,
  legal_balls: 13,
  byes: 0,
  leg_byes: 0,
  wides: 0,
  no_balls: 0,
  penalty_runs: 0,
  is_completed: false,
  match_status: "in_progress",
  striker_id: "player-2",
  non_striker_id: "player-1",
  current_bowler_id: "player-3",
  next_batting_position: 4,
  last_event_number: 13,
  ...overrides,
});

const makeDelivery = (overrides = {}) => ({
  id: "delivery-1",
  total_runs: 1,
  batter_runs: 1,
  byes: 0,
  leg_byes: 0,
  wides: 0,
  no_balls: 0,
  penalty_runs: 0,
  bowler_runs_conceded: 1,
  is_legal_delivery: true,
  counts_as_ball_faced: true,
  dismissal_type: null,
  dismissed_player_id: null,
  bowler_id: "player-3",
  striker_id: "player-1",
  over_number: 3,
  ...overrides,
});

const setupMock = ({
  current = makeCurrentState(),
  beforeState = makeBeforeState(),
  delivery = makeDelivery(),
  adjustedTeamRuns = 2,
  eventType = "delivery",
  eventNumber = 13,
  incomingBatterId = null,
} = {}) => {
  recordedCalls = [];

  const event = {
    id: "event-1",
    innings_id: "innings-1",
    delivery_id: "delivery-1",
    event_number: eventNumber,
    event_type: eventType,
    undone_at: null,
    payload: {
      adjustedTeamRuns,
      incomingBatterId,
      overCompleted: false,
    },
    before_state: beforeState,
    after_state: makeBeforeState({
      totalRuns: current.total_runs,
      wickets: current.wickets,
      legalBalls: current.legal_balls,
    }),
  };

  mockClient = {
    releaseCalled: false,

    release() {
      this.releaseCalled = true;
    },

    async query(sql, params = []) {
      const normalizedSql = sql.replace(/\s+/g, " ").trim();

      recordedCalls.push({
        sql: normalizedSql,
        params,
      });

      if (
        ["BEGIN", "COMMIT", "ROLLBACK"].includes(normalizedSql)
      ) {
        return { rows: [], rowCount: 0 };
      }

      if (normalizedSql.includes("FROM innings i")) {
        return {
          rows: [current],
          rowCount: 1,
        };
      }

      if (
        normalizedSql.includes("FROM innings_events") &&
        normalizedSql.includes("ORDER BY event_number DESC")
      ) {
        return {
          rows: [event],
          rowCount: 1,
        };
      }

      if (
        normalizedSql.includes("FROM deliveries") &&
        normalizedSql.includes("WHERE id = $1")
      ) {
        return {
          rows: [delivery],
          rowCount: 1,
        };
      }

      if (
        normalizedSql.includes("SELECT COALESCE(SUM(d.bowler_runs_conceded)")
      ) {
        return {
          rows: [{ runs_conceded: 1 }],
          rowCount: 1,
        };
      }

      if (normalizedSql.includes("SELECT EXISTS")) {
        return {
          rows: [{ has_active_deliveries: true }],
          rowCount: 1,
        };
      }

      return {
        rows: [],
        rowCount: 1,
      };
    },
  };

  return recordedCalls;
};

const findCall = (fragment) => {
  const call = recordedCalls.find((item) =>
    item.sql.includes(fragment)
  );

  assert.ok(call, `Expected SQL call containing: ${fragment}`);

  return call;
};

// POWER PLAY RUNS UNDO

test("undo reverses doubled team runs but only original player figures", async () => {
  setupMock({
    current: makeCurrentState({
      total_runs: 2,
      legal_balls: 13,
    }),
    beforeState: makeBeforeState({
      totalRuns: 0,
      legalBalls: 12,
    }),
    delivery: makeDelivery({
      total_runs: 1,
      batter_runs: 1,
      bowler_runs_conceded: 1,
    }),
    adjustedTeamRuns: 2,
  });

  const result = await undoLastEvent({
    inningsId: "innings-1",
    actorMemberId: "member-1",
  });

  assert.equal(result.undoneEventType, "delivery");
  assert.equal(result.state.totalRuns, 0);
  assert.equal(result.state.legalBalls, 12);

  const inningsUpdate = findCall(
    "total_runs = total_runs - $2"
  );

  assert.equal(Number(inningsUpdate.params[1]), 2);

  const battingUpdate = findCall(
    "runs_scored = runs_scored - $3"
  );

  assert.equal(Number(battingUpdate.params[2]), 1);

  const bowlingUpdate = findCall(
    "runs_conceded = runs_conceded - $4"
  );

  assert.equal(Number(bowlingUpdate.params[3]), 1);
  assert.equal(Number(bowlingUpdate.params[4]), 0);

  const undoEvent = findCall(
    "INSERT INTO innings_events"
  );

  const undoPayload = JSON.parse(undoEvent.params[2]);

  assert.equal(undoPayload.undoneEventId, "event-1");
  assert.equal(undoPayload.undoneEventType, "delivery");

  assert.equal(mockClient.releaseCalled, true);

  assert.ok(
    recordedCalls.some((call) => call.sql === "COMMIT")
  );
});

// POWER PLAY NEGATIVE-SCORE WICKET UNDO

test("undo restores five-run Power Play wicket penalty and wicket figures", async () => {
  setupMock({
    current: makeCurrentState({
      total_runs: -5,
      wickets: 1,
      legal_balls: 13,
    }),
    beforeState: makeBeforeState({
      totalRuns: 0,
      wickets: 0,
      legalBalls: 12,
    }),
    delivery: makeDelivery({
      total_runs: 0,
      batter_runs: 0,
      bowler_runs_conceded: 0,
      dismissal_type: "bowled",
      dismissed_player_id: "player-1",
    }),
    adjustedTeamRuns: -5,
    incomingBatterId: "player-4",
  });

  const result = await undoLastEvent({
    inningsId: "innings-1",
    actorMemberId: "member-1",
  });

  assert.equal(result.state.totalRuns, 0);
  assert.equal(result.state.wickets, 0);
  assert.equal(result.state.legalBalls, 12);

  const inningsUpdate = findCall(
    "total_runs = total_runs - $2"
  );

  // Subtracting -5 restores the original score of zero.
  assert.equal(Number(inningsUpdate.params[1]), -5);
  assert.equal(Number(inningsUpdate.params[2]), 1);

  const bowlingUpdate = findCall(
    "runs_conceded = runs_conceded - $4"
  );

  assert.equal(Number(bowlingUpdate.params[3]), 0);
  assert.equal(Number(bowlingUpdate.params[4]), 1);

  const undoEvent = findCall(
    "INSERT INTO innings_events"
  );

  const undoPayload = JSON.parse(undoEvent.params[2]);

  assert.equal(undoPayload.undoneEventId, "event-1");

  assert.ok(
    recordedCalls.some((call) =>
      call.sql.includes("SET undone_at = NOW()")
    )
  );

  assert.equal(mockClient.releaseCalled, true);

  assert.ok(
    recordedCalls.some((call) => call.sql === "COMMIT")
  );
});