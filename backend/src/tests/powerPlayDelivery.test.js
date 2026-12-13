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

const { recordDelivery } = require("../services/scoringService");

Module._load = originalLoad;

const validState = () => ({
  innings_id: "innings-1",
  match_id: "match-1",
  batting_team_id: "team-1",
  bowling_team_id: "team-2",
  innings_type: "regular",
  innings_number: 1,
  total_runs: 0,
  wickets: 0,
  legal_balls: 12,
  is_completed: false,
  striker_id: "player-1",
  non_striker_id: "player-2",
  current_bowler_id: "player-3",
  next_batting_position: 4,
  last_event_number: 12,
  match_status: "in_progress",
  overs_per_innings: 20,

  // Fields returned by the consolidated initial query.
  // Current bowler is player-3; previous over bowler is player-4.
  previous_over_bowler_id: "player-4",

  // This test uses the first innings.
  first_innings_total_runs: null,

  // Incoming batter validation fields.
  incoming_batter_in_squad: true,
  incoming_batter_not_batted: true,
});

const setupMock = ({
  state = validState(),
  powerPlayOverNumber = 3,
} = {}) => {
  recordedCalls = [];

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

      // Initial consolidated innings/state query.
      if (normalizedSql.includes("FROM innings i")) {
        return {
          rows: [state],
          rowCount: 1,
        };
      }

      // Retain compatibility with any separate previous-over
      // bowler lookup still used by another code path.
      if (normalizedSql.includes("SELECT bowler_id FROM deliveries")) {
        return {
          rows: [{ bowler_id: "player-4" }],
          rowCount: 1,
        };
      }

      if (
        normalizedSql.includes("FROM match_players") &&
        normalizedSql.includes("ANY($3::uuid[])")
      ) {
        return {
          rows: [
            { player_id: "player-1" },
            { player_id: "player-2" },
            { player_id: "player-3" },
          ],
          rowCount: 3,
        };
      }

      // Combined delivery-number and Power Play metadata query.
      if (
        normalizedSql.includes("SELECT COALESCE(MAX(delivery_number)") &&
        normalizedSql.includes("power_play_over_number")
      ) {
        return {
          rows: [
            {
              next_number: 13,
              power_play_over_number: powerPlayOverNumber,
            },
          ],
          rowCount: 1,
        };
      }

      // Compatibility with the original separate delivery-number query.
      if (
        normalizedSql.includes("SELECT COALESCE(MAX(delivery_number)")
      ) {
        return {
          rows: [{ next_number: 13 }],
          rowCount: 1,
        };
      }

      // Compatibility with the original separate Power Play lookup.
      if (
        normalizedSql.includes("FROM innings_events") &&
        normalizedSql.includes("event_type = 'activate_power_play'")
      ) {
        return {
          rows: powerPlayOverNumber === null
            ? []
            : [{
                payload: {
                  overNumber: powerPlayOverNumber,
                  activated: true,
                },
              }],
          rowCount: powerPlayOverNumber === null ? 0 : 1,
        };
      }

      if (normalizedSql.includes("INSERT INTO deliveries")) {
        return {
          rows: [{ id: "delivery-1" }],
          rowCount: 1,
        };
      }

      if (
        normalizedSql.includes("FROM match_players mp")
      ) {
        return {
          rows: [{ player_id: "player-4" }],
          rowCount: 1,
        };
      }

      if (
        normalizedSql.includes("FROM match_player_stats") &&
        normalizedSql.includes("did_bat = TRUE")
      ) {
        return {
          rows: [],
          rowCount: 0,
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

const makeDelivery = (overrides = {}) => ({
  inningsId: "innings-1",
  strikerId: "player-1",
  nonStrikerId: "player-2",
  bowlerId: "player-3",
  ...overrides,
});

const findCall = (fragment) => {
  const call = recordedCalls.find((item) =>
    item.sql.includes(fragment)
  );

  assert.ok(call, `Expected SQL call containing: ${fragment}`);

  return call;
};

const getSavedEventPayload = () => {
  const call = findCall("INSERT INTO innings_events");

  return JSON.parse(call.params[3]);
};

const getInningsUpdate = () => {
  return findCall("UPDATE innings SET");
};

const getBowlingInsert = () => {
  return findCall("INSERT INTO match_player_stats");
};

const getBattingUpdate = () => {
  return findCall("SET runs_scored = runs_scored + $3");
};

// POWER PLAY DELIVERY SCORING

test("doubles team runs but preserves batter and bowler figures", async () => {
  setupMock();

  const result = await recordDelivery(
    makeDelivery({ batterRuns: 1 })
  );

  assert.equal(result.score.totalRuns, 2);
  assert.equal(result.state.totalRuns, 2);

  const inningsUpdate = getInningsUpdate();
  assert.equal(Number(inningsUpdate.params[1]), 2);

  const battingUpdate = getBattingUpdate();
  assert.equal(Number(battingUpdate.params[2]), 1);

  const bowlingInsert = getBowlingInsert();
  assert.equal(Number(bowlingInsert.params[3]), 1);

  const payload = getSavedEventPayload();

  assert.equal(payload.totalRuns, 1);
  assert.equal(payload.isPowerPlayDelivery, true);
  assert.equal(payload.adjustedTeamRuns, 2);
  assert.equal(payload.bowlerRunsConceded, 1);
});

test("doubles wide runs only in the team total", async () => {
  setupMock();

  const result = await recordDelivery(
    makeDelivery({ wides: 1 })
  );

  assert.equal(result.score.totalRuns, 2);

  const inningsUpdate = getInningsUpdate();
  assert.equal(Number(inningsUpdate.params[1]), 2);

  const bowlingInsert = getBowlingInsert();
  assert.equal(Number(bowlingInsert.params[3]), 1);

  const payload = getSavedEventPayload();

  assert.equal(payload.totalRuns, 1);
  assert.equal(payload.adjustedTeamRuns, 2);
  assert.equal(payload.bowlerRunsConceded, 1);
});

test("doubles no-ball runs only in the team total", async () => {
  setupMock();

  const result = await recordDelivery(
    makeDelivery({ noBalls: 1 })
  );

  assert.equal(result.score.totalRuns, 2);

  const inningsUpdate = getInningsUpdate();
  assert.equal(Number(inningsUpdate.params[1]), 2);

  const bowlingInsert = getBowlingInsert();
  assert.equal(Number(bowlingInsert.params[3]), 1);

  const payload = getSavedEventPayload();

  assert.equal(payload.totalRuns, 1);
  assert.equal(payload.adjustedTeamRuns, 2);
  assert.equal(payload.bowlerRunsConceded, 1);
});

test("doubles byes without charging the bowler", async () => {
  setupMock();

  const result = await recordDelivery(
    makeDelivery({ byes: 1 })
  );

  assert.equal(result.score.totalRuns, 2);

  const bowlingInsert = getBowlingInsert();
  assert.equal(Number(bowlingInsert.params[3]), 0);

  const payload = getSavedEventPayload();

  assert.equal(payload.totalRuns, 1);
  assert.equal(payload.adjustedTeamRuns, 2);
  assert.equal(payload.bowlerRunsConceded, 0);
});

test("doubles leg-byes without charging the bowler", async () => {
  setupMock();

  const result = await recordDelivery(
    makeDelivery({ legByes: 1 })
  );

  assert.equal(result.score.totalRuns, 2);

  const bowlingInsert = getBowlingInsert();
  assert.equal(Number(bowlingInsert.params[3]), 0);

  const payload = getSavedEventPayload();

  assert.equal(payload.totalRuns, 1);
  assert.equal(payload.adjustedTeamRuns, 2);
  assert.equal(payload.bowlerRunsConceded, 0);
});

// POWER PLAY WICKET PENALTY

test("deducts five team runs for a Power Play wicket", async () => {
  setupMock();

  const result = await recordDelivery(
    makeDelivery({
      dismissalType: "bowled",
      dismissedPlayerId: "player-1",
      incomingBatterId: "player-4",
    })
  );

  assert.equal(result.score.totalRuns, -5);
  assert.equal(result.score.wickets, 1);
  assert.equal(result.state.totalRuns, -5);

  const inningsUpdate = getInningsUpdate();

  assert.equal(Number(inningsUpdate.params[1]), -5);
  assert.equal(Number(inningsUpdate.params[2]), 1);

  const bowlingInsert = getBowlingInsert();

  assert.equal(Number(bowlingInsert.params[3]), 0);
  assert.equal(Number(bowlingInsert.params[4]), 1);

  const payload = getSavedEventPayload();

  assert.equal(payload.totalRuns, 0);
  assert.equal(payload.isPowerPlayDelivery, true);
  assert.equal(payload.adjustedTeamRuns, -5);
  assert.equal(payload.dismissalType, "bowled");
});

// DELIVERIES OUTSIDE POWER PLAY

test("does not double runs outside the Power Play over", async () => {
  setupMock({ powerPlayOverNumber: 2 });

  const result = await recordDelivery(
    makeDelivery({ batterRuns: 1 })
  );

  assert.equal(result.score.totalRuns, 1);

  const inningsUpdate = getInningsUpdate();
  assert.equal(Number(inningsUpdate.params[1]), 1);

  const payload = getSavedEventPayload();

  assert.equal(payload.isPowerPlayDelivery, false);
  assert.equal(payload.adjustedTeamRuns, 1);
});

// TRANSACTION SAFETY

test("releases the database client after successful delivery", async () => {
  setupMock();

  await recordDelivery(
    makeDelivery({ batterRuns: 1 })
  );

  assert.equal(mockClient.releaseCalled, true);

  assert.ok(
    recordedCalls.some((call) => call.sql === "COMMIT")
  );
});