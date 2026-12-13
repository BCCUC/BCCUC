const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const originalLoad = Module._load;
const calls = [];

const player = { id: "p1", slug: "alex", full_name: "Alex Perera" };

const pool = {
  async query(sql, values = []) {
    calls.push({ sql, values });

    if (sql.includes("COUNT(*)::int AS total")) {
      return { rows: [{ total: 45 }] };
    }

    if (sql.includes("FROM players p")) {
      if (sql.includes("COUNT(*)")) {
        return { rows: [{ total: 45 }] };
      }
      return { rows: [player] };
    }

    if (sql.includes("FROM match_players mp")) {
      if (sql.includes("t.id AS tournament_id")) {
        return { rows: [{ tournament_id: "t1", matches: 2 }] };
      }
      if (sql.includes("t.season_name,")) {
        return { rows: [{ season_name: "2026", matches: 2 }] };
      }
      return { rows: [{ matches: 2 }] };
    }

    if (sql.includes("FROM match_player_stats mps")) {
      const stats = {
        batting_innings: 1,
        runs: 60,
        balls_faced: 40,
        fours: 6,
        sixes: 2,
        highest_score: 60,
        fifties: 1,
        hundreds: 0,
        dismissals: 1,
        bowling_innings: 1,
        bowling_legal_balls: 12,
        maidens: 0,
        runs_conceded: 10,
        wickets: 2,
        best_bowling: { wickets: 2, runsConceded: 10 },
      };

      if (sql.includes("t.id AS tournament_id")) {
        return { rows: [{ ...stats, tournament_id: "t1" }] };
      }
      if (sql.includes("t.season_name,")) {
        return { rows: [{ ...stats, season_name: "2026" }] };
      }
      return { rows: [stats] };
    }

    if (sql.includes("FROM award_records ar")) {
      return { rows: [{ tournament_id: "t1", player_of_match: 1 }] };
    }

    if (sql.includes("FROM award_records")) {
      return {
        rows: [{
          player_of_match: 2,
          player_of_series: 1,
          best_batsman: 1,
          best_bowler: 1,
        }],
      };
    }

    throw new Error(`Unexpected SQL query: ${sql}`);
  },
};

Module._load = function (request, parent, isMain) {
  if (request === "../config/db") return { pool };
  return originalLoad.call(this, request, parent, isMain);
};

const {
  getPlayers,
  getPlayerByIdentifier,
  getPlayerProfile,
} = require("../services/playerService");

Module._load = originalLoad;

test("getPlayers applies filters and returns pagination", async () => {
  calls.length = 0;

  const result = await getPlayers({
    search: " Alex ",
    role: "batter",
    teamId: "t1",
    page: 2,
    limit: 10,
  });

  assert.equal(result.players.length, 1);
  assert.deepEqual(result.pagination, {
    page: 2,
    limit: 10,
    total: 45,
    totalPages: 5,
  });

  assert.deepEqual(calls[0].values, ["%Alex%", "batter", "t1"]);
  assert.deepEqual(calls[1].values, ["%Alex%", "batter", "t1", 10, 10]);
  assert.match(calls[1].sql, /p\.is_active = TRUE/);
});

test("getPlayers clamps invalid pagination values", async () => {
  calls.length = 0;

  const result = await getPlayers({ page: 0, limit: 500 });

  assert.equal(result.pagination.page, 1);
  assert.equal(result.pagination.limit, 100);
  assert.deepEqual(calls[1].values, [100, 0]);
});

test("getPlayerByIdentifier looks up active players by ID or slug", async () => {
  calls.length = 0;

  const result = await getPlayerByIdentifier("alex");

  assert.deepEqual(result, player);
  assert.deepEqual(calls[0].values, ["alex"]);
  assert.match(calls[0].sql, /p\.id::text = \$1 OR p\.slug = \$1/);
  assert.match(calls[0].sql, /p\.is_active = TRUE/);
});

test("getPlayerProfile calculates career, tournament, season and awards", async () => {
  calls.length = 0;

  const result = await getPlayerProfile("alex");

  assert.equal(result.player.id, "p1");
  assert.equal(result.career.matches, 2);
  assert.equal(result.career.runs, 60);
  assert.equal(result.career.batting_average, 60);
  assert.equal(result.career.strike_rate, 150);
  assert.equal(result.career.bowling_overs, "2.0");
  assert.equal(result.career.bowling_average, 5);
  assert.equal(result.career.economy, 5);

  assert.equal(result.tournaments[0].tournament_id, "t1");
  assert.equal(result.seasons[0].season_name, "2026");
  assert.equal(result.awards.player_of_match, 2);
  assert.equal(result.awards.player_of_series, 1);
  assert.equal(result.awards.best_batsman, 1);
  assert.equal(result.awards.best_bowler, 1);
  assert.equal(result.awardBreakdown[0].tournament_id, "t1");

  const performanceQueries = calls.filter((call) =>
    call.sql.includes("FROM match_player_stats mps")
  );
  assert.equal(performanceQueries.length, 3);
  assert.ok(performanceQueries.every((call) =>
    call.sql.includes("i.innings_type = 'regular'")
  ));
});

test("getPlayerProfile returns null for a missing player", async () => {
  calls.length = 0;

  const originalQuery = pool.query;
  pool.query = async () => ({ rows: [] });

  try {
    assert.equal(await getPlayerProfile("missing"), null);
  } finally {
    pool.query = originalQuery;
  }
});