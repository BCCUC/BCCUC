const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

// Mock PostgreSQL before loading the scoring service.
const fakePool = {
  query: async () => ({ rows: [] }),
};

const originalLoad = Module._load;

Module._load = function (request, parent, isMain) {
  if (request === "../config/db") {
    return { pool: fakePool };
  }

  return originalLoad.call(this, request, parent, isMain);
};

const {
  validateDeliveryInput,
  withTransaction,
} = require("../services/scoringService");

// Restore normal module loading.
Module._load = originalLoad;

const validDelivery = () => ({
  strikerId: "striker-1",
  nonStrikerId: "striker-2",
  bowlerId: "bowler-1",
});

// VALID INPUT

test("accepts a valid delivery with default values", () => {
  const result = validateDeliveryInput(validDelivery());

  assert.equal(result.totalRuns, 0);
  assert.equal(result.bowlerRunsConceded, 0);
  assert.equal(result.isLegalDelivery, true);
  assert.equal(result.ballsFaced, 1);
});

test("calculates batter runs correctly", () => {
  const result = validateDeliveryInput({
    ...validDelivery(),
    batterRuns: 4,
  });

  assert.equal(result.totalRuns, 4);
  assert.equal(result.bowlerRunsConceded, 4);
});

test("includes byes in total runs but not bowler runs", () => {
  const result = validateDeliveryInput({
    ...validDelivery(),
    byes: 2,
  });

  assert.equal(result.totalRuns, 2);
  assert.equal(result.bowlerRunsConceded, 0);
  assert.equal(result.isLegalDelivery, true);
});

test("includes leg-byes in total runs but not bowler runs", () => {
  const result = validateDeliveryInput({
    ...validDelivery(),
    legByes: 1,
  });

  assert.equal(result.totalRuns, 1);
  assert.equal(result.bowlerRunsConceded, 0);
});

test("counts wides as runs conceded but not balls faced", () => {
  const result = validateDeliveryInput({
    ...validDelivery(),
    wides: 1,
  });

  assert.equal(result.totalRuns, 1);
  assert.equal(result.bowlerRunsConceded, 1);
  assert.equal(result.isLegalDelivery, false);
  assert.equal(result.ballsFaced, 0);
});

test("counts no-balls as runs conceded and balls faced", () => {
  const result = validateDeliveryInput({
    ...validDelivery(),
    noBalls: 1,
  });

  assert.equal(result.totalRuns, 1);
  assert.equal(result.bowlerRunsConceded, 1);
  assert.equal(result.isLegalDelivery, false);
  assert.equal(result.ballsFaced, 1);
});

test("includes penalty runs in total but not bowler runs", () => {
  const result = validateDeliveryInput({
    ...validDelivery(),
    penaltyRuns: 5,
  });

  assert.equal(result.totalRuns, 5);
  assert.equal(result.bowlerRunsConceded, 0);
});

test("calculates combined delivery runs correctly", () => {
  const result = validateDeliveryInput({
    ...validDelivery(),
    batterRuns: 3,
    penaltyRuns: 5,
  });

  assert.equal(result.totalRuns, 8);
  assert.equal(result.bowlerRunsConceded, 3);
});

// INVALID INPUT

test("rejects missing delivery information", () => {
  assert.throws(
    () => validateDeliveryInput(null),
    /Delivery information must be provided/
  );
});

test("rejects missing player IDs", () => {
  assert.throws(
    () => validateDeliveryInput({}),
    /Striker/
  );
});

test("rejects identical striker and non-striker IDs", () => {
  assert.throws(
    () =>
      validateDeliveryInput({
        ...validDelivery(),
        nonStrikerId: "striker-1",
      }),
    /must be different/
  );
});

test("rejects a bowler who is also an active batter", () => {
  assert.throws(
    () =>
      validateDeliveryInput({
        ...validDelivery(),
        bowlerId: "striker-1",
      }),
    /bowler/i
  );
});

test("rejects negative runs", () => {
  assert.throws(
    () =>
      validateDeliveryInput({
        ...validDelivery(),
        batterRuns: -1,
      }),
    /non-negative integer/
  );
});

test("rejects fractional runs", () => {
  assert.throws(
    () =>
      validateDeliveryInput({
        ...validDelivery(),
        batterRuns: 1.5,
      }),
    /non-negative integer/
  );
});

test("rejects wides combined with batter runs", () => {
  assert.throws(
    () =>
      validateDeliveryInput({
        ...validDelivery(),
        wides: 1,
        batterRuns: 2,
      }),
    /wide/i
  );
});

test("rejects wides combined with byes", () => {
  assert.throws(
    () =>
      validateDeliveryInput({
        ...validDelivery(),
        wides: 1,
        byes: 1,
      }),
    /wide/i
  );
});

test("rejects simultaneous byes and leg-byes", () => {
  assert.throws(
    () =>
      validateDeliveryInput({
        ...validDelivery(),
        byes: 1,
        legByes: 1,
      }),
    /byes/i
  );
});

test("rejects an incorrect legal-delivery flag", () => {
  assert.throws(
    () =>
      validateDeliveryInput({
        ...validDelivery(),
        wides: 1,
        isLegalDelivery: true,
      }),
    /legal/i
  );
});

test("rejects an unsupported dismissal type", () => {
  assert.throws(
    () =>
      validateDeliveryInput({
        ...validDelivery(),
        dismissalType: "fake_dismissal",
        dismissedPlayerId: "striker-1",
      }),
    /dismissal/i
  );
});

test("rejects a dismissed player who is not currently batting", () => {
  assert.throws(
    () =>
      validateDeliveryInput({
        ...validDelivery(),
        dismissalType: "bowled",
        dismissedPlayerId: "other-player",
      }),
    /dismissed player/i
  );
});

test("rejects a fielder for a bowled dismissal", () => {
  assert.throws(
    () =>
      validateDeliveryInput({
        ...validDelivery(),
        dismissalType: "bowled",
        dismissedPlayerId: "striker-1",
        fielderId: "fielder-1",
      }),
    /fielder/i
  );
});

test("rejects run-outs with completed runs when crossing is unconfirmed", () => {
  assert.throws(
    () =>
      validateDeliveryInput({
        ...validDelivery(),
        dismissalType: "run_out",
        dismissedPlayerId: "striker-1",
        runsCompleted: 1,
      }),
    /confirm whether the batters crossed/i
  );
});

test("accepts a run-out when crossing is explicitly confirmed", () => {
  const result = validateDeliveryInput({
    ...validDelivery(),
    dismissalType: "run_out",
    dismissedPlayerId: "striker-1",
    runsCompleted: 1,
    battersCrossed: true,
  });

  assert.equal(result.dismissalType, "run_out");
  assert.equal(result.battersCrossed, true);
});

test("rejects battersCrossed for a non-run-out dismissal", () => {
  assert.throws(
    () =>
      validateDeliveryInput({
        ...validDelivery(),
        dismissalType: "bowled",
        dismissedPlayerId: "striker-1",
        battersCrossed: true,
      }),
    /run-out/i
  );
});

test("accepts a valid incoming batter ID", () => {
  const result = validateDeliveryInput({
    ...validDelivery(),
    dismissalType: "bowled",
    dismissedPlayerId: "striker-1",
    incomingBatterId: "striker-3",
  });

  assert.equal(result.incomingBatterId, "striker-3");
});


// DATABASE TRANSACTIONS

test("commits a successful transaction and releases the client", async () => {
  const queries = [];
  let released = false;

  fakePool.connect = async () => ({
    query: async (sql) => {
      queries.push(sql);
      return { rows: [] };
    },
    release: () => {
      released = true;
    },
  });

  const result = await withTransaction(async () => "success");

  assert.equal(result, "success");
  assert.deepEqual(queries, ["BEGIN", "COMMIT"]);
  assert.equal(released, true);
});

test("rolls back a failed callback and releases the client", async () => {
  const queries = [];
  let released = false;
  const originalError = new Error("Scoring operation failed");

  fakePool.connect = async () => ({
    query: async (sql) => {
      queries.push(sql);
      return { rows: [] };
    },
    release: () => {
      released = true;
    },
  });

  await assert.rejects(
    withTransaction(async () => {
      throw originalError;
    }),
    (error) => error === originalError
  );

  assert.deepEqual(queries, ["BEGIN", "ROLLBACK"]);
  assert.equal(released, true);
});

test("rolls back when commit fails and releases the client", async () => {
  const queries = [];
  let released = false;
  const commitError = new Error("Commit failed");

  fakePool.connect = async () => ({
    query: async (sql) => {
      queries.push(sql);

      if (sql === "COMMIT") {
        throw commitError;
      }

      return { rows: [] };
    },
    release: () => {
      released = true;
    },
  });

  await assert.rejects(
    withTransaction(async () => "success"),
    (error) => error === commitError
  );

  assert.deepEqual(queries, ["BEGIN", "COMMIT", "ROLLBACK"]);
  assert.equal(released, true);
});

test("preserves the original error when rollback also fails", async () => {
  const queries = [];
  let released = false;
  const originalError = new Error("Scoring operation failed");

  fakePool.connect = async () => ({
    query: async (sql) => {
      queries.push(sql);

      if (sql === "ROLLBACK") {
        throw new Error("Rollback failed");
      }

      return { rows: [] };
    },
    release: () => {
      released = true;
    },
  });

  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    await assert.rejects(
      withTransaction(async () => {
        throw originalError;
      }),
      (error) => error === originalError
    );
  } finally {
    console.error = originalConsoleError;
  }

  assert.deepEqual(queries, ["BEGIN", "ROLLBACK"]);
  assert.equal(released, true);
});