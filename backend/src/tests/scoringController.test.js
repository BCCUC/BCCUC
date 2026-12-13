const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const originalLoad = Module._load;

let calls = {};
let serviceResult;
let serviceError;

const serviceNames = [
  "startInnings",
  "getInningsState",
  "recordDelivery",
  "getLiveMatches",
  "getMatchScorecard",
  "getPlayerOfMatchRecommendations",
  "selectPlayerOfMatch",
  "changeBowler",
  "changeBatter",
  "swapEnds",
  "undoLastEvent",
  "completeInnings",
];

const scoringServiceMock = {};

for (const name of serviceNames) {
  scoringServiceMock[name] = async (args) => {
    calls[name] = args;
    if (serviceError) throw serviceError;
    return serviceResult;
  };
}

Module._load = function (request, parent, isMain) {
  if (request === "../services/scoringService") {
    return scoringServiceMock;
  }

  return originalLoad.call(this, request, parent, isMain);
};

const {
  getPublicLiveMatches,
  getPublicInningsState,
  getPublicMatchScorecard,
  getPublicPlayerOfMatchRecommendations,
  startInnings,
  addDelivery,
  selectMatchPlayerOfMatch,
} = require("../controllers/scoringController");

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

const request = (overrides = {}) => ({
  params: {},
  body: {},
  member: {
    id: "member-1",
    full_name: "Test Member",
    login_name: "testmember",
  },
  app: {
    get: () => null,
  },
  ...overrides,
});

test("returns public live matches with count", async () => {
  calls = {};
  serviceError = null;
  serviceResult = [{ id: "match-1" }, { id: "match-2" }];
  const res = response();

  await getPublicLiveMatches(request(), res);


  assert.equal(res.statusCode, 200);
  assert.equal(res.body.count, 2);
  assert.deepEqual(res.body.data, serviceResult);
});

test("returns a public match scorecard", async () => {
  calls = {};
  serviceError = null;
  serviceResult = { match: { id: "match-1" }, innings: [] };
  const res = response();

  await getPublicMatchScorecard(
    request({ params: { matchId: "match-1" } }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.data, serviceResult);
  assert.equal(calls.getMatchScorecard, "match-1");
});

test("returns public Player of the Match recommendations", async () => {
  calls = {};
  serviceError = null;
  serviceResult = [{ playerId: "player-1", reasons: ["Top scorer"] }];
  const res = response();

  await getPublicPlayerOfMatchRecommendations(
    request({ params: { matchId: "match-1" } }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.data, serviceResult);
  assert.equal(calls.getPlayerOfMatchRecommendations, "match-1");
});

test("starts an innings and broadcasts the score update", async () => {
  calls = {};
  serviceError = null;
  serviceResult = { innings: { id: "innings-1" } };

  let emittedEvent;
  let emittedPayload;

  const req = request({
    body: { matchId: "match-1", inningsNumber: 1 },
    app: {
      get: () => ({
        emit: (event, payload) => {
          emittedEvent = event;
          emittedPayload = payload;
        },
      }),
    },
  });

  const res = response();

  await startInnings(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 201);
  assert.equal(calls.startInnings.matchId, "match-1");
  assert.equal(calls.startInnings.actorMemberId, "member-1");
  assert.equal(calls.startInnings.actorLabel, "Test Member");
  assert.equal(emittedEvent, "score:update");
  assert.equal(emittedPayload.action, "start_innings");
  assert.equal(emittedPayload.inningsId, "innings-1");
  assert.deepEqual(emittedPayload.result, serviceResult);
});

test("returns 404 when public innings state is not found", async () => {
  calls = {};
  serviceError = new Error("Innings not found");
  const res = response();

  await getPublicInningsState(
    request({ params: { inningsId: "innings-missing" } }),
    res,
    (error) => {
      throw error;
    }
  );

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.success, false);
  assert.equal(calls.getInningsState, "innings-missing");

  serviceError = null;
});

test("records a delivery and broadcasts the score update", async () => {
  calls = {};
  serviceError = null;
  serviceResult = { deliveryId: "delivery-1" };

  let emittedEvent;
  let emittedPayload;

  const req = request({
    params: { inningsId: "innings-1" },
    body: { batterRuns: 4, isLegal: true },
    app: {
      get: () => ({
        emit: (event, payload) => {
          emittedEvent = event;
          emittedPayload = payload;
        },
      }),
    },
  });

  const res = response();

  await addDelivery(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 201);
  assert.deepEqual(calls.recordDelivery, {
    batterRuns: 4,
    isLegal: true,
    inningsId: "innings-1",
    actorMemberId: "member-1",
    actorLabel: "Test Member",
  });

  assert.equal(emittedEvent, "score:update");
  assert.equal(emittedPayload.action, "record_delivery");
  assert.equal(emittedPayload.inningsId, "innings-1");
  assert.deepEqual(emittedPayload.result, serviceResult);
  assert.ok(!Number.isNaN(Date.parse(emittedPayload.timestamp)));
});

test("selects Player of the Match and broadcasts the award", async () => {
  calls = {};
  serviceError = null;
  serviceResult = { playerId: "player-1" };

  let emittedEvent;
  let emittedPayload;

  const req = request({
    params: { matchId: "match-1" },
    body: {
      playerId: "player-1",
      selectionNotes: "Excellent all-round performance",
    },
    app: {
      get: () => ({
        emit: (event, payload) => {
          emittedEvent = event;
          emittedPayload = payload;
        },
      }),
    },
  });

  const res = response();

  await selectMatchPlayerOfMatch(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);
  assert.equal(calls.selectPlayerOfMatch.matchId, "match-1");
  assert.equal(calls.selectPlayerOfMatch.playerId, "player-1");
  assert.equal(
    calls.selectPlayerOfMatch.selectionNotes,
    "Excellent all-round performance"
  );
  assert.equal(calls.selectPlayerOfMatch.actorMemberId, "member-1");

  assert.equal(emittedEvent, "score:update");
  assert.equal(emittedPayload.action, "select_award");
  assert.equal(emittedPayload.matchId, "match-1");
  assert.deepEqual(emittedPayload.result, serviceResult);
});

test("forwards database errors to Express error handling", async () => {
  calls = {};
  serviceError = Object.assign(
    new Error("Database unavailable"),
    { code: "08006" }
  );

  const res = response();
  let forwardedError;

  await getPublicLiveMatches(request(), res, (error) => {
    forwardedError = error;
  });

  assert.equal(forwardedError, serviceError);
  assert.equal(res.body, null);

  serviceError = null;
});