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
  enforceFourthOverBowlerRule,
} = require("../services/scoringService");

// Restore normal module loading.
Module._load = originalLoad;

const createClient = ({
  previousBowlers = [],
  earlyBowlers = [],
} = {}) => {
  const calls = [];

  return {
    calls,
    query: async (sql, params) => {
      calls.push({ sql, params });

      if (sql.includes("FROM matches prior_match")) {
        return { rows: previousBowlers.map((bowler_id) => ({ bowler_id })) };
      }

      if (
        sql.includes("FROM deliveries d") &&
        sql.includes("d.innings_id = $1")
      ) {
        return { rows: earlyBowlers.map((bowler_id) => ({ bowler_id })) };
      }

      throw new Error("Unexpected SQL query in bowler rotation test.");
    },
  };
};

const createRuleInput = (overrides = {}) => ({
  tournamentId: "tournament-1",
  matchNumber: 4,
  matchType: "league",
  matchStage: "League Stage",
  inningsType: "regular",
  oversPerInnings: 4,
  bowlingTeamId: "team-2",
  inningsId: "innings-4",
  overNumber: 4,
  bowlerId: "old-bowler-1",
  ...overrides,
});

test("rejects a previously used bowler in over four when no new bowler has bowled in overs one to three", async () => {
  const client = createClient({
    previousBowlers: ["old-bowler-1", "old-bowler-2", "old-bowler-3"],
  });

  await assert.rejects(
    enforceFourthOverBowlerRule(
      client,
      createRuleInput()
    ),
    /A bowler who has never completed an over in an earlier League Stage match must bowl the fourth over/
  );

  assert.equal(client.calls.length, 2);
});

test("allows a genuinely new bowler in the fourth over", async () => {
  const client = createClient({
    previousBowlers: ["old-bowler-1", "old-bowler-2", "old-bowler-3"],
  });

  await assert.doesNotReject(
    enforceFourthOverBowlerRule(
      client,
      createRuleInput({ bowlerId: "new-bowler-1" })
    )
  );
});

test("allows a previously used bowler in over four if a new bowler delivered in an earlier over", async () => {
  const client = createClient({
    previousBowlers: ["old-bowler-1", "old-bowler-2", "old-bowler-3"],
    earlyBowlers: ["old-bowler-1", "new-bowler-1"],
  });

  await assert.doesNotReject(
    enforceFourthOverBowlerRule(
      client,
      createRuleInput()
    )
  );
});

test("does not treat a previously used bowler as new", async () => {
  const client = createClient({
    previousBowlers: ["old-bowler-1", "old-bowler-2"],
    earlyBowlers: ["old-bowler-1"],
  });

  await assert.rejects(
    enforceFourthOverBowlerRule(
      client,
      createRuleInput()
    ),
    /must bowl the fourth over/
  );
});

test("does not apply the rule to semi-finals", async () => {
  const client = createClient();

  await assert.doesNotReject(
    enforceFourthOverBowlerRule(
      client,
      createRuleInput({ matchType: "semi_final" })
    )
  );

  assert.equal(client.calls.length, 0);
});

test("does not apply the rule to finals", async () => {
  const client = createClient();

  await assert.doesNotReject(
    enforceFourthOverBowlerRule(
      client,
      createRuleInput({ matchType: "final" })
    )
  );

  assert.equal(client.calls.length, 0);
});

test("does not apply the rule outside a four-over innings", async () => {
  const client = createClient();

  await assert.doesNotReject(
    enforceFourthOverBowlerRule(
      client,
      createRuleInput({ oversPerInnings: 5 })
    )
  );

  assert.equal(client.calls.length, 0);
});

test("does not apply the rule before the fourth over", async () => {
  const client = createClient();

  await assert.doesNotReject(
    enforceFourthOverBowlerRule(
      client,
      createRuleInput({ overNumber: 3 })
    )
  );

  assert.equal(client.calls.length, 0);
});

test("checks earlier bowlers using the same tournament, bowling team, and earlier match number", async () => {
  const client = createClient({
    previousBowlers: ["old-bowler-1"],
  });

  await assert.rejects(
    enforceFourthOverBowlerRule(
      client,
      createRuleInput()
    ),
    /must bowl the fourth over/
  );

  assert.deepEqual(client.calls[0].params, [
    "tournament-1",
    "team-2",
    4,
  ]);

  assert.deepEqual(client.calls[1].params, ["innings-4", 3]);
  assert.match(client.calls[0].sql, /HAVING COUNT\(\*\) FILTER/);
  assert.match(client.calls[0].sql, /d\.is_legal_delivery IS TRUE/);
  assert.match(client.calls[1].sql, /HAVING COUNT\(\*\) FILTER/);
  assert.match(client.calls[1].sql, /d\.is_legal_delivery IS TRUE/);
});

test("does not apply the rule to non-regular innings", async () => {
  const client = createClient();

  await assert.doesNotReject(
    enforceFourthOverBowlerRule(
      client,
      createRuleInput({ inningsType: "super_over" })
    )
  );

  assert.equal(client.calls.length, 0);
});