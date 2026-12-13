const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const originalLoad = Module._load;

let playersResult;
let profileResult;
let serviceError;
let receivedFilters;
let receivedPlayerId;

Module._load = function (request, parent, isMain) {
  if (request === "../services/playerService") {
    return {
      getPlayers: async (filters) => {
        receivedFilters = filters;
        if (serviceError) throw serviceError;
        return playersResult;
      },
      getPlayerProfile: async (id) => {
        receivedPlayerId = id;
        if (serviceError) throw serviceError;
        return profileResult;
      },
    };
  }

  return originalLoad.call(this, request, parent, isMain);
};

const {
  getPublicPlayers,
  getPublicPlayerProfile,
} = require("../controllers/playerController");

Module._load = originalLoad;

const response = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(data) {
    this.body = data;
    return this;
  },
});

test("lists public players with query filters", async () => {
  playersResult = {
    players: [{ id: "p1" }],
    pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
  };
  serviceError = null;
  const res = response();

  await getPublicPlayers({
    query: { search: "Alex", role: "batter", teamId: "t1", page: "1", limit: "20" },
  }, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.data, playersResult.players);
  assert.equal(receivedFilters.search, "Alex");
  assert.equal(receivedFilters.role, "batter");
  assert.equal(receivedFilters.teamId, "t1");
});

test("returns a public player profile", async () => {
  profileResult = { player: { id: "p1" }, career: null };
  serviceError = null;
  const res = response();

  await getPublicPlayerProfile({ params: { playerId: "player-slug" } }, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.data, profileResult);
  assert.equal(receivedPlayerId, "player-slug");
});

test("returns 404 when player profile does not exist", async () => {
  profileResult = null;
  serviceError = null;
  const res = response();

  await getPublicPlayerProfile({ params: { playerId: "missing" } }, res);

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.success, false);
});

test("returns 500 when player service fails", async () => {
  serviceError = new Error("Database unavailable");
  const res = response();
  const originalError = console.error;
  console.error = () => {};

  try {
    await getPublicPlayers({ query: {} }, res);
  } finally {
    console.error = originalError;
    serviceError = null;
  }

  assert.equal(res.statusCode, 500);
  assert.equal(res.body.success, false);
});