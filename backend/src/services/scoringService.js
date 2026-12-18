const { pool } = require("../config/db");

const {
  syncTournamentKnockoutFixtures,
  clearTournamentKnockoutAssignmentsAfterUndo,
} = require("./tournamentService");

/*
|--------------------------------------------------------------------------
| Scoring constants
|--------------------------------------------------------------------------
*/

const DISMISSAL_TYPES = new Set([
  "bowled",
  "caught",
  "lbw",
  "run_out",
  "stumped",
  "hit_wicket",
  "retired_out",
  "obstructing_field",
  "hit_ball_twice",
  "timed_out",
]);

/*
|--------------------------------------------------------------------------
| Validation helpers
|--------------------------------------------------------------------------
*/

const isValidId = (value) => {
  return (
    (typeof value === "number" && Number.isInteger(value) && value > 0) ||
    (typeof value === "string" && value.trim().length > 0)
  );
};

const validateId = (value, fieldName) => {
  if (!isValidId(value)) {
    throw new Error(`${fieldName} is required and must be a valid ID.`);
  }
};

const validateNonNegativeInteger = (value, fieldName) => {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${fieldName} must be a non-negative integer.`);
  }
};

/*
|--------------------------------------------------------------------------
| Delivery validation
|--------------------------------------------------------------------------
|
| This function validates and normalizes a delivery before database writes.
| It does not modify the database.
|
*/

const validateDeliveryInput = (input) => {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Delivery information must be provided.");
  }

  const {
    strikerId,
    nonStrikerId,
    bowlerId,
    batterRuns = 0,
    byes = 0,
    legByes = 0,
    wides = 0,
    noBalls = 0,
    penaltyRuns = 0,
    isLegalDelivery,
    dismissalType = null,
    dismissedPlayerId = null,
    fielderId = null,
    runsCompleted = 0,
    battersCrossed = false,
    incomingBatterId = null,
  } = input;

  // Validate participating players.

  validateId(strikerId, "Striker");
  validateId(nonStrikerId, "Non-striker");
  validateId(bowlerId, "Bowler");

  if (String(strikerId) === String(nonStrikerId)) {
    throw new Error("Striker and non-striker must be different players.");
  }

  if (
    String(bowlerId) === String(strikerId) ||
    String(bowlerId) === String(nonStrikerId)
  ) {
    throw new Error("The bowler cannot be one of the batting players.");
  }

  // Validate runs and extras.

  const runValues = {
    batterRuns,
    byes,
    legByes,
    wides,
    noBalls,
    penaltyRuns,
  };

  for (const [field, value] of Object.entries(runValues)) {
    validateNonNegativeInteger(value, field);
  }

  // A wide cannot be combined with batter runs, byes, leg-byes or a no-ball.

  if (wides > 0) {
    if (
      batterRuns > 0 ||
      byes > 0 ||
      legByes > 0 ||
      noBalls > 0
    ) {
      throw new Error(
        "A wide cannot be combined with batter runs, byes, leg-byes or a no-ball."
      );
    }
  }

  // Byes and leg-byes cannot occur together.

  if (byes > 0 && legByes > 0) {
    throw new Error("Byes and leg-byes cannot be recorded together.");
  }

  // Determine whether this delivery advances the legal-ball count.

  const expectedLegalDelivery = wides === 0 && noBalls === 0;

  if (
    isLegalDelivery !== undefined &&
    isLegalDelivery !== expectedLegalDelivery
  ) {
    throw new Error(
      "Legal-ball status does not match the recorded extras."
    );
  }

  // Validate dismissal information.

  if (dismissalType !== null && !DISMISSAL_TYPES.has(dismissalType)) {
    throw new Error("Invalid dismissal type.");
  }

  if (dismissalType === null && dismissedPlayerId !== null) {
    throw new Error(
      "A dismissed player cannot be provided without a dismissal type."
    );
  }

  if (dismissalType !== null && dismissedPlayerId === null) {
    throw new Error(
      "A dismissed player is required when recording a dismissal."
    );
  }

  if (dismissedPlayerId !== null) {
    validateId(dismissedPlayerId, "Dismissed player");

    if (
      String(dismissedPlayerId) !== String(strikerId) &&
      String(dismissedPlayerId) !== String(nonStrikerId)
    ) {
      throw new Error(
        "The dismissed player must be the striker or non-striker."
      );
    }
  }

  if (fielderId !== null) {
    validateId(fielderId, "Fielder");
  }

  // A fielder is only relevant to dismissals where a fielder may be involved.

  if (
    fielderId !== null &&
    !["caught", "run_out", "stumped"].includes(dismissalType)
  ) {
    throw new Error(
      "A fielder can only be specified for caught, run out or stumped dismissals."
    );
  }

      validateNonNegativeInteger(runsCompleted, "runsCompleted");

  if (noBalls > 0) {
    const validNoBallRunningRuns =
      runsCompleted >= 0 &&
      runsCompleted <= 4 &&
      batterRuns === runsCompleted;

    const validNoBallBoundary =
      runsCompleted === 0 &&
      [0, 4, 6].includes(batterRuns);

    if (!validNoBallRunningRuns && !validNoBallBoundary) {
      throw new Error(
        "No-ball runs must be recorded as 0-4 running runs, a four boundary or a six boundary."
      );
    }
  } else if (
    dismissalType !== "run_out" &&
    (batterRuns === 4 || batterRuns === 6) &&
    runsCompleted > 0
  ) {
    throw new Error(
      "Boundary runs cannot also be recorded as completed runs."
    );
  }

  if (typeof battersCrossed !== "boolean") {
    throw new Error("battersCrossed must be true or false.");
  }

  if (dismissalType !== "run_out" && battersCrossed) {
    throw new Error(
      "battersCrossed can only be specified for a run-out dismissal."
    );
  }

  if (incomingBatterId !== null) {
    validateId(incomingBatterId, "Incoming batter");
  }

  // Calculate the values used by the scoring service.

  const totalRuns =
    batterRuns +
    byes +
    legByes +
    wides +
    noBalls +
    penaltyRuns;

  const bowlerRunsConceded =
    batterRuns +
    wides +
    noBalls;

  const ballsFaced = wides === 0 ? 1 : 0;

  return {
    strikerId,
    nonStrikerId,
    bowlerId,

    batterRuns,
    byes,
    legByes,
    wides,
    noBalls,
    penaltyRuns,

    totalRuns,
    bowlerRunsConceded,

    isLegalDelivery: expectedLegalDelivery,
    ballsFaced,

    dismissalType,
    dismissedPlayerId,
    fielderId,

    runsCompleted,
    battersCrossed,
    incomingBatterId,
  };
};

/*
|--------------------------------------------------------------------------
| Database transaction helper
|--------------------------------------------------------------------------
|
| All scoring mutations must use this helper.
| A transaction is committed only when every operation succeeds.
|
*/

const withTransaction = async (callback) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await callback(client);

    await client.query("COMMIT");

    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error(
        "Scoring transaction rollback failed:",
        rollbackError.message
      );
    }

    throw error;
  } finally {
    client.release();
  }
};

/*
|--------------------------------------------------------------------------
| Regular match result helper
|--------------------------------------------------------------------------
|
| Calculates the result after the second regular innings is completed.
| A level score is awarded to the team that batted first.
|
*/

const finalizeRegularMatchResult = async (
  client,
  { matchId, inningsNumber, actorMemberId, actorLabel }
) => {
  if (Number(inningsNumber) !== 2) return null;

  const inningsResult = await client.query(
    `
      SELECT
        innings_number,
        batting_team_id,
        bowling_team_id,
        total_runs,
        wickets,
        is_completed
      FROM innings
      WHERE match_id = $1
        AND innings_type = 'regular'
      ORDER BY innings_number
      FOR UPDATE
    `,
    [matchId]
  );

  const firstInnings = inningsResult.rows.find(
    (row) => Number(row.innings_number) === 1
  );
  const secondInnings = inningsResult.rows.find(
    (row) => Number(row.innings_number) === 2
  );

  if (
    !firstInnings ||
    !secondInnings ||
    !firstInnings.is_completed ||
    !secondInnings.is_completed
  ) {
    return null;
  }

  const firstRuns = Number(firstInnings.total_runs);
  const secondRuns = Number(secondInnings.total_runs);
  const secondWickets = Number(secondInnings.wickets);

  const previousResultQuery = await client.query(
    `
      SELECT
        status,
        winner_team_id,
        result_type,
        result_method,
        result_description,
        result_explanation,
        result_declared_at,
        completed_at
      FROM matches
      WHERE id = $1
      FOR UPDATE
    `,
    [matchId]
  );

  if (previousResultQuery.rowCount !== 1) {
    throw new Error("Match not found while calculating its result.");
  }

  const previousMatchState = previousResultQuery.rows[0];

  let winnerTeamId;
  const resultType = "win";
  const resultMethod = "regular";
  let resultDescription;

  if (secondRuns > firstRuns) {
    winnerTeamId = secondInnings.batting_team_id;
    resultDescription = `${secondWickets < 10 ? 10 - secondWickets : 0} wickets`;
  } else {
    winnerTeamId = firstInnings.batting_team_id;
    resultDescription = `${firstRuns - secondRuns} runs`;
  }

  // The result is known, but the match must remain in_progress
  // until the Player of the Match award is saved.
  const updatedMatchQuery = await client.query(
    `
      UPDATE matches
      SET
        status = 'in_progress',
        winner_team_id = $2,
        result_type = $3,
        result_method = $4,
        result_description = $5,
        result_explanation = NULL,
        result_declared_at = NOW(),
        completed_at = NULL,
        updated_at = NOW()
      WHERE id = $1
      RETURNING
        status,
        winner_team_id,
        result_type,
        result_method,
        result_description,
        result_explanation,
        result_declared_at,
        completed_at
    `,
    [
      matchId,
      winnerTeamId,
      resultType,
      resultMethod,
      resultDescription,
    ]
  );

  await client.query(
    `
      INSERT INTO score_audit_logs (
        match_id,
        actor_member_id,
        actor_label,
        action,
        entity_type,
        entity_id,
        old_data,
        new_data
      )
      VALUES (
        $1, $2, $3, 'declare_result',
        'match', $4, $5::jsonb, $6::jsonb
      )
    `,
    [
      matchId,
      actorMemberId,
      actorLabel,
      matchId,
      JSON.stringify(previousMatchState),
      JSON.stringify(updatedMatchQuery.rows[0]),
    ]
  );

  return {
    completed: false,
    awaitingPlayerOfMatch: true,
    tied: false,
    winnerTeamId,
    resultType,
    resultMethod,
    resultDescription,
    previousMatchState,
  };
};

// Return players who have actually opened for this team in earlier
// League Stage matches in the same tournament. Only the first active
// delivery of each earlier innings establishes the opening pair.
const getPreviousOpeningBatterIds = async (
  queryable,
  { tournamentId, battingTeamId, matchNumber }
) => {
  const result = await queryable.query(
    `
      WITH first_active_delivery AS (
        SELECT DISTINCT ON (i.id)
          i.id AS innings_id,
          d.striker_id,
          d.non_striker_id
        FROM matches prior_match
        JOIN innings i
          ON i.match_id = prior_match.id
         AND i.innings_type = 'regular'
         AND i.batting_team_id = $2
        JOIN innings_events e
          ON e.innings_id = i.id
         AND e.event_type = 'delivery'
         AND e.undone_at IS NULL
        JOIN deliveries d
          ON d.id = e.delivery_id
        WHERE prior_match.tournament_id = $1
          AND prior_match.match_type = 'league'
          AND prior_match.match_stage = 'League Stage'
          AND prior_match.match_number < $3
        ORDER BY i.id, e.event_number ASC
      )
      SELECT DISTINCT opener.player_id
      FROM first_active_delivery first_delivery
      CROSS JOIN LATERAL (
        VALUES
          (first_delivery.striker_id),
          (first_delivery.non_striker_id)
      ) AS opener(player_id)
      WHERE opener.player_id IS NOT NULL
    `,
    [tournamentId, battingTeamId, matchNumber]
  );

  return new Set(
    result.rows.map((row) => String(row.player_id))
  );
};

const getOpeningBatterEligibility = async (matchId, battingTeamId) => {
  validateId(matchId, "Match ID");
  validateId(battingTeamId, "Batting team");

  const matchResult = await pool.query(
    `
      SELECT
        id,
        tournament_id,
        match_number,
        match_type,
        match_stage
      FROM matches
      WHERE id = $1
    `,
    [matchId]
  );

  if (matchResult.rowCount === 0) {
    throw new Error("Match was not found.");
  }

  const match = matchResult.rows[0];
  const requirementApplies =
    match.match_type === "league" &&
    match.match_stage === "League Stage";

  const previousOpenerIds = requirementApplies
    ? await getPreviousOpeningBatterIds(pool, {
        tournamentId: match.tournament_id,
        battingTeamId,
        matchNumber: match.match_number,
      })
    : new Set();

  const squadResult = await pool.query(
    `
      SELECT
        p.id AS player_id,
        p.full_name,
        p.display_name,
        p.role
      FROM match_players mp
      JOIN players p ON p.id = mp.player_id
      WHERE mp.match_id = $1
        AND mp.team_id = $2
      ORDER BY p.full_name
    `,
    [matchId, battingTeamId]
  );

  const previousOpeners = squadResult.rows
    .filter((player) => previousOpenerIds.has(String(player.player_id)))
    .map((player) => ({
      playerId: player.player_id,
      fullName: player.full_name,
      displayName: player.display_name,
      role: player.role,
    }));

  const eligibleNewOpeners = squadResult.rows
    .filter((player) => !previousOpenerIds.has(String(player.player_id)))
    .map((player) => ({
      playerId: player.player_id,
      fullName: player.full_name,
      displayName: player.display_name,
      role: player.role,
    }));

  return {
    matchId,
    battingTeamId,
    requirementApplies,
    previousOpeners,
    eligibleNewOpeners,
  };
};

const startInnings = async ({
  matchId,
  inningsNumber,
  oversPerInnings,
  inningsType = "regular",
  superOverNumber = null,
  battingTeamId,
  bowlingTeamId,
  strikerId,
  nonStrikerId,
  bowlerId,
  actorMemberId = null,
  actorLabel = "Approved member",
}) => {
  validateId(matchId, "Match ID");
  validateId(battingTeamId, "Batting team");
  validateId(bowlingTeamId, "Bowling team");
  validateId(strikerId, "Striker");
  validateId(nonStrikerId, "Non-striker");
  validateId(bowlerId, "Bowler");

  if (actorMemberId !== null) {
    validateId(actorMemberId, "Actor member");
  }

  if (String(battingTeamId) === String(bowlingTeamId)) {
    throw new Error("Batting and bowling teams must be different.");
  }

  if (
    String(strikerId) === String(nonStrikerId) ||
    String(strikerId) === String(bowlerId) ||
    String(nonStrikerId) === String(bowlerId)
  ) {
    throw new Error(
      "The striker, non-striker and bowler must be three different players."
    );
  }

  if (!["regular", "super_over"].includes(inningsType)) {
    throw new Error("Invalid innings type.");
  }

  if (![1, 2].includes(inningsNumber)) {
    throw new Error("Innings number must be 1 or 2.");
  }

  if (inningsType === "regular" && superOverNumber !== null) {
    throw new Error(
      "A regular innings cannot have a Super Over number."
    );
  }

  if (inningsType === "super_over") {
    if (
      !Number.isInteger(superOverNumber) ||
      superOverNumber < 1
    ) {
      throw new Error(
        "A valid Super Over number is required."
      );
    }
  }

  return withTransaction(async (client) => {
    // Lock the match so two scorers cannot start innings simultaneously.
    const matchResult = await client.query(
      `
        SELECT
          m.id,
          m.tournament_id,
          m.match_number,
          m.match_type,
          m.match_stage,
          m.status,
          m.batting_first_team_id,
          m.overs_per_innings
        FROM matches m
        JOIN tournaments t ON t.id = m.tournament_id
        WHERE m.id = $1
        FOR UPDATE OF m
      `,
      [matchId]
    );

    if (matchResult.rowCount === 0) {
      throw new Error("Match not found.");
    }

    const match = matchResult.rows[0];

    if (!["scheduled", "in_progress"].includes(match.status)) {
      throw new Error(
        "Innings cannot be started because the match is not active."
      );
    }

    // Confirm that both teams are registered for this match.
    const teamsResult = await client.query(
      `
        SELECT team_id
        FROM match_teams
        WHERE match_id = $1
          AND team_id = ANY($2::uuid[])
      `,
      [matchId, [battingTeamId, bowlingTeamId]]
    );

    if (teamsResult.rowCount !== 2) {
      throw new Error(
        "Both batting and bowling teams must belong to this match."
      );
    }

    // Prevent duplicate innings creation.
    const existingResult = await client.query(
      `
        SELECT id
        FROM innings
        WHERE match_id = $1
          AND innings_type = $2
          AND innings_number = $3
          AND super_over_number IS NOT DISTINCT FROM $4
        LIMIT 1
      `,
      [matchId, inningsType, inningsNumber, superOverNumber]
    );

    if (existingResult.rowCount > 0) {
      throw new Error("This innings has already been started.");
    }

    // Enforce first-time opening participation in League Stage matches.
    // A player counts as an opener only after facing/being at the crease
    // for an actual active delivery, not merely after innings setup.
    if (
      match.match_type === "league" &&
      match.match_stage === "League Stage" &&
      inningsType === "regular"
    ) {
      const previousOpenerIds = await getPreviousOpeningBatterIds(client, {
        tournamentId: match.tournament_id,
        battingTeamId,
        matchNumber: match.match_number,
      });

      const bothOpenersPreviouslyUsed =
        previousOpenerIds.has(String(strikerId)) &&
        previousOpenerIds.has(String(nonStrikerId));

      if (bothOpenersPreviouslyUsed) {
        throw new Error(
          "At least one opening batter must be making their first League Stage opening appearance for this team. Choose at least one eligible new opener."
        );
      }
    }

    // Verify that the opening batters and bowler are in the match squads.
    const playersResult = await client.query(
      `
        SELECT team_id, player_id
        FROM match_players
        WHERE match_id = $1
          AND player_id = ANY($2::uuid[])
      `,
      [matchId, [strikerId, nonStrikerId, bowlerId]]
    );

    const playerTeams = new Map(
      playersResult.rows.map((row) => [
        String(row.player_id),
        String(row.team_id),
      ])
    );

    if (
      playerTeams.get(String(strikerId)) !== String(battingTeamId) ||
      playerTeams.get(String(nonStrikerId)) !== String(battingTeamId)
    ) {
      throw new Error(
        "Both opening batters must belong to the batting team."
      );
    }

    if (
      playerTeams.get(String(bowlerId)) !== String(bowlingTeamId)
    ) {
      throw new Error(
        "The opening bowler must belong to the bowling team."
      );
    }

   let oversLimit;

if (inningsType === "super_over") {
  // Super Over always has one over.
  oversLimit = 1;
} else if (Number(inningsNumber) === 1) {
  // Scorer selects 2, 3, or 4 overs for the match.
  const selectedOvers = Number(oversPerInnings ?? 4);

  if (![2, 3, 4].includes(selectedOvers)) {
    throw new Error("Overs per innings must be 2, 3, or 4.");
  }

  // Save the selection only if no innings record exists.
  const savedOversResult = await client.query(
    `
      UPDATE matches AS m
      SET
        overs_per_innings = $2,
        updated_at = NOW()
      WHERE m.id = $1
        AND NOT EXISTS (
          SELECT 1
          FROM innings AS i
          WHERE i.match_id = m.id
        )
      RETURNING m.overs_per_innings
    `,
    [matchId, selectedOvers]
  );

  if (savedOversResult.rowCount === 0) {
    throw new Error(
      "The overs selection is locked because an innings has already been created."
    );
  }

  oversLimit = Number(savedOversResult.rows[0].overs_per_innings);
} else {
  // Second regular innings uses the saved match-level limit.
  oversLimit = Number(match.overs_per_innings);
}

if (!Number.isInteger(oversLimit) || oversLimit < 1) {
  throw new Error("The innings overs limit is invalid.");
}

    // Create the innings.
    const inningsResult = await client.query(
      `
        INSERT INTO innings (
          match_id,
          innings_type,
          innings_number,
          super_over_number,
          batting_team_id,
          bowling_team_id
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `,
      [
        matchId,
        inningsType,
        inningsNumber,
        superOverNumber,
        battingTeamId,
        bowlingTeamId,
      ]
    );

    const innings = inningsResult.rows[0];

    // Set the initial batting and bowling state.
    await client.query(
      `
        INSERT INTO innings_state (
          innings_id,
          striker_id,
          non_striker_id,
          current_bowler_id,
          next_batting_position,
          last_event_number
        )
        VALUES ($1, $2, $3, $4, 3, 1)
      `,
      [innings.id, strikerId, nonStrikerId, bowlerId]
    );

    // Register the two opening batters.
    await client.query(
      `
        INSERT INTO match_player_stats (
          innings_id,
          player_id,
          did_bat,
          batting_position
        )
        VALUES
          ($1, $2, TRUE, 1),
          ($1, $3, TRUE, 2)
      `,
      [innings.id, strikerId, nonStrikerId]
    );

    const beforeState = {};

    const afterState = {
      inningsId: innings.id,
      strikerId,
      nonStrikerId,
      currentBowlerId: bowlerId,
      nextBattingPosition: 3,
      lastEventNumber: 1,
      battingTeamId,
      bowlingTeamId,
    };

    const payload = {
      inningsType,
      inningsNumber,
      superOverNumber,
      battingTeamId,
      bowlingTeamId,
      strikerId,
      nonStrikerId,
      bowlerId,
      oversLimit,
    };

    // Record the innings-start event.
    await client.query(
      `
        INSERT INTO innings_events (
          innings_id,
          event_number,
          event_type,
          payload,
          before_state,
          after_state,
          actor_member_id
        )
        VALUES ($1, 1, 'start_innings', $2, $3, $4, $5)
      `,
      [
        innings.id,
        payload,
        beforeState,
        afterState,
        actorMemberId,
      ]
    );

    // Mark the match as in progress.
    if (inningsType === "regular" && inningsNumber === 1) {
      await client.query(
        `
          UPDATE matches
          SET
            status = 'in_progress',
            batting_first_team_id = $2,
            updated_at = NOW()
          WHERE id = $1
        `,
        [matchId, battingTeamId]
      );
    } else {
      await client.query(
        `
          UPDATE matches
          SET
            status = 'in_progress',
            updated_at = NOW()
          WHERE id = $1
        `,
        [matchId]
      );
    }

    // Keep an audit record of who started the innings.
    await client.query(
      `
        INSERT INTO score_audit_logs (
          match_id,
          actor_member_id,
          actor_label,
          action,
          entity_type,
          entity_id,
          new_data
        )
        VALUES ($1, $2, $3, 'start_innings', 'innings', $4, $5)
      `,
      [
        matchId,
        actorMemberId,
        actorLabel,
        innings.id,
        {
          ...payload,
          inningsId: innings.id,
        },
      ]
    );

    return {
      innings,
      state: afterState,
      oversLimit,
    };
  });
};

const getInningsState = async (inningsId) => {
  validateId(inningsId, "Innings ID");

  const result = await pool.query(
    `
      SELECT
        i.id AS innings_id,
        i.match_id,
        i.innings_type,
        i.innings_number,
        i.super_over_number,
        i.batting_team_id,
        i.bowling_team_id,
        i.total_runs,
        i.wickets,
        i.legal_balls,
        i.byes,
        i.leg_byes,
        i.wides,
        i.no_balls,
        i.penalty_runs,
        i.is_completed,

        s.striker_id,
        s.non_striker_id,
        s.current_bowler_id,
        s.next_batting_position,
        s.last_event_number,

        (
  SELECT ie.event_type
  FROM innings_events ie
  WHERE ie.innings_id = i.id
  ORDER BY ie.event_number DESC
  LIMIT 1
) AS latest_event_type,

(
  SELECT ie.undoes_event_id
  FROM innings_events ie
  WHERE ie.innings_id = i.id
  ORDER BY ie.event_number DESC
  LIMIT 1
) AS latest_event_target_id,

(
  SELECT
    CASE
      WHEN latest.event_type IN (
        'delivery',
        'change_bowler',
        'change_batter',
        'swap_ends',
        'complete_innings',
        'activate_power_play',
        'redo'
      )
      THEN TRUE
      ELSE FALSE
    END
  FROM innings_events latest
  WHERE latest.innings_id = i.id
  ORDER BY latest.event_number DESC
  LIMIT 1
) AS can_undo,

(
  SELECT
    CASE
      WHEN latest.event_type = 'undo'
       AND original.undone_at IS NOT NULL
      THEN TRUE
      ELSE FALSE
    END
  FROM innings_events latest
  LEFT JOIN innings_events original
    ON original.id = latest.undoes_event_id
  WHERE latest.innings_id = i.id
  ORDER BY latest.event_number DESC
  LIMIT 1
) AS can_redo,

m.overs_per_innings,
                (
          SELECT (ie.payload->>'overNumber')::integer
          FROM innings_events ie
          WHERE ie.innings_id = i.id
            AND ie.event_type = 'activate_power_play'
            AND ie.undone_at IS NULL
          ORDER BY ie.event_number DESC
          LIMIT 1
        ) AS power_play_over_number

      FROM innings i
      JOIN innings_state s ON s.innings_id = i.id
      JOIN matches m ON m.id = i.match_id
      WHERE i.id = $1
    `,
    [inningsId]
  );

  if (result.rowCount === 0) {
    throw new Error("Innings or its scoring state was not found.");
  }

  const row = result.rows[0];

    return {
    ...row,

    canUndo:
      row.latest_event_type === 'redo' ||
      (
        row.latest_event_type !== 'undo' &&
        [
          'delivery',
          'change_bowler',
          'change_batter',
          'swap_ends',
          'complete_innings',
          'activate_power_play',
        ].includes(row.latest_event_type)
      ),

    canRedo: row.latest_event_type === 'undo',

    overs_limit:
      row.innings_type === "super_over"
        ? 1
        : row.overs_per_innings,

    overs: Math.floor(row.legal_balls / 6),
    balls: row.legal_balls % 6,
  };
};

const getInningsDeliveries = async (inningsId, limit = 24) => {
  validateId(inningsId, "Innings ID");

  const safeLimit = Math.min(
    Math.max(Number(limit) || 24, 1),
    60
  );

  const result = await pool.query(
    `
      SELECT
        d.id,
        d.delivery_number,
        d.over_number,
        d.ball_in_over,
        d.batter_runs,
        d.byes,
        d.leg_byes,
        d.wides,
        d.no_balls,
        d.penalty_runs,
        d.total_runs,
        d.is_legal_delivery,
        d.dismissal_type,
        d.dismissed_player_id,
        d.fielder_id,

        striker.full_name AS striker_name,
        non_striker.full_name AS non_striker_name,
        bowler.full_name AS bowler_name,
        dismissed.full_name AS dismissed_player_name,
        fielder.full_name AS fielder_name,

        e.payload->>'adjustedTeamRuns' AS adjusted_team_runs,
        e.payload->>'runsCompleted' AS runs_completed,
        e.payload->>'battersCrossed' AS batters_crossed,
        e.payload->>'isPowerPlayDelivery' AS is_power_play_delivery

      FROM deliveries d

      JOIN innings_events e
        ON e.delivery_id = d.id
        AND e.innings_id = d.innings_id
        AND e.event_type = 'delivery'
        AND e.undone_at IS NULL

      LEFT JOIN players striker
        ON striker.id = d.striker_id

      LEFT JOIN players non_striker
        ON non_striker.id = d.non_striker_id

      LEFT JOIN players bowler
        ON bowler.id = d.bowler_id

      LEFT JOIN players dismissed
        ON dismissed.id = d.dismissed_player_id

      LEFT JOIN players fielder
        ON fielder.id = d.fielder_id

      WHERE d.innings_id = $1

      ORDER BY d.delivery_number DESC

      LIMIT $2
    `,
    [inningsId, safeLimit]
  );

  return result.rows.reverse().map((delivery) => ({
    ...delivery,
    deliveryNumber: Number(delivery.delivery_number),
    overNumber: Number(delivery.over_number),
    ballInOver: Number(delivery.ball_in_over),
    batterRuns: Number(delivery.batter_runs),
    byes: Number(delivery.byes),
    legByes: Number(delivery.leg_byes),
    wides: Number(delivery.wides),
    noBalls: Number(delivery.no_balls),
    penaltyRuns: Number(delivery.penalty_runs),
    totalRuns: Number(delivery.total_runs),
    adjustedTeamRuns: Number(
      delivery.adjusted_team_runs ?? delivery.total_runs
    ),
    runsCompleted: Number(delivery.runs_completed ?? 0),
    battersCrossed: delivery.batters_crossed === "true",
    isPowerPlayDelivery:
      delivery.is_power_play_delivery === "true",
  }));
};

const getCompletedOverBowlerIds = async (
  queryable,
  {
    tournamentId,
    bowlingTeamId,
    beforeMatchNumber,
    inningsId,
    throughOver = null,
  }
) => {
  if (inningsId) {
    const result = await queryable.query(
      `
        SELECT DISTINCT completed_over.bowler_id
        FROM (
          SELECT
            d.innings_id,
            d.over_number,
            d.bowler_id
          FROM deliveries d
          JOIN innings_events e
            ON e.delivery_id = d.id
           AND e.event_type = 'delivery'
           AND e.undone_at IS NULL
          WHERE d.innings_id = $1
            AND ($2::integer IS NULL OR d.over_number <= $2)
          GROUP BY d.innings_id, d.over_number, d.bowler_id
          HAVING COUNT(*) FILTER (
            WHERE d.is_legal_delivery IS TRUE
          ) >= 6
        ) AS completed_over
      `,
      [inningsId, throughOver]
    );

    return new Set(
      result.rows.map((row) => String(row.bowler_id))
    );
  }

  const result = await queryable.query(
    `
      SELECT DISTINCT completed_over.bowler_id
      FROM (
        SELECT
          prior_innings.id AS innings_id,
          d.over_number,
          d.bowler_id
        FROM matches prior_match
        JOIN innings prior_innings
          ON prior_innings.match_id = prior_match.id
         AND prior_innings.bowling_team_id = $2
         AND prior_innings.innings_type = 'regular'
        JOIN deliveries d
          ON d.innings_id = prior_innings.id
        JOIN innings_events e
          ON e.delivery_id = d.id
         AND e.event_type = 'delivery'
         AND e.undone_at IS NULL
        WHERE prior_match.tournament_id = $1
          AND prior_match.match_type = 'league'
          AND prior_match.match_stage = 'League Stage'
          AND prior_match.match_number < $3
        GROUP BY prior_innings.id, d.over_number, d.bowler_id
        HAVING COUNT(*) FILTER (
          WHERE d.is_legal_delivery IS TRUE
        ) >= 6
      ) AS completed_over
    `,
    [tournamentId, bowlingTeamId, beforeMatchNumber]
  );

  return new Set(
    result.rows.map((row) => String(row.bowler_id))
  );
};

const enforceFourthOverBowlerRule = async (
  client,
  {
    tournamentId,
    matchNumber,
    matchType,
    matchStage,
    inningsType,
    oversPerInnings,
    bowlingTeamId,
    inningsId,
    overNumber,
    bowlerId,
  }
) => {
  const requirementApplies =
    matchType === "league" &&
    matchStage === "League Stage" &&
    inningsType === "regular" &&
    Number(oversPerInnings) === 4 &&
    overNumber === 4;

  if (!requirementApplies) {
    return;
  }

  // A bowler is considered to have participated only after completing
  // six legal balls in an over in an earlier League Stage match.
  const previouslyUsedBowlers = await getCompletedOverBowlerIds(
    client,
    {
      tournamentId,
      bowlingTeamId,
      beforeMatchNumber: matchNumber,
    }
  );

  // A first-time bowler only satisfies this match's requirement after
  // completing a full over in overs 1-3. Partial overs do not qualify.
  const currentEarlyBowlerIds = await getCompletedOverBowlerIds(
    client,
    {
      inningsId,
      throughOver: 3,
    }
  );

  const newBowlerAlreadyUsed = [...currentEarlyBowlerIds].some(
    (id) => !previouslyUsedBowlers.has(id)
  );

  if (
    !newBowlerAlreadyUsed &&
    previouslyUsedBowlers.has(String(bowlerId))
  ) {
    throw new Error(
      "A bowler who has never completed an over in an earlier League Stage match must bowl the fourth over. Choose an eligible new bowler."
    );
  }
};

const getBowlerEligibility = async (inningsId) => {
  validateId(inningsId, "Innings ID");

  const inningsResult = await pool.query(
    `
      SELECT
        i.id AS innings_id,
        i.match_id,
        i.bowling_team_id,
        i.innings_type,
        i.legal_balls,
        m.tournament_id,
        m.match_number,
        m.match_type,
        m.match_stage,
        m.overs_per_innings
      FROM innings i
      JOIN matches m ON m.id = i.match_id
      WHERE i.id = $1
    `,
    [inningsId]
  );

  if (inningsResult.rowCount === 0) {
    throw new Error("Innings was not found.");
  }

  const innings = inningsResult.rows[0];

  const requirementApplies =
    innings.match_type === "league" &&
    innings.match_stage === "League Stage" &&
    innings.innings_type === "regular" &&
    Number(innings.overs_per_innings) === 4;

  const previousBowlerIds = await getCompletedOverBowlerIds(
    pool,
    {
      tournamentId: innings.tournament_id,
      bowlingTeamId: innings.bowling_team_id,
      beforeMatchNumber: innings.match_number,
    }
  );

  const currentEarlyBowlerIds = await getCompletedOverBowlerIds(
    pool,
    {
      inningsId,
      throughOver: 3,
    }
  );

  const requirementSatisfied =
    !requirementApplies ||
    [...currentEarlyBowlerIds].some(
      (bowlerId) => !previousBowlerIds.has(bowlerId)
    );

  const squadResult = await pool.query(
    `
      SELECT
        p.id AS player_id,
        p.full_name,
        p.display_name,
        p.role
      FROM match_players mp
      JOIN players p ON p.id = mp.player_id
      WHERE mp.match_id = $1
        AND mp.team_id = $2
      ORDER BY p.full_name
    `,
    [innings.match_id, innings.bowling_team_id]
  );

  const eligibleNewBowlers = squadResult.rows
    .filter(
      (player) => !previousBowlerIds.has(String(player.player_id))
    )
    .map((player) => ({
      playerId: player.player_id,
      fullName: player.full_name,
      displayName: player.display_name,
      role: player.role,
    }));

  return {
    inningsId: innings.innings_id,
    requirementApplies,
    requirementSatisfied,
    currentOver: Math.floor(Number(innings.legal_balls) / 6) + 1,
    eligibleNewBowlers,
  };
};

const getLiveMatches = async () => {
  const result = await pool.query(`
    SELECT
      m.id AS match_id,
      m.match_number,
      m.match_stage,
      m.match_type,
      m.scheduled_at,
      m.venue,
      m.status,

      t.id AS tournament_id,
      t.name AS tournament_name,
      t.season_name,
      t.match_format,
      t.overs_per_innings,

      home_team.id AS home_team_id,
      home_team.name AS home_team_name,
      home_team.short_name AS home_team_short_name,
      home_team.logo_url AS home_team_logo,

      away_team.id AS away_team_id,
      away_team.name AS away_team_name,
      away_team.short_name AS away_team_short_name,
      away_team.logo_url AS away_team_logo,

      score.innings

    FROM matches m
    JOIN tournaments t
      ON t.id = m.tournament_id

    LEFT JOIN match_teams home_entry
      ON home_entry.match_id = m.id
      AND home_entry.team_role = 'home'
    LEFT JOIN teams home_team
      ON home_team.id = home_entry.team_id

    LEFT JOIN match_teams away_entry
      ON away_entry.match_id = m.id
      AND away_entry.team_role = 'away'
    LEFT JOIN teams away_team
      ON away_team.id = away_entry.team_id

    LEFT JOIN LATERAL (
      SELECT
        COALESCE(
          json_agg(
            json_build_object(
              'inningsId', i.id,
              'inningsNumber', i.innings_number,
              'battingTeamId', i.batting_team_id,
              'battingTeamName', batting_team.name,
              'bowlingTeamId', i.bowling_team_id,
              'bowlingTeamName', bowling_team.name,
              'runs', i.total_runs,
              'wickets', i.wickets,
              'legalBalls', i.legal_balls,
              'overs', i.legal_balls / 6,
              'balls', i.legal_balls % 6,
              'oversLimit', m.overs_per_innings,
              'byes', i.byes,
              'legByes', i.leg_byes,
              'wides', i.wides,
              'noBalls', i.no_balls,
              'penaltyRuns', i.penalty_runs,
              'isCompleted', i.is_completed,
              'powerPlayOverNumber', (
                SELECT (ie.payload->>'overNumber')::integer
                FROM innings_events ie
                WHERE ie.innings_id = i.id
                  AND ie.event_type = 'activate_power_play'
                  AND ie.undone_at IS NULL
                ORDER BY ie.event_number DESC
                LIMIT 1
              )
          )
            ORDER BY i.innings_number
          ),
          '[]'::json
        ) AS innings
      FROM innings i
      LEFT JOIN teams batting_team
        ON batting_team.id = i.batting_team_id
      LEFT JOIN teams bowling_team
        ON bowling_team.id = i.bowling_team_id
      WHERE i.match_id = m.id
        AND i.innings_type = 'regular'
    ) score ON TRUE

    WHERE m.status = 'in_progress'

    ORDER BY
      m.scheduled_at ASC NULLS LAST,
      m.match_number ASC
  `);

  return result.rows;
};

const getMatchScorecard = async (matchId) => {
  validateId(matchId, "Match ID");

  const matchResult = await pool.query(
    `
      SELECT
        m.id AS match_id,
        m.match_number,
        m.match_stage,
        m.match_type,
        m.scheduled_at,
        m.venue,
        m.status,
        m.toss_winner_team_id,
        m.toss_decision,
        m.batting_first_team_id,
        m.winner_team_id,
        m.result_type,
        m.result_method,
        m.result_description,
        m.result_explanation,
        m.completed_at,

        t.id AS tournament_id,
        t.name AS tournament_name,
        t.season_name,
        t.match_format,
m.overs_per_innings AS match_overs_per_innings,
        (
          SELECT json_build_object(
            'id', tm.id,
            'name', tm.name,
            'shortName', tm.short_name,
            'logoUrl', tm.logo_url
          )
          FROM match_teams mt
          JOIN teams tm ON tm.id = mt.team_id
          WHERE mt.match_id = m.id
            AND mt.team_role = 'home'
        ) AS home_team,

        (
          SELECT json_build_object(
            'id', tm.id,
            'name', tm.name,
            'shortName', tm.short_name,
            'logoUrl', tm.logo_url
          )
          FROM match_teams mt
          JOIN teams tm ON tm.id = mt.team_id
          WHERE mt.match_id = m.id
            AND mt.team_role = 'away'
        ) AS away_team

      FROM matches m
      JOIN tournaments t ON t.id = m.tournament_id
      WHERE m.id = $1
    `,
    [matchId]
  );

  if (matchResult.rowCount === 0) {
    throw new Error("Match was not found.");
  }

  const match = matchResult.rows[0];

    const awardResult = await pool.query(
    `
      SELECT
        ma.id,
        ma.award_type,
        ma.player_id,
        ma.selection_notes,
        ma.selected_at,
        p.full_name,
        p.display_name,
        p.role,
        p.jersey_number
      FROM match_awards ma
      JOIN players p ON p.id = ma.player_id
      WHERE ma.match_id = $1
        AND ma.award_type = 'player_of_match'
    `,
    [matchId]
  );

  const playerOfMatch = awardResult.rows[0] || null;

  const squadResult = await pool.query(
    `
      SELECT
        mp.team_id,
        p.id AS player_id,
        p.full_name,
        p.display_name,
        p.role,
        p.jersey_number,
        mp.is_captain,
        mp.is_wicketkeeper
      FROM match_players mp
      JOIN players p ON p.id = mp.player_id
      WHERE mp.match_id = $1
      ORDER BY mp.team_id, p.full_name
    `,
    [matchId]
  );

  const inningsResult = await pool.query(
    `
      SELECT
        i.*,
                (
          SELECT (ie.payload->>'overNumber')::integer
          FROM innings_events ie
          WHERE ie.innings_id = i.id
            AND ie.event_type = 'activate_power_play'
            AND ie.undone_at IS NULL
          ORDER BY ie.event_number DESC
          LIMIT 1
        ) AS power_play_over_number,
        batting_team.name AS batting_team_name,
        bowling_team.name AS bowling_team_name
      FROM innings i
      JOIN teams batting_team ON batting_team.id = i.batting_team_id
      JOIN teams bowling_team ON bowling_team.id = i.bowling_team_id
      WHERE i.match_id = $1
        AND i.innings_type = 'regular'
      ORDER BY i.innings_number
    `,
    [matchId]
  );

  const innings = [];

  for (const row of inningsResult.rows) {
    const battingResult = await pool.query(
      `
        SELECT
          p.id AS player_id,
          p.full_name,
          p.display_name,
          p.role,
          p.jersey_number,
          s.batting_position,
          s.runs_scored,
          s.balls_faced,
          s.fours,
          s.sixes,
          s.dismissal_type,
          s.dismissed_by_bowler_id,
          bowler.full_name AS dismissed_by_name,
          s.fielder_id,
          fielder.full_name AS fielder_name
        FROM match_player_stats s
        JOIN players p ON p.id = s.player_id
        LEFT JOIN players bowler
          ON bowler.id = s.dismissed_by_bowler_id
        LEFT JOIN players fielder
          ON fielder.id = s.fielder_id
        WHERE s.innings_id = $1
          AND s.did_bat = TRUE
        ORDER BY s.batting_position NULLS LAST, p.full_name
      `,
      [row.id]
    );

    const bowlingResult = await pool.query(
      `
        SELECT
          p.id AS player_id,
          p.full_name,
          p.display_name,
          p.role,
          p.jersey_number,
          s.bowling_order,
          s.bowling_legal_balls,
          s.maidens,
          s.runs_conceded,
          s.wickets_taken
        FROM match_player_stats s
        JOIN players p ON p.id = s.player_id
        WHERE s.innings_id = $1
          AND s.did_bowl = TRUE
        ORDER BY s.bowling_order NULLS LAST, p.full_name
      `,
      [row.id]
    );

    const fallOfWicketsResult = await pool.query(
  `
    WITH active_deliveries AS (
      SELECT
        d.*,
        SUM(
          COALESCE(
            (e.payload->>'adjustedTeamRuns')::integer,
            d.total_runs
          )
        ) OVER (
          ORDER BY d.delivery_number
          ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
        ) AS team_score
      FROM deliveries d
      JOIN innings_events e
        ON e.delivery_id = d.id
        AND e.event_type = 'delivery'
        AND e.undone_at IS NULL
      WHERE d.innings_id = $1
    ),
    wicket_events AS (
      SELECT
        ROW_NUMBER() OVER (
          ORDER BY delivery_number
        ) AS wicket_number,
        team_score,
        dismissed_player_id,
        dismissal_type,
        bowler_id,
        fielder_id,
        over_number,
        ball_in_over,
        delivery_number
      FROM active_deliveries
      WHERE dismissal_type IS NOT NULL
        AND dismissed_player_id IS NOT NULL
    )
    SELECT
      w.wicket_number,
      w.team_score,
      w.dismissal_type,
      w.over_number,
      w.ball_in_over,
      p.id AS player_id,
      p.full_name,
      p.display_name,
      bowler.full_name AS bowler_name,
      fielder.full_name AS fielder_name
    FROM wicket_events w
    JOIN players p
      ON p.id = w.dismissed_player_id
    LEFT JOIN players bowler
      ON bowler.id = w.bowler_id
    LEFT JOIN players fielder
      ON fielder.id = w.fielder_id
    ORDER BY w.wicket_number
  `,
  [row.id]
);

    const legalBalls = Number(row.legal_balls);
    const totalRuns = Number(row.total_runs);

    innings.push({
      inningsId: row.id,
      inningsNumber: row.innings_number,
      battingTeamId: row.batting_team_id,
      battingTeamName: row.batting_team_name,
      bowlingTeamId: row.bowling_team_id,
      bowlingTeamName: row.bowling_team_name,

      score: {
        runs: totalRuns,
        wickets: Number(row.wickets),
        legalBalls,
        overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
        oversLimit: match.match_overs_per_innings,
        runRate: legalBalls > 0
          ? Number((totalRuns / (legalBalls / 6)).toFixed(2))
          : 0,
      },

      extras: {
        byes: Number(row.byes),
        legByes: Number(row.leg_byes),
        wides: Number(row.wides),
        noBalls: Number(row.no_balls),
        penaltyRuns: Number(row.penalty_runs),
        total:
          Number(row.byes) +
          Number(row.leg_byes) +
          Number(row.wides) +
          Number(row.no_balls) +
          Number(row.penalty_runs),
      },

      isCompleted: row.is_completed,
      batting: battingResult.rows.map((player) => ({
        ...player,
        runs_scored: Number(player.runs_scored),
        balls_faced: Number(player.balls_faced),
        fours: Number(player.fours),
        sixes: Number(player.sixes),
        strikeRate: Number(player.balls_faced) > 0
          ? Number(
              (
                (Number(player.runs_scored) /
                  Number(player.balls_faced)) *
                100
              ).toFixed(2)
            )
          : 0,
      })),

      bowling: bowlingResult.rows.map((player) => {
        const balls = Number(player.bowling_legal_balls);

        return {
          ...player,
          bowling_legal_balls: balls,
          overs: `${Math.floor(balls / 6)}.${balls % 6}`,
          maidens: Number(player.maidens),
          runs_conceded: Number(player.runs_conceded),
          wickets_taken: Number(player.wickets_taken),
          economy: balls > 0
            ? Number(
                (
                  Number(player.runs_conceded) /
                  (balls / 6)
                ).toFixed(2)
              )
            : 0,
        };
      }),

      fallOfWickets: fallOfWicketsResult.rows,
    });
  }

    return {
    match,
    squads: squadResult.rows,
    innings,
    playerOfMatch,
  };
};

const getPlayerOfMatchRecommendations = async (matchId) => {
  validateId(matchId, "Match ID");

  const matchResult = await pool.query(
    `
      SELECT id, status
      FROM matches
      WHERE id = $1
    `,
    [matchId]
  );

  if (matchResult.rowCount === 0) {
    throw new Error("Match was not found.");
  }

  const candidatesResult = await pool.query(
    `
      SELECT
        mp.player_id,
        mp.team_id,
        p.full_name,
        p.display_name,
        p.role,
        p.jersey_number,

        COALESCE(
          SUM(s.runs_scored) FILTER (WHERE s.did_bat = TRUE),
          0
        ) AS runs_scored,

        COALESCE(
          SUM(s.balls_faced) FILTER (WHERE s.did_bat = TRUE),
          0
        ) AS balls_faced,

        COALESCE(
          SUM(s.fours) FILTER (WHERE s.did_bat = TRUE),
          0
        ) AS fours,

        COALESCE(
          SUM(s.sixes) FILTER (WHERE s.did_bat = TRUE),
          0
        ) AS sixes,

        COALESCE(
          SUM(s.bowling_legal_balls) FILTER (WHERE s.did_bowl = TRUE),
          0
        ) AS bowling_legal_balls,

        COALESCE(
          SUM(s.maidens) FILTER (WHERE s.did_bowl = TRUE),
          0
        ) AS maidens,

        COALESCE(
          SUM(s.runs_conceded) FILTER (WHERE s.did_bowl = TRUE),
          0
        ) AS runs_conceded,

        COALESCE(
          SUM(s.wickets_taken) FILTER (WHERE s.did_bowl = TRUE),
          0
        ) AS wickets_taken

      FROM match_players mp
      JOIN players p
        ON p.id = mp.player_id

      LEFT JOIN innings i
        ON i.match_id = mp.match_id
        AND i.innings_type = 'regular'

      LEFT JOIN match_player_stats s
        ON s.innings_id = i.id
        AND s.player_id = mp.player_id

      WHERE mp.match_id = $1

      GROUP BY
        mp.player_id,
        mp.team_id,
        p.full_name,
        p.display_name,
        p.role,
        p.jersey_number

      ORDER BY p.full_name
    `,
    [matchId]
  );

  const recommendations = candidatesResult.rows.map((player) => {
    const runs = Number(player.runs_scored);
    const ballsFaced = Number(player.balls_faced);
    const fours = Number(player.fours);
    const sixes = Number(player.sixes);
    const bowlingBalls = Number(player.bowling_legal_balls);
    const maidens = Number(player.maidens);
    const runsConceded = Number(player.runs_conceded);
    const wickets = Number(player.wickets_taken);

    const strikeRate = ballsFaced > 0
      ? Number(((runs / ballsFaced) * 100).toFixed(2))
      : 0;

    const economy = bowlingBalls > 0
      ? Number((runsConceded / (bowlingBalls / 6)).toFixed(2))
      : 0;

    const economyBonus = bowlingBalls >= 6
      ? Math.max(0, 8 - economy) * 2
      : 0;

    const strikeRateBonus = ballsFaced >= 5
      ? Math.max(0, strikeRate - 100) * 0.1
      : 0;

    const allRoundBonus = runs >= 20 && wickets >= 1
      ? 10
      : 0;

    const recommendationScore =
      runs +
      fours * 2 +
      sixes * 3 +
      wickets * 20 +
      maidens * 8 +
      economyBonus +
      strikeRateBonus +
      allRoundBonus;

    const reasons = [];

    if (runs > 0) {
      reasons.push(`Scored ${runs} runs.`);
    }

    if (ballsFaced > 0 && strikeRate >= 120) {
      reasons.push(
        `Strong batting strike rate of ${strikeRate}.`
      );
    }

    if (fours > 0 || sixes > 0) {
      reasons.push(
        `Hit ${fours} fours and ${sixes} sixes.`
      );
    }

    if (wickets > 0) {
      reasons.push(`Took ${wickets} wicket(s).`);
    }

    if (bowlingBalls > 0) {
      reasons.push(
        `Bowled ${Math.floor(bowlingBalls / 6)}.${bowlingBalls % 6} overs at an economy of ${economy}.`
      );
    }

    if (maidens > 0) {
      reasons.push(`Bowled ${maidens} maiden over(s).`);
    }

    if (runs >= 20 && wickets >= 1) {
      reasons.push("Made a valuable all-round contribution.");
    }

    if (reasons.length === 0) {
      reasons.push(
        "Registered for the match; limited statistical contribution so far."
      );
    }

    return {
      playerId: player.player_id,
      teamId: player.team_id,
      fullName: player.full_name,
      displayName: player.display_name,
      role: player.role,
      jerseyNumber: player.jersey_number,

      batting: {
        runs,
        ballsFaced,
        fours,
        sixes,
        strikeRate,
      },

      bowling: {
        legalBalls: bowlingBalls,
        overs: `${Math.floor(bowlingBalls / 6)}.${bowlingBalls % 6}`,
        maidens,
        runsConceded,
        wickets,
        economy,
      },

      recommendationScore: Number(
        recommendationScore.toFixed(2)
      ),

      reasons,
    };
  });

  recommendations.sort((a, b) =>
    b.recommendationScore - a.recommendationScore ||
    b.batting.runs - a.batting.runs ||
    b.bowling.wickets - a.bowling.wickets ||
    a.fullName.localeCompare(b.fullName)
  );

  return {
    matchId,
    matchStatus: matchResult.rows[0].status,
    recommendations: recommendations.slice(0, 3),
  };
};

const selectPlayerOfMatch = async ({
  matchId,
  playerId,
  selectionNotes = null,
  actorMemberId,
  actorLabel = "Approved member",
}) => {
  validateId(matchId, "Match ID");
  validateId(playerId, "Player ID");
  validateId(actorMemberId, "Actor member ID");

  if (selectionNotes !== null && typeof selectionNotes !== "string") {
    throw new Error("Selection notes must be text.");
  }

  const notes = selectionNotes?.trim() || null;

  if (notes && notes.length > 1000) {
    throw new Error("Selection notes cannot exceed 1000 characters.");
  }

  return withTransaction(async (client) => {
   const matchResult = await client.query(
  `
    SELECT
      id,
      tournament_id,
      match_type,
      match_number,
      status,
      winner_team_id
    FROM matches
    WHERE id = $1
    FOR UPDATE
  `,
  [matchId]
);

    if (matchResult.rowCount === 0) {
      throw new Error("Match was not found.");
    }

    const match = matchResult.rows[0];
    const matchStatusBefore = match.status;

    if (!["in_progress", "completed"].includes(matchStatusBefore)) {
      throw new Error(
        "Player of the Match can only be selected after both innings are completed."
      );
    }

    // First declaration: ensure both regular innings have finished
    // and that the match result has already been calculated.
    if (matchStatusBefore === "in_progress") {
      const inningsCheck = await client.query(
        `
          SELECT
            COUNT(*)::int AS total_innings,
            COUNT(*) FILTER (WHERE is_completed = TRUE)::int
              AS completed_innings
          FROM innings
          WHERE match_id = $1
            AND innings_type = 'regular'
        `,
        [matchId]
      );

      const totalInnings = Number(inningsCheck.rows[0].total_innings);
      const completedInnings = Number(inningsCheck.rows[0].completed_innings);

      if (
        totalInnings !== 2 ||
        completedInnings !== 2 ||
        !match.winner_team_id
      ) {
        throw new Error(
          "Both innings must be completed and the match result calculated before selecting Player of the Match."
        );
      }
    }

    const eligiblePlayerResult = await client.query(
      `
        SELECT
          mp.player_id,
          mp.team_id,
          p.full_name,
          p.display_name,
          p.role,
          p.jersey_number
        FROM match_players mp
        JOIN players p ON p.id = mp.player_id
        WHERE mp.match_id = $1
          AND mp.player_id = $2
      `,
      [matchId, playerId]
    );

    if (eligiblePlayerResult.rowCount === 0) {
      throw new Error(
        "The selected player is not registered for this match."
      );
    }

    const previousAwardResult = await client.query(
      `
        SELECT
          id,
          player_id,
          selection_notes,
          selected_at
        FROM match_awards
        WHERE match_id = $1
          AND award_type = 'player_of_match'
        FOR UPDATE
      `,
      [matchId]
    );

    const previousAward = previousAwardResult.rows[0] || null;

    const savedAwardResult = await client.query(
      `
        INSERT INTO match_awards (
          match_id,
          award_type,
          player_id,
          selection_notes,
          selected_at
        )
        VALUES ($1, 'player_of_match', $2, $3, NOW())
        ON CONFLICT (match_id, award_type)
        DO UPDATE SET
          player_id = EXCLUDED.player_id,
          selection_notes = EXCLUDED.selection_notes,
          selected_at = NOW()
        RETURNING
          id,
          match_id,
          award_type,
          player_id,
          selection_notes,
          selected_at
      `,
      [matchId, playerId, notes]
    );

    const savedAward = savedAwardResult.rows[0];
    const selectedPlayer = eligiblePlayerResult.rows[0];

    // Award save and match completion are in the same transaction.
    // If any statement fails, neither change is committed.
    let finalMatchStatus = matchStatusBefore;

    if (matchStatusBefore === "in_progress") {
      const completedMatchResult = await client.query(
        `
          UPDATE matches
          SET
            status = 'completed',
            completed_at = NOW(),
            result_declared_at = COALESCE(result_declared_at, NOW()),
            updated_at = NOW()
          WHERE id = $1
          RETURNING status
        `,
        [matchId]
      );

      finalMatchStatus = completedMatchResult.rows[0].status;

      // Automatically populate knockout fixtures after a match is completed.
// This runs inside the same transaction as the POTM award and match update.
if (
  finalMatchStatus === "completed" &&
  match.match_type === "league"
) {
  await syncTournamentKnockoutFixtures(
    match.tournament_id,
    client
  );
}

if (
  finalMatchStatus === "completed" &&
  match.match_type === "semi_final"
) {
  await syncTournamentKnockoutFixtures(
    match.tournament_id,
    client
  );
}

      await client.query(
        `
          INSERT INTO score_audit_logs (
            match_id,
            actor_member_id,
            actor_label,
            action,
            entity_type,
            entity_id,
            old_data,
            new_data,
            reason
          )
          VALUES (
            $1, $2, $3, 'complete_match',
            'match', $4, $5::jsonb, $6::jsonb, $7
          )
        `,
        [
          matchId,
          actorMemberId,
          actorLabel,
          matchId,
          JSON.stringify({ status: matchStatusBefore }),
          JSON.stringify({
            status: finalMatchStatus,
            playerOfMatchId: playerId,
          }),
          "Player of the Match declared.",
        ]
      );
    }

    await client.query(
      `
        INSERT INTO score_audit_logs (
          match_id,
          actor_member_id,
          actor_label,
          action,
          entity_type,
          entity_id,
          old_data,
          new_data,
          reason
        )
        VALUES (
          $1, $2, $3, 'select_award',
          'match_award', $4, $5::jsonb, $6::jsonb, $7
        )
      `,
      [
        matchId,
        actorMemberId,
        actorLabel,
        savedAward.id,
        JSON.stringify(previousAward),
        JSON.stringify({
          ...savedAward,
          player: selectedPlayer,
          matchStatus: finalMatchStatus,
        }),
        notes,
      ]
    );

    return {
      ...savedAward,
      player: selectedPlayer,
      matchStatus: finalMatchStatus,
    };
  });
};

const BOWLER_CREDITED_DISMISSALS = new Set([
  "bowled",
  "caught",
  "lbw",
  "stumped",
  "hit_wicket",
]);

const recordDelivery = async ({
  inningsId,
  strikerId,
  nonStrikerId,
  bowlerId,
  batterRuns = 0,
  byes = 0,
  legByes = 0,
  wides = 0,
  noBalls = 0,
  penaltyRuns = 0,
  runsCompleted = 0,
  battersCrossed = false,
  dismissalType = null,
  dismissedPlayerId = null,
  fielderId = null,
  incomingBatterId = null,
  actorMemberId = null,
  actorLabel = "Approved member",
}) => {
  validateId(inningsId, "Innings ID");

  if (actorMemberId) {
    validateId(actorMemberId, "Actor member ID");
  }

  const delivery = validateDeliveryInput({
    strikerId,
    nonStrikerId,
    bowlerId,
    batterRuns,
    byes,
    legByes,
    wides,
    noBalls,
    penaltyRuns,
    runsCompleted,
    battersCrossed,
    dismissalType,
    dismissedPlayerId,
    fielderId,
    incomingBatterId,
  });

  if (
    wides > 0 &&
    dismissalType !== null &&
    !["run_out", "stumped", "hit_wicket", "obstructing_field"].includes(
      dismissalType
    )
  ) {
    throw new Error(
      "This dismissal type cannot be recorded on a wide delivery."
    );
  }

  if (
    noBalls > 0 &&
    dismissalType !== null &&
    !["run_out", "obstructing_field", "hit_ball_twice"].includes(
      dismissalType
    )
  ) {
    throw new Error(
      "This dismissal type cannot be recorded on a no-ball."
    );
  }

  return withTransaction(async (client) => {
    // Lock the innings and validate all active players in one query.
    const stateResult = await client.query(
      `
        SELECT
          i.*,
          s.striker_id,
          s.non_striker_id,
          s.current_bowler_id,
          s.next_batting_position,
          s.last_event_number,
          m.status AS match_status,
          m.tournament_id,
          m.match_number,
          m.match_type,
          t.overs_per_innings,

          EXISTS (
            SELECT 1
            FROM match_players mp
            WHERE mp.match_id = i.match_id
              AND mp.team_id = i.batting_team_id
              AND mp.player_id = $2
          ) AS striker_in_squad,

          EXISTS (
            SELECT 1
            FROM match_players mp
            WHERE mp.match_id = i.match_id
              AND mp.team_id = i.batting_team_id
              AND mp.player_id = $3
          ) AS non_striker_in_squad,

          EXISTS (
            SELECT 1
            FROM match_players mp
            WHERE mp.match_id = i.match_id
              AND mp.team_id = i.bowling_team_id
              AND mp.player_id = $4
          ) AS bowler_in_squad,

          (
            $5::uuid IS NULL
            OR EXISTS (
              SELECT 1
              FROM match_players mp
              WHERE mp.match_id = i.match_id
                AND mp.team_id = i.bowling_team_id
                AND mp.player_id = $5
            )
          ) AS fielder_in_squad,

          (
            SELECT d.bowler_id
            FROM deliveries d
            WHERE d.innings_id = i.id
              AND d.over_number =
                FLOOR(i.legal_balls::numeric / 6)::integer
            ORDER BY d.delivery_number DESC
            LIMIT 1
          ) AS previous_over_bowler_id,

          (
            SELECT first_innings.total_runs
            FROM innings first_innings
            WHERE first_innings.match_id = i.match_id
              AND first_innings.innings_type = 'regular'
              AND first_innings.innings_number = 1
          ) AS first_innings_total_runs,

          (
            $6::uuid IS NULL
            OR EXISTS (
              SELECT 1
              FROM match_players mp
              WHERE mp.match_id = i.match_id
                AND mp.team_id = i.batting_team_id
                AND mp.player_id = $6
            )
          ) AS incoming_batter_in_squad,

          (
            $6::uuid IS NULL
            OR NOT EXISTS (
              SELECT 1
              FROM match_player_stats mps
              WHERE mps.innings_id = i.id
                AND mps.player_id = $6
                AND mps.did_bat = TRUE
            )
          ) AS incoming_batter_not_batted

        FROM innings i
        JOIN innings_state s ON s.innings_id = i.id
        JOIN matches m ON m.id = i.match_id
        JOIN tournaments t ON t.id = m.tournament_id
        WHERE i.id = $1
        FOR UPDATE OF i, s, m
      `,
      [
        inningsId,
        strikerId,
        nonStrikerId,
        bowlerId,
        fielderId,
        incomingBatterId,
      ]
    );

    if (stateResult.rowCount === 0) {
      throw new Error("Innings or scoring state not found.");
    }

    const current = stateResult.rows[0];

    if (current.is_completed) {
      throw new Error("This innings has already been completed.");
    }

    if (current.match_status !== "in_progress") {
      throw new Error("The match is not currently in progress.");
    }

    if (
      String(current.striker_id) !== String(strikerId) ||
      String(current.non_striker_id) !== String(nonStrikerId)
    ) {
      throw new Error(
        "The supplied batters do not match the current innings state."
      );
    }

    if (String(current.current_bowler_id) !== String(bowlerId)) {
      throw new Error(
        "The supplied bowler does not match the current innings state."
      );
    }

    if (
      current.striker_id === null ||
      current.non_striker_id === null ||
      current.current_bowler_id === null
    ) {
      throw new Error("The innings does not have active players selected.");
    }

    const oversLimit =
      current.innings_type === "super_over"
        ? 1
        : current.overs_per_innings;

    const legalBallsBefore = Number(current.legal_balls);
    const wicketsBefore = Number(current.wickets);
    const runsBefore = Number(current.total_runs);

    // Require a different bowler at the start of every new over.
    if (legalBallsBefore > 0 && legalBallsBefore % 6 === 0) {
      const previousOverBowlerId = current.previous_over_bowler_id;

      if (!previousOverBowlerId) {
        throw new Error(
          "Unable to verify the previous over bowler."
        );
      }

      if (
        String(current.current_bowler_id) ===
        String(previousOverBowlerId)
      ) {
        throw new Error(
          "Over completed. Select a different bowler before recording the next delivery."
        );
      }
    }

    // Validate all active players using the locking query results.
    const hasSquadValidationResults =
      current.striker_in_squad !== undefined &&
      current.non_striker_in_squad !== undefined &&
      current.bowler_in_squad !== undefined;

    if (
      hasSquadValidationResults &&
      (
        !current.striker_in_squad ||
        !current.non_striker_in_squad ||
        !current.bowler_in_squad
      )
    ) {
      throw new Error(
        "One or more active players do not belong to the correct match squad."
      );
    }

    if (current.fielder_in_squad === false) {
      throw new Error(
        "The fielder must belong to the bowling team's match squad."
      );
    }

    // Calculate the next delivery position.
    const overNumber = Math.floor(legalBallsBefore / 6) + 1;
    const ballInOver = (legalBallsBefore % 6) + 1;

    // Enforce the league fourth-over new-bowler requirement.
    await enforceFourthOverBowlerRule(client, {
      tournamentId: current.tournament_id,
      matchNumber: current.match_number,
      matchType: current.match_type,
      matchStage: current.match_stage,
      inningsType: current.innings_type,
      oversPerInnings: current.overs_per_innings,
      bowlingTeamId: current.bowling_team_id,
      inningsId,
      overNumber,
      bowlerId,
    });

    // Retrieve delivery number, Power Play and current-over runs
    // in one database round trip.
    const deliveryMetadataResult = await client.query(
      `
        SELECT
          (
            SELECT COALESCE(MAX(delivery_number), 0) + 1
            FROM deliveries
            WHERE innings_id = $1
          ) AS next_number,

          (
            SELECT (payload->>'overNumber')::integer
            FROM innings_events
            WHERE innings_id = $1
              AND event_type = 'activate_power_play'
              AND undone_at IS NULL
            ORDER BY event_number DESC
            LIMIT 1
          ) AS power_play_over_number,

          (
            SELECT COALESCE(SUM(d.bowler_runs_conceded), 0)
            FROM deliveries d
            WHERE d.innings_id = $1
              AND d.over_number = $2
              AND d.bowler_id = $3
          ) AS current_over_runs

      `,
      [inningsId, overNumber, bowlerId]
    );

    const deliveryMetadata = deliveryMetadataResult.rows[0];

    const deliveryNumber = Number(deliveryMetadata.next_number);

    const isPowerPlayDelivery =
      Number(deliveryMetadata.power_play_over_number) === overNumber;

    const currentOverRuns = Number(
      deliveryMetadata.current_over_runs
    );

    // Preserve the existing Power Play scoring formula.
    const adjustedTeamRuns =
      delivery.totalRuns * (isPowerPlayDelivery ? 2 : 1) -
      (isPowerPlayDelivery && dismissalType !== null ? 5 : 0);

    const newTotalRuns = runsBefore + adjustedTeamRuns;

    const newWickets =
      wicketsBefore + (dismissalType !== null ? 1 : 0);

    const newLegalBalls =
      legalBallsBefore + (delivery.isLegalDelivery ? 1 : 0);

    const inningsCompleted =
      newWickets >= 10 ||
      newLegalBalls >= oversLimit * 6;

    // Check whether the second innings has reached its target.
    let targetReached = false;

    if (
      current.innings_type === "regular" &&
      Number(current.innings_number) === 2
    ) {
      if (current.first_innings_total_runs !== null) {
        const target =
          Number(current.first_innings_total_runs) + 1;

        targetReached = newTotalRuns >= target;
      }
    }

    const completed =
      inningsCompleted ||
      targetReached;

    // A new batter is required after a wicket if the innings continues.
    if (dismissalType !== null && !completed) {
      if (incomingBatterId === null) {
        throw new Error(
          "Select an incoming batter before recording this wicket."
        );
      }

      if (
        String(incomingBatterId) === String(strikerId) ||
        String(incomingBatterId) === String(nonStrikerId)
      ) {
        throw new Error(
          "The incoming batter must be different from the current batters."
        );
      }

      // These two validations were already performed by the initial
      // locking query. Do not execute duplicate SELECT queries.
      if (!current.incoming_batter_in_squad) {
        throw new Error(
          "The incoming batter must belong to the batting team's match squad."
        );
      }

      if (!current.incoming_batter_not_batted) {
        throw new Error(
          "This player has already batted in this innings."
        );
      }
    }

    // Insert the delivery.
    const deliveryResult = await client.query(
      `
        INSERT INTO deliveries (
          innings_id,
          delivery_number,
          over_number,
          ball_in_over,
          striker_id,
          non_striker_id,
          bowler_id,
          batter_runs,
          byes,
          leg_byes,
          wides,
          no_balls,
          penalty_runs,
          is_legal_delivery,
          counts_as_ball_faced,
          dismissal_type,
          dismissed_player_id,
          fielder_id
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12, $13,
          $14, $15, $16, $17, $18
        )
        RETURNING *
      `,
      [
        inningsId,
        deliveryNumber,
        overNumber,
        ballInOver,
        strikerId,
        nonStrikerId,
        bowlerId,
        batterRuns,
        byes,
        legByes,
        wides,
        noBalls,
        penaltyRuns,
        delivery.isLegalDelivery,
        delivery.ballsFaced === 1,
        dismissalType,
        dismissedPlayerId,
        fielderId,
      ]
    );

    const savedDelivery = deliveryResult.rows[0];

    // Update the striker's batting figures.
    await client.query(
      `
        UPDATE match_player_stats
        SET
          runs_scored = runs_scored + $3,
          balls_faced = balls_faced + $4,
          fours = fours + $5,
          sixes = sixes + $6,
          updated_at = NOW()
        WHERE innings_id = $1
          AND player_id = $2
      `,
      [
        inningsId,
        strikerId,
        batterRuns,
        delivery.ballsFaced,
        batterRuns === 4 && dismissalType !== "run_out" ? 1 : 0,
        batterRuns === 6 && dismissalType !== "run_out" ? 1 : 0,
      ]
    );

    // Update bowling statistics.
    const bowlerWicket =
      dismissalType !== null &&
      BOWLER_CREDITED_DISMISSALS.has(dismissalType);

    await client.query(
      `
        INSERT INTO match_player_stats (
          innings_id,
          player_id,
          did_bowl,
          bowling_order,
          bowling_legal_balls,
          runs_conceded,
          wickets_taken
        )
        VALUES (
          $1,
          $2,
          TRUE,
          (
            SELECT COALESCE(MAX(bowling_order), 0) + 1
            FROM match_player_stats
            WHERE innings_id = $1
              AND did_bowl = TRUE
          ),
          $3,
          $4,
          $5
        )
        ON CONFLICT (innings_id, player_id)
        DO UPDATE SET
          did_bowl = TRUE,
          bowling_order = COALESCE(
            match_player_stats.bowling_order,
            EXCLUDED.bowling_order
          ),
          bowling_legal_balls =
            match_player_stats.bowling_legal_balls +
            EXCLUDED.bowling_legal_balls,
          runs_conceded =
            match_player_stats.runs_conceded +
            EXCLUDED.runs_conceded,
          wickets_taken =
            match_player_stats.wickets_taken +
            EXCLUDED.wickets_taken,
          updated_at = NOW()
      `,
      [
        inningsId,
        bowlerId,
        delivery.isLegalDelivery ? 1 : 0,
        delivery.bowlerRunsConceded,
        bowlerWicket ? 1 : 0,
      ]
    );

    // Update the dismissed player's batting record.
    if (dismissalType !== null) {
      await client.query(
        `
          UPDATE match_player_stats
          SET
            dismissal_type = $3,
            dismissed_by_bowler_id = $4,
            fielder_id = $5,
            updated_at = NOW()
          WHERE innings_id = $1
            AND player_id = $2
        `,
        [
          inningsId,
          dismissedPlayerId,
          dismissalType,
          bowlerWicket ? bowlerId : null,
          fielderId,
        ]
      );
    }

    // Update innings totals and extras.
    await client.query(
      `
        UPDATE innings
        SET
          total_runs = total_runs + $2,
          wickets = wickets + $3,
          legal_balls = legal_balls + $4,
          byes = byes + $5,
          leg_byes = leg_byes + $6,
          wides = wides + $7,
          no_balls = no_balls + $8,
          penalty_runs = penalty_runs + $9,
          is_completed = $10,
          completed_at = CASE WHEN $10 THEN NOW() ELSE NULL END,
          updated_at = NOW()
        WHERE id = $1
      `,
      [
        inningsId,
        adjustedTeamRuns,
        dismissalType !== null ? 1 : 0,
        delivery.isLegalDelivery ? 1 : 0,
        byes,
        legByes,
        wides,
        noBalls,
        penaltyRuns,
        completed,
      ]
    );

    // Calculate the regular match result when the second innings ends.
    let matchResult = null;

    if (
      completed &&
      current.innings_type === "regular" &&
      Number(current.innings_number) === 2
    ) {
      matchResult = await finalizeRegularMatchResult(client, {
        matchId: current.match_id,
        inningsNumber: current.innings_number,
        actorMemberId,
        actorLabel,
      });
    }

    // Calculate batter positions after running.
    let nextStrikerId = strikerId;
    let nextNonStrikerId = nonStrikerId;

    const swapBatters = () => {
      const temporary = nextStrikerId;
      nextStrikerId = nextNonStrikerId;
      nextNonStrikerId = temporary;
    };

    if (runsCompleted % 2 === 1) {
      swapBatters();
    }

    // Handle run-out after crossing.
    if (
      dismissalType === "run_out" &&
      battersCrossed &&
      runsCompleted % 2 === 0
    ) {
      swapBatters();
    }

    // Replace the dismissed batter at their current end.
    if (dismissalType !== null && !completed) {
      if (String(nextStrikerId) === String(dismissedPlayerId)) {
        nextStrikerId = incomingBatterId;
      } else if (
        String(nextNonStrikerId) === String(dismissedPlayerId)
      ) {
        nextNonStrikerId = incomingBatterId;
      } else {
        throw new Error(
          "Could not determine the dismissed batter's position."
        );
      }

      await client.query(
        `
          INSERT INTO match_player_stats (
            innings_id,
            player_id,
            did_bat,
            batting_position
          )
          VALUES ($1, $2, TRUE, $3)
          ON CONFLICT (innings_id, player_id)
          DO UPDATE SET
            did_bat = TRUE,
            batting_position = EXCLUDED.batting_position,
            updated_at = NOW()
        `,
        [
          inningsId,
          incomingBatterId,
          current.next_batting_position,
        ]
      );
    }

    // Change ends after a completed over, unless the innings is over.
    const overCompleted =
      delivery.isLegalDelivery &&
      newLegalBalls > 0 &&
      newLegalBalls % 6 === 0;

    if (overCompleted && !completed) {
      swapBatters();
    }

    if (completed) {
      nextStrikerId = null;
      nextNonStrikerId = null;
    }

    // Optimized maiden calculation: no additional SUM query.
    if (overCompleted) {
      const totalOverRuns =
        currentOverRuns + delivery.bowlerRunsConceded;

      if (totalOverRuns === 0) {
        await client.query(
          `
            UPDATE match_player_stats
            SET
              maidens = maidens + 1,
              updated_at = NOW()
            WHERE innings_id = $1
              AND player_id = $2
          `,
          [inningsId, bowlerId]
        );
      }
    }

    const nextBattingPosition =
      dismissalType !== null && !completed
        ? Number(current.next_batting_position) + 1
        : Number(current.next_batting_position);

    const eventNumber = Number(current.last_event_number) + 1;

    const beforeState = {
      strikerId,
      nonStrikerId,
      currentBowlerId: bowlerId,
      nextBattingPosition: Number(current.next_batting_position),
      totalRuns: runsBefore,
      wickets: wicketsBefore,
      legalBalls: legalBallsBefore,
    };

    const afterState = {
      strikerId: nextStrikerId,
      nonStrikerId: nextNonStrikerId,
      currentBowlerId: bowlerId,
      nextBattingPosition,
      totalRuns: newTotalRuns,
      wickets: newWickets,
      legalBalls: newLegalBalls,
      isCompleted: completed,
    };

    await client.query(
      `
        UPDATE innings_state
        SET
          striker_id = $2,
          non_striker_id = $3,
          next_batting_position = $4,
          last_event_number = $5,
          updated_at = NOW()
        WHERE innings_id = $1
      `,
      [
        inningsId,
        nextStrikerId,
        nextNonStrikerId,
        nextBattingPosition,
        eventNumber,
      ]
    );

    // Record the delivery event for history and undo.
    const payload = {
      deliveryId: savedDelivery.id,
      deliveryNumber,
      overNumber,
      ballInOver,
      batterRuns,
      byes,
      legByes,
      wides,
      noBalls,
      penaltyRuns,
      totalRuns: delivery.totalRuns,
      isPowerPlayDelivery,
      adjustedTeamRuns,
      bowlerRunsConceded: delivery.bowlerRunsConceded,
      runsCompleted,
      battersCrossed,
      dismissalType,
      dismissedPlayerId,
      fielderId,
      incomingBatterId,
      overCompleted,
      inningsCompleted: completed,
      targetReached,
      matchResult,
    };

    await client.query(
      `
        INSERT INTO innings_events (
          innings_id,
          event_number,
          event_type,
          delivery_id,
          payload,
          before_state,
          after_state,
          actor_member_id
        )
        VALUES ($1, $2, 'delivery', $3, $4::jsonb, $5::jsonb, $6::jsonb, $7)
      `,
      [
        inningsId,
        eventNumber,
        savedDelivery.id,
        JSON.stringify(payload),
        JSON.stringify(beforeState),
        JSON.stringify(afterState),
        actorMemberId,
      ]
    );

    // Record the scoring action in the match audit log.
    await client.query(
      `
        INSERT INTO score_audit_logs (
          match_id,
          actor_member_id,
          actor_label,
          action,
          entity_type,
          entity_id,
          old_data,
          new_data
        )
        VALUES (
          $1, $2, $3, 'record_delivery',
          'delivery', $4, $5::jsonb, $6::jsonb
        )
      `,
      [
        current.match_id,
        actorMemberId,
        actorLabel,
        savedDelivery.id,
        JSON.stringify(beforeState),
        JSON.stringify({
          ...payload,
          afterState,
        }),
      ]
    );

    return {
      delivery: savedDelivery,
      score: {
        totalRuns: newTotalRuns,
        wickets: newWickets,
        legalBalls: newLegalBalls,
        overs: Math.floor(newLegalBalls / 6),
        balls: newLegalBalls % 6,
        oversLimit,
      },
      state: afterState,
      overCompleted,
      inningsCompleted: completed,
      targetReached,
      matchResult,
    };
  });
};

const activatePowerPlay = async ({
  inningsId,
  actorMemberId = null,
  actorLabel = "Approved member",
}) => {
  validateId(inningsId, "Innings ID");

  if (actorMemberId) {
    validateId(actorMemberId, "Actor member ID");
  }

  return withTransaction(async (client) => {
    const stateResult = await client.query(
      `
        SELECT
          i.id AS innings_id,
          i.match_id,
          i.total_runs,
          i.wickets,
          i.legal_balls,
          i.is_completed,
          i.innings_type,
          s.striker_id,
          s.non_striker_id,
          s.current_bowler_id,
          s.next_batting_position,
          s.last_event_number,
          m.status AS match_status,
m.overs_per_innings
        FROM innings i
        JOIN innings_state s ON s.innings_id = i.id
        JOIN matches m ON m.id = i.match_id
        WHERE i.id = $1
        FOR UPDATE OF i, s, m
      `,
      [inningsId]
    );

    if (stateResult.rowCount !== 1) {
      throw new Error("Innings or scoring state not found.");
    }

    const current = stateResult.rows[0];

    if (current.innings_type !== "regular") {
      throw new Error("Power Play is available only in regular innings.");
    }

    if (current.is_completed) {
      throw new Error("This innings has already been completed.");
    }

    if (current.match_status !== "in_progress") {
      throw new Error("The match is not currently in progress.");
    }

    const legalBalls = Number(current.legal_balls);
    const oversLimit = Number(current.overs_per_innings);

    if (
      !Number.isInteger(oversLimit) ||
      oversLimit < 1 ||
      legalBalls >= oversLimit * 6
    ) {
      throw new Error("There are no remaining overs for Power Play.");
    }

    const overNumber = Math.floor(legalBalls / 6) + 1;

    const existingPowerPlay = await client.query(
      `
        SELECT id
        FROM innings_events
        WHERE innings_id = $1
          AND event_type = 'activate_power_play'
          AND undone_at IS NULL
        LIMIT 1
      `,
      [inningsId]
    );

    if (existingPowerPlay.rowCount > 0) {
      throw new Error("Power Play has already been activated in this innings.");
    }

    const existingDelivery = await client.query(
      `
        SELECT 1
        FROM deliveries d
        JOIN innings_events e
          ON e.delivery_id = d.id
        WHERE d.innings_id = $1
          AND d.over_number = $2
          AND e.undone_at IS NULL
        LIMIT 1
      `,
      [inningsId, overNumber]
    );

    if (existingDelivery.rowCount > 0) {
      throw new Error(
        "Power Play must be activated before the first delivery of the over."
      );
    }

    const eventNumber = Number(current.last_event_number) + 1;

    const state = {
      strikerId: current.striker_id,
      nonStrikerId: current.non_striker_id,
      currentBowlerId: current.current_bowler_id,
      nextBattingPosition: Number(current.next_batting_position),
      totalRuns: Number(current.total_runs),
      wickets: Number(current.wickets),
      legalBalls,
    };

    const payload = {
      overNumber,
      activated: true,
    };

    await client.query(
      `
        UPDATE innings_state
        SET
          last_event_number = $2,
          updated_at = NOW()
        WHERE innings_id = $1
      `,
      [inningsId, eventNumber]
    );

    await client.query(
      `
        INSERT INTO innings_events (
          innings_id,
          event_number,
          event_type,
          payload,
          before_state,
          after_state,
          actor_member_id
        )
        VALUES (
          $1, $2, 'activate_power_play',
          $3::jsonb, $4::jsonb, $5::jsonb, $6
        )
      `,
      [
        inningsId,
        eventNumber,
        JSON.stringify(payload),
        JSON.stringify(state),
        JSON.stringify(state),
        actorMemberId,
      ]
    );

    await client.query(
      `
        INSERT INTO score_audit_logs (
          match_id,
          actor_member_id,
          actor_label,
          action,
          entity_type,
          entity_id,
          old_data,
          new_data
        )
        VALUES (
          $1, $2, $3, 'activate_power_play',
          'innings', $4, $5::jsonb, $6::jsonb
        )
      `,
      [
        current.match_id,
        actorMemberId,
        actorLabel,
        inningsId,
        JSON.stringify({ powerPlayActive: false }),
        JSON.stringify({
          ...payload,
          powerPlayActive: true,
          state,
        }),
      ]
    );

    return {
      inningsId,
      powerPlayActive: true,
      overNumber,
      eventNumber,
      state,
    };
  });
};

const changeBowler = async ({
  inningsId,
  newBowlerId,
  actorMemberId = null,
  actorLabel = "Approved member",
}) => {
  validateId(inningsId, "Innings ID");
  validateId(newBowlerId, "New bowler ID");

  if (actorMemberId) {
    validateId(actorMemberId, "Actor member ID");
  }

  return withTransaction(async (client) => {
    // Lock the innings, scoring state and match.
    const stateResult = await client.query(
      `
        SELECT
          i.id AS innings_id,
          i.match_id,
          i.bowling_team_id,
          i.total_runs,
          i.wickets,
          i.legal_balls,
          i.is_completed,
          s.striker_id,
          s.non_striker_id,
          s.current_bowler_id,
          s.next_batting_position,
          s.last_event_number,
          m.status AS match_status,
          m.tournament_id,
          m.match_number,
          m.match_type,
          m.match_stage,
          m.overs_per_innings,
          i.innings_type
        FROM innings i
        JOIN innings_state s ON s.innings_id = i.id
        JOIN matches m ON m.id = i.match_id
        WHERE i.id = $1
        FOR UPDATE OF i, s, m
      `,
      [inningsId]
    );

    if (stateResult.rowCount === 0) {
      throw new Error("Innings or scoring state not found.");
    }

    const current = stateResult.rows[0];

    if (current.is_completed) {
      throw new Error("This innings has already been completed.");
    }

    if (current.match_status !== "in_progress") {
      throw new Error("The match is not currently in progress.");
    }

    if (current.current_bowler_id === null) {
      throw new Error("No current bowler is selected.");
    }

    if (String(current.current_bowler_id) === String(newBowlerId)) {
      throw new Error("The selected player is already the current bowler.");
    }

    // A bowler change is permitted only at an over boundary.
    const legalBalls = Number(current.legal_balls);

    if (legalBalls % 6 !== 0) {
      throw new Error("The bowler can only be changed at the start of an over.");
    }

    const oversLimit =
      current.innings_type === "super_over"
        ? 1
        : Number(current.overs_per_innings);

    if (legalBalls >= oversLimit * 6) {
      throw new Error("The allotted overs have already been completed.");
    }

    // Verify that the new bowler belongs to the bowling team's match squad.
    const squadResult = await client.query(
      `
        SELECT 1
        FROM match_players
        WHERE match_id = $1
          AND team_id = $2
          AND player_id = $3
      `,
      [current.match_id, current.bowling_team_id, newBowlerId]
    );

    if (squadResult.rowCount !== 1) {
      throw new Error(
        "The selected bowler must belong to the bowling team's match squad."
      );
    }

    const eventNumber = Number(current.last_event_number) + 1;
    const overNumber = Math.floor(legalBalls / 6) + 1;

    // Enforce the league fourth-over new-bowler requirement.
await enforceFourthOverBowlerRule(client, {
  tournamentId: current.tournament_id,
  matchNumber: current.match_number,
  matchType: current.match_type,
  matchStage: current.match_stage,
  inningsType: current.innings_type,
  oversPerInnings: current.overs_per_innings,
  bowlingTeamId: current.bowling_team_id,
  inningsId,
  overNumber,
  bowlerId: newBowlerId,
});

    const beforeState = {
      strikerId: current.striker_id,
      nonStrikerId: current.non_striker_id,
      currentBowlerId: current.current_bowler_id,
      nextBattingPosition: Number(current.next_batting_position),
      totalRuns: Number(current.total_runs),
      wickets: Number(current.wickets),
      legalBalls,
    };

    const afterState = {
      ...beforeState,
      currentBowlerId: newBowlerId,
    };

    // Update the active bowler and event sequence.
    await client.query(
      `
        UPDATE innings_state
        SET
          current_bowler_id = $2,
          last_event_number = $3,
          updated_at = NOW()
        WHERE innings_id = $1
      `,
      [inningsId, newBowlerId, eventNumber]
    );

        const payload = {
      previousBowlerId: current.current_bowler_id,
      newBowlerId,
      overNumber,
    };

    // Record the event for history and future undo support.
    await client.query(
      `
        INSERT INTO innings_events (
          innings_id,
          event_number,
          event_type,
          payload,
          before_state,
          after_state,
          actor_member_id
        )
        VALUES ($1, $2, 'change_bowler', $3::jsonb, $4::jsonb, $5::jsonb, $6)
      `,
      [
        inningsId,
        eventNumber,
        JSON.stringify(payload),
        JSON.stringify(beforeState),
        JSON.stringify(afterState),
        actorMemberId,
      ]
    );

    // Record the action in the match audit log.
    await client.query(
      `
        INSERT INTO score_audit_logs (
          match_id,
          actor_member_id,
          actor_label,
          action,
          entity_type,
          entity_id,
          old_data,
          new_data
        )
        VALUES (
          $1, $2, $3, 'change_bowler',
          'innings', $4, $5::jsonb, $6::jsonb
        )
      `,
      [
        current.match_id,
        actorMemberId,
        actorLabel,
        inningsId,
        JSON.stringify(beforeState),
        JSON.stringify({
          ...payload,
          afterState,
        }),
      ]
    );

    return {
      inningsId,
      overNumber,
      previousBowlerId: current.current_bowler_id,
      currentBowlerId: newBowlerId,
      state: afterState,
      eventNumber,
    };
  });
};

const changeBatter = async ({
  inningsId,
  slot,
  incomingBatterId,
  reason = "retired_hurt",
  actorMemberId = null,
  actorLabel = "Approved member",
}) => {
  validateId(inningsId, "Innings ID");
  validateId(incomingBatterId, "Incoming batter");

  if (!["striker", "non_striker"].includes(slot)) {
    throw new Error("Slot must be striker or non_striker.");
  }

  if (reason !== "retired_hurt") {
    throw new Error("Only retired-hurt replacements are supported.");
  }

  return withTransaction(async (client) => {
    const stateResult = await client.query(
      `
        SELECT
          i.id AS innings_id,
          i.match_id,
          i.batting_team_id,
          i.total_runs,
          i.wickets,
          i.legal_balls,
          i.is_completed,
          s.striker_id,
          s.non_striker_id,
          s.current_bowler_id,
          s.next_batting_position,
          s.last_event_number,
          m.status AS match_status
        FROM innings i
        JOIN innings_state s ON s.innings_id = i.id
        JOIN matches m ON m.id = i.match_id
        WHERE i.id = $1
        FOR UPDATE OF i, s, m
      `,
      [inningsId]
    );

    if (stateResult.rowCount !== 1) {
      throw new Error("Innings not found.");
    }

    const current = stateResult.rows[0];

    if (current.is_completed || current.match_status !== "in_progress") {
      throw new Error("The innings must be active to change a batter.");
    }

    const outgoingPlayerId =
      slot === "striker"
        ? current.striker_id
        : current.non_striker_id;

    const otherPlayerId =
      slot === "striker"
        ? current.non_striker_id
        : current.striker_id;

    if (!outgoingPlayerId || !otherPlayerId) {
      throw new Error("Both batting positions must be occupied.");
    }

    if (String(incomingBatterId) === String(outgoingPlayerId) ||
        String(incomingBatterId) === String(otherPlayerId)) {
      throw new Error("The incoming batter is already at the crease.");
    }

    const squadResult = await client.query(
      `
        SELECT 1
        FROM match_players
        WHERE match_id = $1
          AND team_id = $2
          AND player_id = $3
      `,
      [current.match_id, current.batting_team_id, incomingBatterId]
    );

    if (squadResult.rowCount !== 1) {
      throw new Error(
        "The incoming batter must belong to the batting team's match squad."
      );
    }

    // Reconstruct retired-hurt eligibility from active batter-change events.
    const historyResult = await client.query(
      `
        SELECT payload
        FROM innings_events
        WHERE innings_id = $1
          AND event_type = 'change_batter'
          AND undone_at IS NULL
        ORDER BY event_number
      `,
      [inningsId]
    );

    const retiredHurtPlayers = new Set();

    for (const row of historyResult.rows) {
      const payload =
        typeof row.payload === "string"
          ? JSON.parse(row.payload)
          : row.payload;

      if (payload.reason === "retired_hurt") {
        retiredHurtPlayers.add(String(payload.outgoingPlayerId));
      }

      retiredHurtPlayers.delete(String(payload.incomingPlayerId));
    }

    const statsResult = await client.query(
      `
        SELECT did_bat, batting_position, dismissal_type
        FROM match_player_stats
        WHERE innings_id = $1
          AND player_id = $2
        FOR UPDATE
      `,
      [inningsId, incomingBatterId]
    );

    const incomingStats = statsResult.rows[0] || null;
    const incomingWasPreviouslyBatted =
      incomingStats?.did_bat === true;

    if (incomingWasPreviouslyBatted) {
      if (!retiredHurtPlayers.has(String(incomingBatterId))) {
        throw new Error(
          "This player is not eligible to return as a retired-hurt batter."
        );
      }

      if (incomingStats.dismissal_type !== null) {
        throw new Error("A dismissed batter cannot return.");
      }
    } else if (Number(current.next_batting_position) > 11) {
      throw new Error("No batting positions remain in this innings.");
    }

    const eventNumber = Number(current.last_event_number) + 1;

    const beforeState = {
      strikerId: current.striker_id,
      nonStrikerId: current.non_striker_id,
      currentBowlerId: current.current_bowler_id,
      nextBattingPosition: Number(current.next_batting_position),
      totalRuns: Number(current.total_runs),
      wickets: Number(current.wickets),
      legalBalls: Number(current.legal_balls),
    };

    const afterState = {
      ...beforeState,
      strikerId: slot === "striker"
        ? incomingBatterId
        : current.striker_id,
      nonStrikerId: slot === "non_striker"
        ? incomingBatterId
        : current.non_striker_id,
      nextBattingPosition: incomingWasPreviouslyBatted
        ? Number(current.next_batting_position)
        : Number(current.next_batting_position) + 1,
    };

    if (!incomingWasPreviouslyBatted) {
      await client.query(
        `
          
INSERT INTO match_player_stats (
  innings_id,
  player_id,
  did_bat,
  batting_position
)
VALUES ($1, $2, TRUE, $3)
ON CONFLICT (innings_id, player_id)
DO UPDATE SET
  did_bat = TRUE,
  batting_position = EXCLUDED.batting_position,
  updated_at = NOW()

        `,
        [
          inningsId,
          incomingBatterId,
          current.next_batting_position,
        ]
      );
    }

    await client.query(
      `
        UPDATE innings_state
        SET
          striker_id = $2,
          non_striker_id = $3,
          next_batting_position = $4,
          last_event_number = $5,
          updated_at = NOW()
        WHERE innings_id = $1
      `,
      [
        inningsId,
        afterState.strikerId,
        afterState.nonStrikerId,
        afterState.nextBattingPosition,
        eventNumber,
      ]
    );

    const payload = {
      slot,
      outgoingPlayerId,
      incomingPlayerId: incomingBatterId,
      reason,
      incomingWasPreviouslyBatted,
    };

    await client.query(
      `
        INSERT INTO innings_events (
          innings_id,
          event_number,
          event_type,
          payload,
          before_state,
          after_state,
          actor_member_id
        )
        VALUES ($1, $2, 'change_batter', $3::jsonb, $4::jsonb, $5::jsonb, $6)
      `,
      [
        inningsId,
        eventNumber,
        JSON.stringify(payload),
        JSON.stringify(beforeState),
        JSON.stringify(afterState),
        actorMemberId,
      ]
    );

    await client.query(
      `
        INSERT INTO score_audit_logs (
          match_id,
          actor_member_id,
          actor_label,
          action,
          entity_type,
          entity_id,
          old_data,
          new_data,
          reason
        )
        VALUES (
          $1, $2, $3, 'change_batter',
          'innings', $4, $5::jsonb, $6::jsonb, $7
        )
      `,
      [
        current.match_id,
        actorMemberId,
        actorLabel,
        inningsId,
        JSON.stringify(beforeState),
        JSON.stringify({ ...payload, afterState }),
        reason,
      ]
    );

    return {
      inningsId,
      ...payload,
      state: afterState,
      eventNumber,
    };
  });
};

const swapEnds = async ({
  inningsId,
  actorMemberId = null,
  actorLabel = "Approved member",
}) => {
  validateId(inningsId, "Innings ID");

  return withTransaction(async (client) => {
    const stateResult = await client.query(
      `
        SELECT
          i.match_id,
          i.total_runs,
          i.wickets,
          i.legal_balls,
          i.is_completed,
          s.striker_id,
          s.non_striker_id,
          s.current_bowler_id,
          s.next_batting_position,
          s.last_event_number,
          m.status AS match_status
        FROM innings i
        JOIN innings_state s ON s.innings_id = i.id
        JOIN matches m ON m.id = i.match_id
        WHERE i.id = $1
        FOR UPDATE OF i, s, m
      `,
      [inningsId]
    );

    if (stateResult.rowCount !== 1) {
      throw new Error("Innings not found.");
    }

    const current = stateResult.rows[0];

    if (current.is_completed || current.match_status !== "in_progress") {
      throw new Error("The innings must be active to swap ends.");
    }

    if (!current.striker_id || !current.non_striker_id) {
      throw new Error("Both batting positions must be occupied.");
    }

    const eventNumber = Number(current.last_event_number) + 1;

    const beforeState = {
      strikerId: current.striker_id,
      nonStrikerId: current.non_striker_id,
      currentBowlerId: current.current_bowler_id,
      nextBattingPosition: Number(current.next_batting_position),
      totalRuns: Number(current.total_runs),
      wickets: Number(current.wickets),
      legalBalls: Number(current.legal_balls),
    };

    const afterState = {
      ...beforeState,
      strikerId: current.non_striker_id,
      nonStrikerId: current.striker_id,
    };

    await client.query(
      `
        UPDATE innings_state
        SET
          striker_id = $2,
          non_striker_id = $3,
          last_event_number = $4,
          updated_at = NOW()
        WHERE innings_id = $1
      `,
      [
        inningsId,
        afterState.strikerId,
        afterState.nonStrikerId,
        eventNumber,
      ]
    );

    const payload = {
      previousStrikerId: current.striker_id,
      previousNonStrikerId: current.non_striker_id,
    };

    await client.query(
      `
        INSERT INTO innings_events (
          innings_id,
          event_number,
          event_type,
          payload,
          before_state,
          after_state,
          actor_member_id
        )
        VALUES ($1, $2, 'swap_ends', $3::jsonb, $4::jsonb, $5::jsonb, $6)
      `,
      [
        inningsId,
        eventNumber,
        JSON.stringify(payload),
        JSON.stringify(beforeState),
        JSON.stringify(afterState),
        actorMemberId,
      ]
    );

    await client.query(
      `
        INSERT INTO score_audit_logs (
          match_id,
          actor_member_id,
          actor_label,
          action,
          entity_type,
          entity_id,
          old_data,
          new_data
        )
        VALUES (
          $1, $2, $3, 'swap_ends',
          'innings', $4, $5::jsonb, $6::jsonb
        )
      `,
      [
        current.match_id,
        actorMemberId,
        actorLabel,
        inningsId,
        JSON.stringify(beforeState),
        JSON.stringify(afterState),
      ]
    );

    return {
      inningsId,
      state: afterState,
      eventNumber,
    };
  });
};

const completeInnings = async ({
  inningsId,
  reason,
  actorMemberId = null,
  actorLabel = "Approved member",
}) => {
  validateId(inningsId, "Innings ID");

  if (actorMemberId !== null) {
    validateId(actorMemberId, "Actor member ID");
  }

  if (typeof reason !== "string" || !reason.trim()) {
    throw new Error("A reason for completing the innings is required.");
  }

  const completionReason = reason.trim();

  if (completionReason.length > 250) {
    throw new Error("The completion reason cannot exceed 250 characters.");
  }

  return withTransaction(async (client) => {
    const stateResult = await client.query(
      `
        SELECT
          i.id AS innings_id,
          i.match_id,
          i.innings_type,
          i.innings_number,
          i.total_runs,
          i.wickets,
          i.legal_balls,
          i.is_completed,
          s.striker_id,
          s.non_striker_id,
          s.current_bowler_id,
          s.next_batting_position,
          s.last_event_number,
          m.status AS match_status
        FROM innings i
        JOIN innings_state s ON s.innings_id = i.id
        JOIN matches m ON m.id = i.match_id
        WHERE i.id = $1
        FOR UPDATE OF i, s, m
      `,
      [inningsId]
    );

    if (stateResult.rowCount !== 1) {
      throw new Error("Innings not found.");
    }

    const current = stateResult.rows[0];

    if (current.is_completed) {
      throw new Error("This innings has already been completed.");
    }

    if (current.match_status !== "in_progress") {
      throw new Error("Only an active match can have its innings completed.");
    }

    const eventNumber = Number(current.last_event_number) + 1;

    const beforeState = {
      strikerId: current.striker_id,
      nonStrikerId: current.non_striker_id,
      currentBowlerId: current.current_bowler_id,
      nextBattingPosition: Number(current.next_batting_position),
      totalRuns: Number(current.total_runs),
      wickets: Number(current.wickets),
      legalBalls: Number(current.legal_balls),
      isCompleted: false,
    };

    const afterState = {
      ...beforeState,
      strikerId: null,
      nonStrikerId: null,
      isCompleted: true,
    };

    await client.query(
      `
        UPDATE innings
        SET
          is_completed = TRUE,
          completed_at = NOW(),
          updated_at = NOW()
        WHERE id = $1
      `,
      [inningsId]
    );

        // Calculate the regular match result after manual completion.
    let matchResult = null;

    if (
      current.innings_type === "regular" &&
      Number(current.innings_number) === 2
    ) {
        matchResult = await finalizeRegularMatchResult(client, {
        matchId: current.match_id,
        inningsNumber: current.innings_number,
        actorMemberId,
        actorLabel,
      });
    }

    await client.query(
      `
        UPDATE innings_state
        SET
          striker_id = NULL,
          non_striker_id = NULL,
          last_event_number = $2,
          updated_at = NOW()
        WHERE innings_id = $1
      `,
      [inningsId, eventNumber]
    );

    const payload = {
      reason: completionReason,
      completionType: "manual",
      matchResult,
    };

    await client.query(
      `
        INSERT INTO innings_events (
          innings_id,
          event_number,
          event_type,
          payload,
          before_state,
          after_state,
          actor_member_id
        )
        VALUES ($1, $2, 'complete_innings', $3::jsonb, $4::jsonb, $5::jsonb, $6)
      `,
      [
        inningsId,
        eventNumber,
        JSON.stringify(payload),
        JSON.stringify(beforeState),
        JSON.stringify(afterState),
        actorMemberId,
      ]
    );

    await client.query(
      `
        INSERT INTO score_audit_logs (
          match_id,
          actor_member_id,
          actor_label,
          action,
          entity_type,
          entity_id,
          old_data,
          new_data,
          reason
        )
        VALUES (
          $1, $2, $3, 'complete_innings',
          'innings', $4, $5::jsonb, $6::jsonb, $7
        )
      `,
      [
        current.match_id,
        actorMemberId,
        actorLabel,
        inningsId,
        JSON.stringify(beforeState),
        JSON.stringify({
          ...payload,
          afterState,
        }),
        completionReason,
      ]
    );

    return {
      inningsId,
      completed: true,
      reason: completionReason,
      state: afterState,
      eventNumber,
    };
  });
};

const undoLastEvent = async ({
  inningsId,
  actorMemberId = null,
  actorLabel = "Approved member",
}) => {
  validateId(inningsId, "inningsId");

  return withTransaction(async (client) => {
    // Lock the innings, current state and match against concurrent scoring.
    const stateResult = await client.query(
      `
        SELECT
          i.id AS innings_id,
          i.match_id,
          i.total_runs,
          i.wickets,
          i.legal_balls,
          i.byes,
          i.leg_byes,
          i.wides,
          i.no_balls,
          i.penalty_runs,
          i.is_completed,
          m.status AS match_status,
          s.striker_id,
          s.non_striker_id,
          s.current_bowler_id,
          s.next_batting_position,
          s.last_event_number
        FROM innings i
        JOIN matches m ON m.id = i.match_id
        JOIN innings_state s ON s.innings_id = i.id
        WHERE i.id = $1
        FOR UPDATE OF i, m, s
      `,
      [inningsId]
    );

    if (stateResult.rowCount !== 1) {
      throw new Error("Innings not found.");
    }

    const current = stateResult.rows[0];

    // Read the latest event in the complete event timeline.
const latestEventResult = await client.query(
  `
    SELECT *
    FROM innings_events
    WHERE innings_id = $1
    ORDER BY event_number DESC
    LIMIT 1
    FOR UPDATE
  `,
  [inningsId]
);

if (latestEventResult.rowCount !== 1) {
  throw new Error("There is no scoring event available to undo.");
}

const latestEvent = latestEventResult.rows[0];

if (latestEvent.event_type === "undo") {
  throw new Error(
    "Redo the previous action before performing another undo."
  );
}

let event;

if (latestEvent.event_type === "redo") {
  // After a redo, the original event becomes the next undo target.
  const originalResult = await client.query(
    `
      SELECT *
      FROM innings_events
      WHERE id = $1
        AND undone_at IS NULL
      FOR UPDATE
    `,
    [latestEvent.undoes_event_id]
  );

  if (originalResult.rowCount !== 1) {
    throw new Error("The event cannot be undone.");
  }

  event = originalResult.rows[0];
} else {
  if (latestEvent.undone_at !== null) {
    throw new Error("The latest scoring event is already undone.");
  }

  event = latestEvent;
}

const eventPayload =
  typeof event.payload === "string"
    ? JSON.parse(event.payload)
    : event.payload || {};

const previousMatchState =
  eventPayload.matchResult?.previousMatchState || null;

    // A completed match can only be undone when this event
    // automatically produced the result being reversed.
    if (
      current.match_status !== "in_progress" &&
      !previousMatchState
    ) {
      throw new Error("Only an in-progress match can be undone.");
    }

    if (
  ![
  "delivery",
  "change_bowler",
  "change_batter",
  "swap_ends",
  "complete_innings",
  "activate_power_play",
].includes(
    event.event_type
  )
) {
      throw new Error(
        `Undo is not yet supported for ${event.event_type} events.`
      );
    }

    const beforeState = event.before_state;
    const afterState = event.after_state;
    const eventNumber = Number(current.last_event_number) + 1;

    if (event.event_type === "delivery") {
      const deliveryResult = await client.query(
        `
          SELECT *
          FROM deliveries
          WHERE id = $1
          FOR UPDATE
        `,
        [event.delivery_id]
      );

      if (deliveryResult.rowCount !== 1) {
        throw new Error("Delivery record not found.");
      }

      const delivery = deliveryResult.rows[0];

      const eventPayload =
  typeof event.payload === "string"
    ? JSON.parse(event.payload)
    : event.payload || {};

      const batterRuns = Number(delivery.batter_runs);
      const byes = Number(delivery.byes);
      const legByes = Number(delivery.leg_byes);
      const wides = Number(delivery.wides);
      const noBalls = Number(delivery.no_balls);
      const penaltyRuns = Number(delivery.penalty_runs);
      const totalRuns = Number(delivery.total_runs);
      const teamRunsToReverse =
        eventPayload.adjustedTeamRuns !== undefined
          ? Number(eventPayload.adjustedTeamRuns)
          : totalRuns;
      const bowlerRunsConceded = Number(
        delivery.bowler_runs_conceded
      );
      const legalBall = delivery.is_legal_delivery ? 1 : 0;
      const ballFaced = delivery.counts_as_ball_faced ? 1 : 0;
      const dismissalType = delivery.dismissal_type;
      const dismissedPlayerId = delivery.dismissed_player_id;
      const bowlerId = delivery.bowler_id;
      const strikerId = delivery.striker_id;

      const bowlerWicket =
        dismissalType !== null &&
        BOWLER_CREDITED_DISMISSALS.has(dismissalType);

      // Reverse the innings totals and extras.
      await client.query(
        `
          UPDATE innings
          SET
            total_runs = total_runs - $2,
            wickets = wickets - $3,
            legal_balls = legal_balls - $4,
            byes = byes - $5,
            leg_byes = leg_byes - $6,
            wides = wides - $7,
            no_balls = no_balls - $8,
            penalty_runs = penalty_runs - $9,
            is_completed = FALSE,
            completed_at = NULL,
            updated_at = NOW()
          WHERE id = $1
        `,
        [
          inningsId,
          teamRunsToReverse,
          dismissalType !== null ? 1 : 0,
          legalBall,
          byes,
          legByes,
          wides,
          noBalls,
          penaltyRuns,
        ]
      );

      // Reverse the striker's batting figures.
      await client.query(
        `
          UPDATE match_player_stats
          SET
            runs_scored = runs_scored - $3,
            balls_faced = balls_faced - $4,
            fours = fours - $5,
            sixes = sixes - $6,
            updated_at = NOW()
          WHERE innings_id = $1
            AND player_id = $2
        `,
        [
          inningsId,
          strikerId,
          batterRuns,
          ballFaced,
          batterRuns === 4 ? 1 : 0,
          batterRuns === 6 ? 1 : 0,
        ]
      );

      // Reverse the bowler's figures.
      await client.query(
        `
          UPDATE match_player_stats
          SET
            bowling_legal_balls = bowling_legal_balls - $3,
            runs_conceded = runs_conceded - $4,
            wickets_taken = wickets_taken - $5,
            updated_at = NOW()
          WHERE innings_id = $1
            AND player_id = $2
        `,
        [
          inningsId,
          bowlerId,
          legalBall,
          bowlerRunsConceded,
          bowlerWicket ? 1 : 0,
        ]
      );

      // Restore the dismissed player's batting status.
      if (dismissedPlayerId !== null) {
        await client.query(
          `
            UPDATE match_player_stats
            SET
              dismissal_type = NULL,
              dismissed_by_bowler_id = NULL,
              fielder_id = NULL,
              updated_at = NOW()
            WHERE innings_id = $1
              AND player_id = $2
          `,
          [inningsId, dismissedPlayerId]
        );
      }

      // The incoming batter was added by the delivery being undone.
      const payload =
        typeof event.payload === "string"
          ? JSON.parse(event.payload)
          : event.payload;

      if (payload.incomingBatterId) {
        await client.query(
          `
            UPDATE match_player_stats
            SET
              did_bat = FALSE,
              batting_position = NULL,
              updated_at = NOW()
            WHERE innings_id = $1
              AND player_id = $2
          `,
          [inningsId, payload.incomingBatterId]
        );
      }

      // Remove a maiden credit if this delivery completed a maiden over.
      if (payload.overCompleted) {
        const overRunsResult = await client.query(
          `
            SELECT COALESCE(SUM(d.bowler_runs_conceded), 0) AS runs_conceded
FROM deliveries d
JOIN innings_events e
  ON e.delivery_id = d.id
WHERE d.innings_id = $1
  AND d.over_number = $2
  AND d.bowler_id = $3
  AND e.undone_at IS NULL
          `,
          [inningsId, delivery.over_number, bowlerId]
        );

        if (Number(overRunsResult.rows[0].runs_conceded) === 0) {
          await client.query(
            `
              UPDATE match_player_stats
              SET maidens = maidens - 1,
                  updated_at = NOW()
              WHERE innings_id = $1
                AND player_id = $2
                AND maidens > 0
            `,
            [inningsId, bowlerId]
          );
        }
      }

      // Mark the event undone before checking whether this bowler
      // still has any active deliveries.
      await client.query(
        `
          UPDATE innings_events
          SET
            undone_at = NOW(),
            undone_by_member_id = $2
          WHERE id = $1
        `,
        [event.id, actorMemberId]
      );

      const activeBowlerDeliveries = await client.query(
        `
          SELECT EXISTS (
            SELECT 1
            FROM deliveries d
            JOIN innings_events e
              ON e.delivery_id = d.id
            WHERE d.innings_id = $1
              AND d.bowler_id = $2
              AND e.undone_at IS NULL
          ) AS has_active_deliveries
        `,
        [inningsId, bowlerId]
      );

      if (!activeBowlerDeliveries.rows[0].has_active_deliveries) {
        await client.query(
          `
            UPDATE match_player_stats
            SET
              did_bowl = FALSE,
              bowling_order = NULL,
              bowling_legal_balls = 0,
              maidens = 0,
              runs_conceded = 0,
              wickets_taken = 0,
              updated_at = NOW()
            WHERE innings_id = $1
              AND player_id = $2
          `,
          [inningsId, bowlerId]
        );
      }
       } else {
      const payload =
        typeof event.payload === "string"
          ? JSON.parse(event.payload)
          : event.payload;

      // If this was a new batter, undo their batting registration.
      // If they were returning from retired hurt, preserve their stats.
      if (
        event.event_type === "change_batter" &&
        !payload.incomingWasPreviouslyBatted
      ) {
        await client.query(
          `
            UPDATE match_player_stats
            SET
              did_bat = FALSE,
              batting_position = NULL,
              updated_at = NOW()
            WHERE innings_id = $1
              AND player_id = $2
          `,
          [inningsId, payload.incomingPlayerId]
        );
      }

            if (event.event_type === "complete_innings") {
        await client.query(
          `
            UPDATE innings
            SET
              is_completed = FALSE,
              completed_at = NULL,
              updated_at = NOW()
            WHERE id = $1
          `,
          [inningsId]
        );
      }

      await client.query(
        `
          UPDATE innings_events
          SET
            undone_at = NOW(),
            undone_by_member_id = $2
          WHERE id = $1
        `,
        [event.id, actorMemberId]
      );
    }

        // Restore the previous match result when this event calculated one.
    if (previousMatchState) {

      // Remove downstream knockout assignments before reversing this result.
await clearTournamentKnockoutAssignmentsAfterUndo(
  current.match_id,
  client
);
  // Undoing the event that produced the result also removes
  // the POTM award and reopens the match.
  await client.query(
    `
      DELETE FROM match_awards
      WHERE match_id = $1
        AND award_type = 'player_of_match'
    `,
    [current.match_id]
  );

  await client.query(
    `
      UPDATE matches
      SET
        status = $2,
        winner_team_id = $3,
        result_type = $4,
        result_method = $5,
        result_description = $6,
        result_explanation = $7,
        result_declared_at = $8,
        completed_at = $9,
        updated_at = NOW()
      WHERE id = $1
    `,
    [
      current.match_id,
      previousMatchState.status,
      previousMatchState.winner_team_id,
      previousMatchState.result_type,
      previousMatchState.result_method,
      previousMatchState.result_description,
      previousMatchState.result_explanation,
      previousMatchState.result_declared_at,
      previousMatchState.completed_at,
    ]
  );
}

    // Restore the exact state saved before the original event.
    await client.query(
      `
        UPDATE innings_state
        SET
          striker_id = $2,
          non_striker_id = $3,
          current_bowler_id = $4,
          next_batting_position = $5,
          last_event_number = $6,
          updated_at = NOW()
        WHERE innings_id = $1
      `,
      [
        inningsId,
        beforeState.strikerId,
        beforeState.nonStrikerId,
        beforeState.currentBowlerId,
        beforeState.nextBattingPosition,
        eventNumber,
      ]
    );

    // Record a new undo event. Never delete the original event.
        const undoPayload = {
      undoneEventId: event.id,
      undoneEventNumber: Number(event.event_number),
      undoneEventType: event.event_type,
      restoredMatchState: previousMatchState,
    };

    await client.query(
      `
        INSERT INTO innings_events (
          innings_id,
          event_number,
          event_type,
          payload,
          before_state,
          after_state,
          actor_member_id,
          undoes_event_id
        )
        VALUES ($1, $2, 'undo', $3::jsonb, $4::jsonb, $5::jsonb, $6, $7)
      `,
      [
        inningsId,
        eventNumber,
        JSON.stringify(undoPayload),
        JSON.stringify({
          strikerId: current.striker_id,
          nonStrikerId: current.non_striker_id,
          currentBowlerId: current.current_bowler_id,
          nextBattingPosition: Number(current.next_batting_position),
          totalRuns: Number(current.total_runs),
          wickets: Number(current.wickets),
          legalBalls: Number(current.legal_balls),
        }),
        JSON.stringify(beforeState),
        actorMemberId,
        event.id,
      ]
    );

    // Record the undo in the permanent match audit log.
    await client.query(
      `
        INSERT INTO score_audit_logs (
          match_id,
          actor_member_id,
          actor_label,
          action,
          entity_type,
          entity_id,
          old_data,
          new_data,
          reason
        )
        VALUES (
          $1, $2, $3, 'undo_score_event',
          'innings', $4, $5::jsonb, $6::jsonb, $7
        )
      `,
      [
        current.match_id,
        actorMemberId,
        actorLabel,
        inningsId,
        JSON.stringify(afterState),
        JSON.stringify(beforeState),
        `Undo event ${event.event_number} (${event.event_type})`,
      ]
    );

    return {
      inningsId,
      undoneEventId: event.id,
      undoneEventNumber: Number(event.event_number),
      undoneEventType: event.event_type,
      matchResultRestored: Boolean(previousMatchState),
      restoredMatchState: previousMatchState,
      state: {
        strikerId: beforeState.strikerId,
        nonStrikerId: beforeState.nonStrikerId,
        currentBowlerId: beforeState.currentBowlerId,
        nextBattingPosition: beforeState.nextBattingPosition,
        totalRuns: beforeState.totalRuns,
        wickets: beforeState.wickets,
        legalBalls: beforeState.legalBalls,
        overs: Math.floor(beforeState.legalBalls / 6),
        balls: beforeState.legalBalls % 6,
      },
      undoEventNumber: eventNumber,
    };
  });
};

const redoLastEvent = async ({
  inningsId,
  actorMemberId = null,
  actorLabel = "Approved member",
}) => {
  validateId(inningsId, "inningsId");

  return withTransaction(async (client) => {
    const stateResult = await client.query(
      `
        SELECT
          i.id AS innings_id,
          i.match_id,
          i.total_runs,
          i.wickets,
          i.legal_balls,
          i.is_completed,
          m.status AS match_status,
          s.striker_id,
          s.non_striker_id,
          s.current_bowler_id,
          s.next_batting_position,
          s.last_event_number
        FROM innings i
        JOIN matches m ON m.id = i.match_id
        JOIN innings_state s ON s.innings_id = i.id
        WHERE i.id = $1
        FOR UPDATE OF i, m, s
      `,
      [inningsId]
    );

    if (stateResult.rowCount !== 1) {
      throw new Error("Innings not found.");
    }

    const current = stateResult.rows[0];

    // Redo is permitted only when the latest timeline event is Undo.
    const latestResult = await client.query(
      `
        SELECT *
        FROM innings_events
        WHERE innings_id = $1
        ORDER BY event_number DESC
        LIMIT 1
        FOR UPDATE
      `,
      [inningsId]
    );

    if (
      latestResult.rowCount !== 1 ||
      latestResult.rows[0].event_type !== "undo"
    ) {
      throw new Error("There is no scoring event available to redo.");
    }

    const undoEvent = latestResult.rows[0];

    const originalResult = await client.query(
      `
        SELECT *
        FROM innings_events
        WHERE id = $1
          AND innings_id = $2
          AND undone_at IS NOT NULL
        FOR UPDATE
      `,
      [undoEvent.undoes_event_id, inningsId]
    );

    if (originalResult.rowCount !== 1) {
      throw new Error("The original event is no longer available to redo.");
    }

    const event = originalResult.rows[0];

    const eventPayload =
      typeof event.payload === "string"
        ? JSON.parse(event.payload)
        : event.payload;

    const beforeState =
      typeof event.before_state === "string"
        ? JSON.parse(event.before_state)
        : event.before_state;

    const afterState =
      typeof event.after_state === "string"
        ? JSON.parse(event.after_state)
        : event.after_state;

    const supportedEvents = [
      "delivery",
      "change_bowler",
      "change_batter",
      "swap_ends",
      "complete_innings",
      "activate_power_play",
    ];

    if (!supportedEvents.includes(event.event_type)) {
      throw new Error(
        `Redo is not supported for ${event.event_type} events.`
      );
    }

    const eventNumber = Number(current.last_event_number) + 1;

    // A completed match may only be restored when this event
    // originally calculated its result.
    if (
      current.match_status !== "in_progress" &&
      !eventPayload.matchResult?.previousMatchState
    ) {
      throw new Error("This match cannot be redone.");
    }

    if (event.event_type === "delivery") {
      const deliveryResult = await client.query(
        `
          SELECT *
          FROM deliveries
          WHERE id = $1
          FOR UPDATE
        `,
        [event.delivery_id]
      );

      if (deliveryResult.rowCount !== 1) {
        throw new Error("Original delivery record not found.");
      }

      const delivery = deliveryResult.rows[0];

      const batterRuns = Number(delivery.batter_runs);
      const byes = Number(delivery.byes);
      const legByes = Number(delivery.leg_byes);
      const wides = Number(delivery.wides);
      const noBalls = Number(delivery.no_balls);
      const penaltyRuns = Number(delivery.penalty_runs);
      const totalRuns = Number(delivery.total_runs);

      const adjustedTeamRuns =
        eventPayload.adjustedTeamRuns !== undefined
          ? Number(eventPayload.adjustedTeamRuns)
          : totalRuns;

      const legalBall = delivery.is_legal_delivery ? 1 : 0;
      const ballFaced = delivery.counts_as_ball_faced ? 1 : 0;

      const dismissalType = delivery.dismissal_type;
      const dismissedPlayerId = delivery.dismissed_player_id;
      const strikerId = delivery.striker_id;
      const bowlerId = delivery.bowler_id;

      const bowlerWicket =
        dismissalType !== null &&
        BOWLER_CREDITED_DISMISSALS.has(dismissalType);

      // Restore innings totals and extras.
      await client.query(
        `
          UPDATE innings
          SET
            total_runs = $2,
            wickets = $3,
            legal_balls = $4,
            byes = byes + $5,
            leg_byes = leg_byes + $6,
            wides = wides + $7,
            no_balls = no_balls + $8,
            penalty_runs = penalty_runs + $9,
            is_completed = $10,
            completed_at = CASE
              WHEN $10 THEN NOW()
              ELSE NULL
            END,
            updated_at = NOW()
          WHERE id = $1
        `,
        [
          inningsId,
          afterState.totalRuns,
          afterState.wickets,
          afterState.legalBalls,
          byes,
          legByes,
          wides,
          noBalls,
          penaltyRuns,
          Boolean(eventPayload.inningsCompleted),
        ]
      );

      // Restore batter statistics.
      await client.query(
        `
          UPDATE match_player_stats
          SET
            runs_scored = runs_scored + $3,
            balls_faced = balls_faced + $4,
            fours = fours + $5,
            sixes = sixes + $6,
            updated_at = NOW()
          WHERE innings_id = $1
            AND player_id = $2
        `,
        [
          inningsId,
          strikerId,
          batterRuns,
          ballFaced,
          batterRuns === 4 && dismissalType !== "run_out" ? 1 : 0,
          batterRuns === 6 && dismissalType !== "run_out" ? 1 : 0,
        ]
      );

      // Restore bowler statistics and bowling order.
      await client.query(
        `
          INSERT INTO match_player_stats (
            innings_id,
            player_id,
            did_bowl,
            bowling_order,
            bowling_legal_balls,
            runs_conceded,
            wickets_taken
          )
          VALUES (
            $1,
            $2,
            TRUE,
            (
              SELECT COALESCE(MAX(bowling_order), 0) + 1
              FROM match_player_stats
              WHERE innings_id = $1
                AND did_bowl = TRUE
            ),
            $3,
            $4,
            $5
          )
          ON CONFLICT (innings_id, player_id)
          DO UPDATE SET
            did_bowl = TRUE,
            bowling_order = COALESCE(
              match_player_stats.bowling_order,
              EXCLUDED.bowling_order
            ),
            bowling_legal_balls =
              match_player_stats.bowling_legal_balls
              + EXCLUDED.bowling_legal_balls,
            runs_conceded =
              match_player_stats.runs_conceded
              + EXCLUDED.runs_conceded,
            wickets_taken =
              match_player_stats.wickets_taken
              + EXCLUDED.wickets_taken,
            updated_at = NOW()
        `,
        [
          inningsId,
          bowlerId,
          legalBall,
          Number(delivery.bowler_runs_conceded),
          bowlerWicket ? 1 : 0,
        ]
      );

      // Restore dismissal details.
      if (dismissedPlayerId !== null) {
        await client.query(
          `
            UPDATE match_player_stats
            SET
              dismissal_type = $3,
              dismissed_by_bowler_id = $4,
              fielder_id = $5,
              updated_at = NOW()
            WHERE innings_id = $1
              AND player_id = $2
          `,
          [
            inningsId,
            dismissedPlayerId,
            dismissalType,
            bowlerId,
            delivery.fielder_id,
          ]
        );
      }

      // Restore the incoming batter's batting registration.
      if (eventPayload.incomingBatterId) {
        await client.query(
          `
            UPDATE match_player_stats
            SET
              did_bat = TRUE,
              batting_position = $3,
              updated_at = NOW()
            WHERE innings_id = $1
              AND player_id = $2
          `,
          [
            inningsId,
            eventPayload.incomingBatterId,
            beforeState.nextBattingPosition,
          ]
        );
      }

      // Reactivate the original delivery event.
      await client.query(
        `
          UPDATE innings_events
          SET
            undone_at = NULL,
            undone_by_member_id = NULL
          WHERE id = $1
        `,
        [event.id]
      );

      // Restore a maiden if this delivery completes a maiden over.
      if (eventPayload.overCompleted) {
        const overRunsResult = await client.query(
          `
            SELECT COALESCE(SUM(d.bowler_runs_conceded), 0)
              AS runs_conceded
            FROM deliveries d
            JOIN innings_events e ON e.delivery_id = d.id
            WHERE d.innings_id = $1
              AND d.over_number = $2
              AND d.bowler_id = $3
              AND e.undone_at IS NULL
          `,
          [inningsId, delivery.over_number, bowlerId]
        );

        if (Number(overRunsResult.rows[0].runs_conceded) === 0) {
          await client.query(
            `
              UPDATE match_player_stats
              SET
                maidens = maidens + 1,
                updated_at = NOW()
              WHERE innings_id = $1
                AND player_id = $2
            `,
            [inningsId, bowlerId]
          );
        }
      }
    } else {
      // Non-delivery events do not change the innings score totals.

      if (
        event.event_type === "change_batter" &&
        !eventPayload.incomingWasPreviouslyBatted
      ) {
        await client.query(
          `
            UPDATE match_player_stats
            SET
              did_bat = TRUE,
              batting_position = $3,
              updated_at = NOW()
            WHERE innings_id = $1
              AND player_id = $2
          `,
          [
            inningsId,
            eventPayload.incomingPlayerId,
            beforeState.nextBattingPosition,
          ]
        );
      }

      if (event.event_type === "complete_innings") {
        await client.query(
          `
            UPDATE innings
            SET
              is_completed = TRUE,
              completed_at = NOW(),
              updated_at = NOW()
            WHERE id = $1
          `,
          [inningsId]
        );
      }

      await client.query(
        `
          UPDATE innings_events
          SET
            undone_at = NULL,
            undone_by_member_id = NULL
          WHERE id = $1
        `,
        [event.id]
      );
    }

    // Restore the match result if the original event calculated one.
    const matchResult = eventPayload.matchResult;

    if (matchResult?.previousMatchState) {
  await client.query(
    `
      UPDATE matches
      SET
        status = 'in_progress',
        winner_team_id = $2,
        result_type = $3,
        result_method = $4,
        result_description = $5,
        result_explanation = NULL,
        result_declared_at = NOW(),
        completed_at = NULL,
        updated_at = NOW()
      WHERE id = $1
    `,
    [
      current.match_id,
      matchResult.winnerTeamId,
      matchResult.resultType,
      matchResult.resultMethod,
      matchResult.resultDescription,
    ]
  );
}

    // Restore the exact state after the original event.
    await client.query(
      `
        UPDATE innings_state
        SET
          striker_id = $2,
          non_striker_id = $3,
          current_bowler_id = $4,
          next_batting_position = $5,
          last_event_number = $6,
          updated_at = NOW()
        WHERE innings_id = $1
      `,
      [
        inningsId,
        afterState.strikerId,
        afterState.nonStrikerId,
        afterState.currentBowlerId,
        afterState.nextBattingPosition,
        eventNumber,
      ]
    );

    // Append a redo event. Never delete the original undo record.
    const redoPayload = {
      redoneEventId: event.id,
      redoneEventNumber: Number(event.event_number),
      redoneEventType: event.event_type,
    };

    await client.query(
      `
        INSERT INTO innings_events (
          innings_id,
          event_number,
          event_type,
          payload,
          before_state,
          after_state,
          actor_member_id,
          undoes_event_id
        )
        VALUES (
          $1, $2, 'redo',
          $3::jsonb, $4::jsonb, $5::jsonb, $6, $7
        )
      `,
      [
        inningsId,
        eventNumber,
        JSON.stringify(redoPayload),
        JSON.stringify(beforeState),
        JSON.stringify(afterState),
        actorMemberId,
        event.id,
      ]
    );

    await client.query(
      `
        INSERT INTO score_audit_logs (
          match_id,
          actor_member_id,
          actor_label,
          action,
          entity_type,
          entity_id,
          old_data,
          new_data,
          reason
        )
        VALUES (
          $1, $2, $3, 'redo_score_event',
          'innings', $4, $5::jsonb, $6::jsonb, $7
        )
      `,
      [
        current.match_id,
        actorMemberId,
        actorLabel,
        inningsId,
        JSON.stringify(beforeState),
        JSON.stringify(afterState),
        `Redo event ${event.event_number} (${event.event_type})`,
      ]
    );

    return {
      inningsId,
      redoneEventId: event.id,
      redoneEventNumber: Number(event.event_number),
      redoneEventType: event.event_type,
      state: afterState,
      redoEventNumber: eventNumber,
      canUndo: true,
      canRedo: false,
    };
  });
};

/*
|--------------------------------------------------------------------------
| Exports
|--------------------------------------------------------------------------
*/

module.exports = {
  validateDeliveryInput,
  withTransaction,
  startInnings,
  getOpeningBatterEligibility,
  getInningsState,
  getBowlerEligibility,
  enforceFourthOverBowlerRule,
  getLiveMatches,
  getMatchScorecard,
  recordDelivery,
  activatePowerPlay,
  changeBowler,
  changeBatter,
  swapEnds,
  completeInnings,
  undoLastEvent,
  redoLastEvent,
  getPlayerOfMatchRecommendations,
  selectPlayerOfMatch,
  getInningsDeliveries
};