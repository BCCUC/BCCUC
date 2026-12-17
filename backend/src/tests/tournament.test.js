const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const express = require("express");

const originalLoad = Module._load;
const calls = [];

let queryHandler = async () => ({ rows: [] });

const pool = {
  async query(sql, values = []) {
    calls.push({ sql, values });
    return queryHandler(sql, values, calls.length);
  },
};

// Load the real tournament service with a mocked database.
Module._load = function (request, parent, isMain) {
  if (
    request === "../config/db" &&
    parent?.filename?.endsWith("tournamentService.js")
  ) {
    return { pool };
  }

  if (
    request === "../services/playerService" &&
    parent?.filename?.endsWith("tournamentController.js")
  ) {
    return {
      getSeasonRankings: async () => [],
    };
  }

  return originalLoad.call(this, request, parent, isMain);
};

// Load the real tournament service, controller and routes.
const tournamentService = require("../services/tournamentService");
const tournamentController = require("../controllers/tournamentController");
const tournamentRoutes = require("../routes/tournamentRoutes");

Module._load = originalLoad;

const {
  getTournaments,
  getTournamentByIdentifier,
} = tournamentService;

const {
  getPublicTournaments,
  getPublicTournamentDetails,
  getPublicTournamentStandings,
} = tournamentController;

const tournament = {
  id: "t1",
  name: "BCCUC Premier League",
  season_name: "2026",
  status: "completed",
  start_date: "2026-01-01",
  end_date: "2026-01-10",
};

const tournamentListItem = {
  ...tournament,
  total_matches: 5,
  scheduled_matches: 0,
  live_matches: 0,
  completed_matches: 5,
};

const teams = [
  { id: "team1", name: "Panvel Warriors" },
  { id: "team2", name: "Mumbai Strikers" },
];

const matches = [
  {
    id: "match1",
    tournament_id: "t1",
    match_number: 1,
    home_team: "Panvel Warriors",
    away_team: "Mumbai Strikers",
    innings_summary: [],
  },
];

function resetCalls() {
  calls.length = 0;
  queryHandler = async () => ({ rows: [] });
}

function createResponse() {
  const res = {
    statusCode: null,
    body: null,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(data) {
      this.body = data;
      return this;
    },
  };

  return res;
}

// ============================================================
// TOURNAMENT SERVICE TESTS
// ============================================================

test("getTournaments returns tournaments and pagination", async () => {
  resetCalls();

  queryHandler = async (sql) => {
    if (sql.includes("COUNT(*)::int AS total")) {
      return { rows: [{ total: 5 }] };
    }

    return { rows: [tournamentListItem] };
  };

  const result = await getTournaments();

  assert.equal(result.tournaments.length, 1);
  assert.equal(result.tournaments[0].id, "t1");

  assert.deepEqual(result.pagination, {
    page: 1,
    limit: 20,
    total: 5,
    totalPages: 1,
  });

  assert.equal(calls.length, 2);
});

test("getTournaments applies search, status and season filters", async () => {
  resetCalls();

  queryHandler = async (sql) => {
    if (sql.includes("COUNT(*)::int AS total")) {
      return { rows: [{ total: 12 }] };
    }

    return { rows: [tournamentListItem] };
  };

  const result = await getTournaments({
    search: " Premier ",
    status: "completed",
    season: "2026",
    page: 2,
    limit: 5,
  });

  assert.equal(result.pagination.page, 2);
  assert.equal(result.pagination.limit, 5);
  assert.equal(result.pagination.total, 12);
  assert.equal(result.pagination.totalPages, 3);

  assert.deepEqual(calls[0].values, [
    "%Premier%",
    "completed",
    "2026",
  ]);

  assert.deepEqual(calls[1].values, [
    "%Premier%",
    "completed",
    "2026",
    5,
    5,
  ]);

  assert.match(calls[0].sql, /ILIKE/);
  assert.match(calls[0].sql, /status/);
  assert.match(calls[0].sql, /season_name/);
});

test("getTournaments handles an empty search and optional filters", async () => {
  resetCalls();

  queryHandler = async (sql) => {
    if (sql.includes("COUNT(*)::int AS total")) {
      return { rows: [{ total: 0 }] };
    }

    return { rows: [] };
  };

  const result = await getTournaments({
    search: "   ",
    status: "",
    season: "",
  });

  assert.deepEqual(result.tournaments, []);
  assert.equal(result.pagination.total, 0);
  assert.equal(result.pagination.totalPages, 0);

  assert.deepEqual(calls[0].values, []);
  assert.deepEqual(calls[1].values, [20, 0]);
});

test("getTournaments clamps invalid pagination values", async () => {
  resetCalls();

  queryHandler = async (sql) => {
    if (sql.includes("COUNT(*)::int AS total")) {
      return { rows: [{ total: 250 }] };
    }

    return { rows: [] };
  };

  const result = await getTournaments({
    page: 0,
    limit: 500,
  });

  assert.equal(result.pagination.page, 1);
  assert.equal(result.pagination.limit, 100);

  assert.deepEqual(calls[1].values, [100, 0]);
});

test("getTournaments handles invalid pagination strings", async () => {
  resetCalls();

  queryHandler = async (sql) => {
    if (sql.includes("COUNT(*)::int AS total")) {
      return { rows: [{ total: 0 }] };
    }

    return { rows: [] };
  };

  const result = await getTournaments({
    page: "invalid",
    limit: "invalid",
  });

  assert.equal(result.pagination.page, 1);
  assert.equal(result.pagination.limit, 20);
});

test("getTournaments returns zero tournaments when no records exist", async () => {
  resetCalls();

  queryHandler = async (sql) => {
    if (sql.includes("COUNT(*)::int AS total")) {
      return { rows: [{ total: 0 }] };
    }

    return { rows: [] };
  };

  const result = await getTournaments();

  assert.deepEqual(result.tournaments, []);
  assert.equal(result.pagination.total, 0);
  assert.equal(result.pagination.totalPages, 0);
});

test("getTournaments propagates database errors", async () => {
  resetCalls();

  queryHandler = async () => {
    throw new Error("Database unavailable");
  };

  await assert.rejects(
    () => getTournaments(),
    /Database unavailable/
  );
});

test("getTournamentByIdentifier returns tournament details", async () => {
  resetCalls();

  queryHandler = async (sql, values, callNumber) => {
    if (callNumber === 1) {
      return { rows: [tournament] };
    }

    if (callNumber === 2) {
      return { rows: teams };
    }

    if (callNumber === 3) {
      return { rows: matches };
    }

    throw new Error(`Unexpected query: ${sql}`);
  };

  const result = await getTournamentByIdentifier("t1");

  assert.equal(result.tournament.id, "t1");
  assert.deepEqual(result.teams, teams);
  assert.deepEqual(result.matches, matches);

  assert.equal(calls.length, 3);
  assert.deepEqual(calls[0].values, ["t1"]);
  assert.deepEqual(calls[1].values, ["t1"]);
  assert.deepEqual(calls[2].values, ["t1"]);

  assert.match(calls[0].sql, /t\.id::text = \$1/);
});

test("getTournamentByIdentifier returns null for a missing tournament", async () => {
  resetCalls();

  queryHandler = async () => ({ rows: [] });

  const result = await getTournamentByIdentifier("missing");

  assert.equal(result, null);
  assert.equal(calls.length, 1);
});

test("getTournamentByIdentifier returns empty teams and matches when none exist", async () => {
  resetCalls();

  queryHandler = async (sql, values, callNumber) => {
    if (callNumber === 1) {
      return { rows: [tournament] };
    }

    return { rows: [] };
  };

  const result = await getTournamentByIdentifier("t1");

  assert.equal(result.tournament.id, "t1");
  assert.deepEqual(result.teams, []);
  assert.deepEqual(result.matches, []);
  assert.equal(calls.length, 3);
});

test("getTournamentByIdentifier propagates a tournament query error", async () => {
  resetCalls();

  queryHandler = async () => {
    throw new Error("Tournament query failed");
  };

  await assert.rejects(
    () => getTournamentByIdentifier("t1"),
    /Tournament query failed/
  );
});

test("getTournamentByIdentifier propagates a teams or matches query error", async () => {
  resetCalls();

  queryHandler = async (sql, values, callNumber) => {
    if (callNumber === 1) {
      return { rows: [tournament] };
    }

    if (callNumber === 2) {
      throw new Error("Related tournament query failed");
    }

    return { rows: matches };
  };

  await assert.rejects(
    () => getTournamentByIdentifier("t1"),
    /Related tournament query failed/
  );
});

// ============================================================
// TOURNAMENT CONTROLLER TESTS
// ============================================================

test("getPublicTournaments returns a successful response", async () => {
  resetCalls();

  queryHandler = async (sql) => {
    if (sql.includes("COUNT(*)::int AS total")) {
      return { rows: [{ total: 1 }] };
    }

    return { rows: [tournamentListItem] };
  };

  const req = { query: {} };
  const res = createResponse();

  await getPublicTournaments(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.length, 1);
  assert.equal(res.body.data[0].id, "t1");
  assert.equal(res.body.pagination.total, 1);
});

test("getPublicTournaments forwards query filters and pagination", async () => {
  resetCalls();

  queryHandler = async (sql) => {
    if (sql.includes("COUNT(*)::int AS total")) {
      return { rows: [{ total: 10 }] };
    }

    return { rows: [tournamentListItem] };
  };

  const req = {
    query: {
      search: "Premier",
      status: "completed",
      season: "2026",
      page: "2",
      limit: "5",
    },
  };

  const res = createResponse();

  await getPublicTournaments(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.pagination.page, 2);
  assert.equal(res.body.pagination.limit, 5);
  assert.equal(res.body.pagination.total, 10);

  assert.deepEqual(calls[0].values, [
    "%Premier%",
    "completed",
    "2026",
  ]);
});

test("getPublicTournaments returns an empty list successfully", async () => {
  resetCalls();

  queryHandler = async (sql) => {
    if (sql.includes("COUNT(*)::int AS total")) {
      return { rows: [{ total: 0 }] };
    }

    return { rows: [] };
  };

  const res = createResponse();

  await getPublicTournaments({ query: {} }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.deepEqual(res.body.data, []);
});

test("getPublicTournaments returns 500 when the service fails", async () => {
  resetCalls();

  queryHandler = async () => {
    throw new Error("Database unavailable");
  };

  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    const res = createResponse();

    await getPublicTournaments({ query: {} }, res);

    assert.equal(res.statusCode, 500);
    assert.equal(res.body.success, false);
    assert.equal(
      res.body.message,
      "An unexpected error occurred while retrieving tournament data."
    );
  } finally {
    console.error = originalConsoleError;
  }
});

test("getPublicTournamentDetails returns tournament details", async () => {
  resetCalls();

  queryHandler = async (sql, values, callNumber) => {
    if (callNumber === 1) {
      return { rows: [tournament] };
    }

    if (callNumber === 2) {
      return { rows: teams };
    }

    return { rows: matches };
  };

  const req = {
    params: { tournamentId: "t1" },
  };

  const res = createResponse();

  await getPublicTournamentDetails(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.tournament.id, "t1");
  assert.deepEqual(res.body.data.teams, teams);
  assert.deepEqual(res.body.data.matches, matches);
});

test("getPublicTournamentDetails returns 404 for a missing tournament", async () => {
  resetCalls();

  queryHandler = async () => ({ rows: [] });

  const req = {
    params: { tournamentId: "missing" },
  };

  const res = createResponse();

  await getPublicTournamentDetails(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, "Tournament not found.");
});

test("getPublicTournamentDetails returns 500 when the service fails", async () => {
  resetCalls();

  queryHandler = async () => {
    throw new Error("Database unavailable");
  };

  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    const req = {
      params: { tournamentId: "t1" },
    };

    const res = createResponse();

    await getPublicTournamentDetails(req, res);

    assert.equal(res.statusCode, 500);
    assert.equal(res.body.success, false);
    assert.equal(
      res.body.message,
      "An unexpected error occurred while retrieving tournament data."
    );
  } finally {
    console.error = originalConsoleError;
  }
});

// ============================================================
// TOURNAMENT ROUTE TESTS
// ============================================================

test("tournament routes register the public tournament directory endpoint", () => {
  const directoryRoute = tournamentRoutes.stack.find(
    (layer) =>
      layer.route &&
      layer.route.path === "/" &&
      layer.route.methods.get
  );

  assert.ok(directoryRoute, "GET / route should exist");

  assert.equal(
    directoryRoute.route.stack[0].handle,
    getPublicTournaments
  );
});

test("tournament routes register the public tournament details endpoint", () => {
  const detailsRoute = tournamentRoutes.stack.find(
    (layer) =>
      layer.route &&
      layer.route.path === "/:tournamentId" &&
      layer.route.methods.get
  );

  assert.ok(detailsRoute, "GET /:tournamentId route should exist");

  assert.equal(
    detailsRoute.route.stack[0].handle,
    getPublicTournamentDetails
  );
});

test("tournament routes register the public standings endpoint", () => {
  const standingsRoute = tournamentRoutes.stack.find(
    (layer) =>
      layer.route &&
      layer.route.path === "/:tournamentId/standings" &&
      layer.route.methods.get
  );

  assert.ok(standingsRoute, "GET /:tournamentId/standings route should exist");

  assert.equal(
    standingsRoute.route.stack[0].handle,
    getPublicTournamentStandings
  );
});

test("tournament routes expose only the intended GET endpoints", () => {
  const registeredRoutes = tournamentRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      path: layer.route.path,
      methods: Object.keys(layer.route.methods),
    }));

  assert.deepStrictEqual(registeredRoutes, [
    { path: "/:tournamentId/standings", methods: ["get"] },
    { path: "/", methods: ["get"] },
    { path: "/rankings", methods: ["get"] },
    { path: "/:tournamentId", methods: ["get"] },
  ]);
});

test("tournament routes are an Express router", () => {
  assert.equal(typeof tournamentRoutes, "function");
  assert.ok(Array.isArray(tournamentRoutes.stack));
});