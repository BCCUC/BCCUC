const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const originalLoad = Module._load;

let queryHandler = async () => ({ rows: [] });
const queryCalls = [];

const mockPool = {
  query: async (sql, values = []) => {
    queryCalls.push({ sql, values });
    return queryHandler(sql, values);
  },
};

Module._load = function (request, parent, isMain) {
  if (request === "../config/db" && parent?.filename?.includes("tournamentService.js")) {
    return { pool: mockPool };
  }

  return originalLoad.call(this, request, parent, isMain);
};

const { getTournamentStandings } = require("../services/tournamentService");

Module._load = originalLoad;

const tournamentId = "test-tournament-id";

const createRows = () => [
  {
    team_id: "a1",
    team_name: "Alpha One",
    short_name: "A1",
    logo_url: null,
    group_name: "Group A",
    played: 3,
    won: 2,
    lost: 1,
    points: 4,
    runs_scored: 120,
    balls_faced: 60,
    runs_conceded: 90,
    balls_bowled: 60,
  },
  {
    team_id: "a2",
    team_name: "Alpha Two",
    short_name: "A2",
    logo_url: null,
    group_name: "Group A",
    played: 3,
    won: 2,
    lost: 1,
    points: 4,
    runs_scored: 100,
    balls_faced: 60,
    runs_conceded: 100,
    balls_bowled: 60,
  },
  {
    team_id: "a3",
    team_name: "Alpha Three",
    short_name: "A3",
    logo_url: null,
    group_name: "Group A",
    played: 3,
    won: 3,
    lost: 0,
    points: 6,
    runs_scored: 90,
    balls_faced: 60,
    runs_conceded: 100,
    balls_bowled: 60,
  },
  {
    team_id: "a4",
    team_name: "Alpha Four",
    short_name: "A4",
    logo_url: null,
    group_name: "Group A",
    played: 3,
    won: 0,
    lost: 3,
    points: 0,
    runs_scored: 70,
    balls_faced: 60,
    runs_conceded: 120,
    balls_bowled: 60,
  },
  {
    team_id: "b1",
    team_name: "Beta One",
    short_name: "B1",
    logo_url: null,
    group_name: "Group B",
    played: 3,
    won: 3,
    lost: 0,
    points: 6,
    runs_scored: 110,
    balls_faced: 60,
    runs_conceded: 80,
    balls_bowled: 60,
  },
  {
    team_id: "b2",
    team_name: "Beta Two",
    short_name: "B2",
    logo_url: null,
    group_name: "Group B",
    played: 3,
    won: 2,
    lost: 1,
    points: 4,
    runs_scored: 100,
    balls_faced: 60,
    runs_conceded: 100,
    balls_bowled: 60,
  },
  {
    team_id: "b3",
    team_name: "Beta Three",
    short_name: "B3",
    logo_url: null,
    group_name: "Group B",
    played: 3,
    won: 1,
    lost: 2,
    points: 2,
    runs_scored: 90,
    balls_faced: 60,
    runs_conceded: 100,
    balls_bowled: 60,
  },
  {
    team_id: "b4",
    team_name: "Beta Four",
    short_name: "B4",
    logo_url: null,
    group_name: "Group B",
    played: 3,
    won: 0,
    lost: 3,
    points: 0,
    runs_scored: 70,
    balls_faced: 60,
    runs_conceded: 120,
    balls_bowled: 60,
  },
];

const configureDatabase = (rows = createRows()) => {
  queryCalls.length = 0;

  queryHandler = async (sql) => {
    if (sql.includes("FROM tournaments")) {
      return {
        rows: [
          {
            id: tournamentId,
            name: "Test Tournament",
            season_name: "2026",
            overs_per_innings: 10,
          },
        ],
      };
    }

    if (sql.includes("WITH participants AS")) {
      return { rows };
    }

    throw new Error("Unexpected SQL query in tournament standings test.");
  };
};

test("returns two groups with four teams each", async () => {
  configureDatabase();

  const result = await getTournamentStandings(tournamentId);

  assert.equal(result.groups.length, 2);
  assert.equal(result.groups[0].groupName, "Group A");
  assert.equal(result.groups[1].groupName, "Group B");
  assert.equal(result.groups[0].standings.length, 4);
  assert.equal(result.groups[1].standings.length, 4);
  assert.equal(result.tournament.id, tournamentId);
});

test("sorts standings by points and then net run rate", async () => {
  configureDatabase();

  const result = await getTournamentStandings(tournamentId);
  const groupA = result.groups[0].standings;

  assert.deepEqual(
    groupA.map((team) => team.teamId),
    ["a3", "a1", "a2", "a4"]
  );

  assert.equal(groupA[0].points, 6);
  assert.equal(groupA[1].points, 4);
  assert.equal(groupA[2].points, 4);
  assert.ok(groupA[1].netRunRate > groupA[2].netRunRate);
});

test("calculates points, wins, losses and net run rate", async () => {
  configureDatabase();

  const result = await getTournamentStandings(tournamentId);
  const team = result.groups[0].standings.find(
    (entry) => entry.teamId === "a1"
  );

  assert.equal(team.played, 3);
  assert.equal(team.won, 2);
  assert.equal(team.lost, 1);
  assert.equal(team.points, 4);
  assert.equal(team.runsScored, 120);
  assert.equal(team.oversFaced, "10.0");
  assert.equal(team.runsConceded, 90);
  assert.equal(team.oversBowled, "10.0");
  assert.equal(team.netRunRate, 3);
});

test("preserves cricket over notation using legal balls", async () => {
  const rows = createRows();

  rows[0].balls_faced = 59;
  rows[0].balls_bowled = 58;

  configureDatabase(rows);

  const result = await getTournamentStandings(tournamentId);
  const team = result.groups[0].standings.find(
    (entry) => entry.teamId === "a1"
  );

  assert.equal(team.oversFaced, "9.5");
  assert.equal(team.oversBowled, "9.4");
});

test("includes teams with no matches and returns zero statistics", async () => {
  const rows = createRows();

  rows[0].played = 0;
  rows[0].won = 0;
  rows[0].lost = 0;
  rows[0].points = 0;
  rows[0].runs_scored = 0;
  rows[0].balls_faced = 0;
  rows[0].runs_conceded = 0;
  rows[0].balls_bowled = 0;

  configureDatabase(rows);

  const result = await getTournamentStandings(tournamentId);
  const team = result.groups[0].standings.find(
    (entry) => entry.teamId === "a1"
  );

  assert.ok(team);
  assert.equal(team.played, 0);
  assert.equal(team.points, 0);
  assert.equal(team.netRunRate, 0);
  assert.equal(team.oversFaced, "0.0");
  assert.equal(team.oversBowled, "0.0");
});

test("uses full innings quota for all-out batting calculations only", async () => {
  configureDatabase();

  await getTournamentStandings(tournamentId);

  const standingsQuery = queryCalls.find((call) =>
    call.sql.includes("WITH participants AS")
  );

  assert.ok(standingsQuery);

  const sql = standingsQuery.sql;

  // Only batting-side balls faced use the full innings quota.
  assert.equal(
    (sql.match(/WHEN i\.wickets >= 10/g) || []).length,
    1
  );

  assert.equal(
    (sql.match(/THEN t\.overs_per_innings \* 6/g) || []).length,
    1
  );

  // Bowling-side balls bowled use actual legal deliveries.
  assert.match(
    sql,
    /SUM\(i\.legal_balls\)::bigint AS balls_bowled/
  );

  assert.match(sql, /SUM\(i\.total_runs\)/);
});

test("rejects tournaments without exactly four teams in each group", async () => {
  const rows = createRows().slice(0, 7);

  configureDatabase(rows);

  await assert.rejects(
    getTournamentStandings(tournamentId),
    (error) => {
      assert.equal(error.statusCode, 409);
      assert.match(error.message, /exactly eight registered teams/);
      return true;
    }
  );
});

test("returns null when the tournament does not exist", async () => {
  queryCalls.length = 0;

  queryHandler = async () => ({ rows: [] });

  const result = await getTournamentStandings("missing-tournament");

  assert.equal(result, null);
  assert.equal(queryCalls.length, 1);
});