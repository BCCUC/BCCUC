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
  startInnings,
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

test("accepts four runs completed by running on a no-ball", () => {
  const result = validateDeliveryInput({
    ...validDelivery(),
    noBalls: 1,
    batterRuns: 4,
    runsCompleted: 4,
  });

  assert.equal(result.batterRuns, 4);
  assert.equal(result.runsCompleted, 4);
  assert.equal(result.totalRuns, 5);
  assert.equal(result.bowlerRunsConceded, 5);
  assert.equal(result.isLegalDelivery, false);
});

test("accepts a four boundary on a no-ball without completed runs", () => {
  const result = validateDeliveryInput({
    ...validDelivery(),
    noBalls: 1,
    batterRuns: 4,
    runsCompleted: 0,
  });

  assert.equal(result.batterRuns, 4);
  assert.equal(result.runsCompleted, 0);
  assert.equal(result.totalRuns, 5);
  assert.equal(result.bowlerRunsConceded, 5);
});

test("accepts a six boundary on a no-ball without completed runs", () => {
  const result = validateDeliveryInput({
    ...validDelivery(),
    noBalls: 1,
    batterRuns: 6,
    runsCompleted: 0,
  });

  assert.equal(result.batterRuns, 6);
  assert.equal(result.runsCompleted, 0);
  assert.equal(result.totalRuns, 7);
  assert.equal(result.bowlerRunsConceded, 7);
});

test("rejects more than four completed running runs on a no-ball", () => {
  assert.throws(
    () =>
      validateDeliveryInput({
        ...validDelivery(),
        noBalls: 1,
        batterRuns: 5,
        runsCompleted: 5,
      }),
    /No-ball runs/
  );
});

test("rejects six runs recorded as completed running runs on a no-ball", () => {
  assert.throws(
    () =>
      validateDeliveryInput({
        ...validDelivery(),
        noBalls: 1,
        batterRuns: 6,
        runsCompleted: 6,
      }),
    /No-ball runs/
  );
});

test("continues rejecting completed runs on an ordinary boundary", () => {
  assert.throws(
    () =>
      validateDeliveryInput({
        ...validDelivery(),
        batterRuns: 4,
        runsCompleted: 4,
      }),
    /Boundary runs/
  );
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

test("accepts run-outs with completed runs without a separate crossing prompt", () => {
  const result = validateDeliveryInput({
    ...validDelivery(),
    dismissalType: "run_out",
    dismissedPlayerId: "striker-1",
    runsCompleted: 1,
  });

  assert.equal(result.dismissalType, "run_out");
  assert.equal(result.runsCompleted, 1);
  assert.equal(result.battersCrossed, false);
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

// START INNINGS VALIDATION

const validInnings = () => ({
  matchId: "match-1",
  inningsType: "regular",
  inningsNumber: 1,
  battingTeamId: "team-1",
  bowlingTeamId: "team-2",
  strikerId: "player-1",
  nonStrikerId: "player-2",
  bowlerId: "player-3",
});

test("rejects missing match ID", async () => {
  await assert.rejects(
    startInnings({
      ...validInnings(),
      matchId: "",
    }),
    /Match ID/
  );
});

test("rejects identical batting and bowling teams", async () => {
  await assert.rejects(
    startInnings({
      ...validInnings(),
      bowlingTeamId: "team-1",
    }),
    /teams must be different/
  );
});

test("rejects identical opening batters", async () => {
  await assert.rejects(
    startInnings({
      ...validInnings(),
      nonStrikerId: "player-1",
    }),
    /three different players/
  );
});

test("rejects bowler who is also an opening batter", async () => {
  await assert.rejects(
    startInnings({
      ...validInnings(),
      bowlerId: "player-1",
    }),
    /three different players/
  );
});

test("rejects unsupported innings type", async () => {
  await assert.rejects(
    startInnings({
      ...validInnings(),
      inningsType: "invalid",
    }),
    /Invalid innings type/
  );
});

test("rejects innings number other than 1 or 2", async () => {
  await assert.rejects(
    startInnings({
      ...validInnings(),
      inningsNumber: 3,
    }),
    /Innings number must be 1 or 2/
  );
});

test("rejects Super Over number on regular innings", async () => {
  await assert.rejects(
    startInnings({
      ...validInnings(),
      superOverNumber: 1,
    }),
    /regular innings cannot have a Super Over number/
  );
});

test("rejects Super Over without a valid Super Over number", async () => {
  await assert.rejects(
    startInnings({
      ...validInnings(),
      inningsType: "super_over",
    }),
    /valid Super Over number is required/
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

// START INNINGS DATABASE MOCK


const createInningsMock = ({
  matchStatus = "scheduled",
  matchExists = true,
  oversPerInnings = 4,
  matchStage = "League Stage",
  tournamentId = "tournament-1",
  matchNumber = 2,
  matchType = "league",
  teams = [{ team_id: "team-1" }, { team_id: "team-2" }],
  existingInnings = [],
  previousOpeners = [],
  players = [
    { team_id: "team-1", player_id: "player-1" },
    { team_id: "team-1", player_id: "player-2" },
    { team_id: "team-2", player_id: "player-3" },
  ],
} = {}) => {
  const queries = [];

  const client = {
    query: async (sql, params = []) => {
      const normalizedSql = sql.replace(/\s+/g, " ").trim();
      queries.push({ sql: normalizedSql, params });

      if (
        normalizedSql === "BEGIN" ||
        normalizedSql === "COMMIT" ||
        normalizedSql === "ROLLBACK"
      ) {
        return { rows: [], rowCount: 0 };
      }

      // Historical opening-batter lookup based on first active delivery.
      if (
        normalizedSql.includes("WITH first_active_delivery") &&
        normalizedSql.includes("JOIN deliveries d")
      ) {
        return {
          rows: previousOpeners,
          rowCount: previousOpeners.length,
        };
      }

      // Save the selected match overs before the first innings exists.
      if (normalizedSql.startsWith("UPDATE matches AS m")) {
        return {
          rows: [{ overs_per_innings: params[1] }],
          rowCount: 1,
        };
      }

      // Current match lookup.
      if (
        normalizedSql.includes(
          "JOIN tournaments t ON t.id = m.tournament_id"
        )
      ) {
        const rows = matchExists
          ? [
              {
                id: "match-1",
                tournament_id: tournamentId,
                match_number: matchNumber,
                match_type: matchType,
                match_stage: matchStage,
                status: matchStatus,
                batting_first_team_id: null,
                overs_per_innings: oversPerInnings,
              },
            ]
          : [];

        return {
          rows,
          rowCount: rows.length,
        };
      }

      if (normalizedSql.includes("FROM match_teams")) {
        return { rows: teams, rowCount: teams.length };
      }

      if (normalizedSql.includes("FROM innings")) {
        return {
          rows: existingInnings,
          rowCount: existingInnings.length,
        };
      }

      if (normalizedSql.includes("FROM match_players")) {
        return { rows: players, rowCount: players.length };
      }

      if (normalizedSql.includes("INSERT INTO innings (")) {
        return {
          rows: [{ id: "innings-1", match_id: "match-1" }],
          rowCount: 1,
        };
      }

      return { rows: [], rowCount: 1 };
    },
    release: () => {},
  };

  fakePool.connect = async () => client;

  return { queries };
};

test("starts a regular first innings and records its initial state", async () => {
  const { queries } = createInningsMock();

  const result = await startInnings(validInnings());

  assert.equal(result.innings.id, "innings-1");
  assert.equal(result.state.strikerId, "player-1");
  assert.equal(result.state.nonStrikerId, "player-2");
  assert.equal(result.state.currentBowlerId, "player-3");
  assert.equal(result.state.nextBattingPosition, 3);
  assert.equal(result.state.lastEventNumber, 1);
  assert.equal(result.oversLimit, 4);

  assert.ok(
    queries.some((query) =>
      query.sql.includes("INSERT INTO innings_state")
    )
  );

  assert.ok(
    queries.some((query) =>
      query.sql.includes("INSERT INTO match_player_stats")
    )
  );

  assert.ok(
    queries.some((query) =>
      query.sql.includes("INSERT INTO innings_events")
    )
  );

  assert.ok(
    queries.some((query) =>
      query.sql.includes("UPDATE matches")
    )
  );
});

test("starts a Super Over with a one-over limit", async () => {
  createInningsMock();

  const result = await startInnings({
    ...validInnings(),
    inningsType: "super_over",
    superOverNumber: 1,
  });

  assert.equal(result.oversLimit, 1);
});

test("allows any valid opening pair in a team's first league match", async () => {
  createInningsMock({
    matchNumber: 1,
    previousOpeners: [],
  });

  const result = await startInnings(validInnings());

  assert.equal(result.innings.id, "innings-1");
});

test("rejects a repeated opening pair even when the order is reversed", async () => {
  createInningsMock({
    previousOpeners: [
      { player_id: "player-1" },
      { player_id: "player-2" },
    ],
  });

  await assert.rejects(
    startInnings({
      ...validInnings(),
      strikerId: "player-2",
      nonStrikerId: "player-1",
    }),
    /At least one opening batter must be making their first League Stage opening appearance/
  );
});

test("rejects both openers returning from the previous league match", async () => {
  createInningsMock({
    previousOpeners: [
      { player_id: "player-1" },
      { player_id: "player-2" },
    ],
  });

  await assert.rejects(
    startInnings(validInnings()),
    /At least one opening batter must be making their first League Stage opening appearance/  );
});

test("allows one returning opener with a new partner", async () => {
  createInningsMock({
    previousOpeners: [
      { player_id: "player-1" },
      { player_id: "player-2" },
    ],
    players: [
      { team_id: "team-1", player_id: "player-1" },
      { team_id: "team-1", player_id: "player-4" },
      { team_id: "team-2", player_id: "player-3" },
    ],
  });

  const result = await startInnings({
    ...validInnings(),
    strikerId: "player-1",
    nonStrikerId: "player-4",
  });

  assert.equal(result.innings.id, "innings-1");
});

test("does not enforce opening-pair history in semi-finals", async () => {
  createInningsMock({
    matchType: "semi_final",
    matchStage: "Semi Final",
    previousOpeners: [
      { player_id: "player-1" },
      { player_id: "player-2" },
    ],
  });

  const result = await startInnings(validInnings());

  assert.equal(result.innings.id, "innings-1");
});

test("does not enforce opening-pair history in finals", async () => {
  createInningsMock({
    matchType: "final",
    matchStage: "Final",
    previousOpeners: [
      { player_id: "player-1" },
      { player_id: "player-2" },
    ],
  });

  const result = await startInnings(validInnings());

  assert.equal(result.innings.id, "innings-1");
});

test("scopes opening-pair history to the same tournament, batting team, and earlier matches", async () => {
  const { queries } = createInningsMock({
    tournamentId: "tournament-7",
    matchNumber: 5,
    previousOpeners: [],
  });

  await startInnings(validInnings());

  const historyQuery = queries.find((query) =>
    query.sql.includes("WITH first_active_delivery") &&
    query.sql.includes("JOIN deliveries d")
  );

  assert.ok(historyQuery, "opening history query should run");

  assert.deepEqual(historyQuery.params, [
    "tournament-7",
    "team-1",
    5,
  ]);

  assert.match(historyQuery.sql, /prior_match\.match_type = 'league'/);
  assert.match(historyQuery.sql, /prior_match\.match_stage = 'League Stage'/);
  assert.match(historyQuery.sql, /prior_match\.match_number < \$3/);
  assert.match(historyQuery.sql, /i\.batting_team_id = \$2/);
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