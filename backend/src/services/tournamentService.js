const { pool } = require("../config/db");

const getTournaments = async ({
  search = "",
  status = "",
  season = "",
  page = 1,
  limit = 20,
} = {}) => {
  const currentPage = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const offset = (currentPage - 1) * pageSize;

  const conditions = [];
  const values = [];

  if (search.trim()) {
    values.push(`%${search.trim()}%`);
    conditions.push(
      `(t.name ILIKE $${values.length} OR t.short_name ILIKE $${values.length})`
    );
  }

  if (status.trim()) {
    values.push(status.trim());
    conditions.push(`t.status = $${values.length}`);
  }

  if (season.trim()) {
    values.push(season.trim());
    conditions.push(`t.season_name = $${values.length}`);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM tournaments t
     ${whereClause}`,
    values
  );

  const total = countResult.rows[0].total;

  const dataValues = [...values, pageSize, offset];

  const result = await pool.query(
    `SELECT
       t.id,
       t.season_name,
       t.name,
       t.short_name,
       t.tournament_type,
       t.match_format,
       t.overs_per_innings,
       t.start_date,
       t.end_date,
       t.status,
       t.description,
(
  SELECT COUNT(*)::int
  FROM tournament_teams tt
  WHERE tt.tournament_id = t.id
) AS total_teams,
COUNT(m.id)::int AS total_matches,
       COUNT(m.id) FILTER (WHERE m.status = 'scheduled')::int
         AS scheduled_matches,
       COUNT(m.id) FILTER (WHERE m.status = 'in_progress')::int
         AS live_matches,
       COUNT(m.id) FILTER (WHERE m.status = 'completed')::int
         AS completed_matches
     FROM tournaments t
     LEFT JOIN matches m ON m.tournament_id = t.id
     ${whereClause}
     GROUP BY t.id
     ORDER BY t.start_date DESC NULLS LAST, t.created_at DESC
     LIMIT $${dataValues.length - 1}
     OFFSET $${dataValues.length}`,
    dataValues
  );

  return {
    tournaments: result.rows,
    pagination: {
      page: currentPage,
      limit: pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  };
};

const getTournamentByIdentifier = async (identifier) => {
  const tournamentResult = await pool.query(
    `SELECT
       t.id,
       t.season_name,
       t.name,
       t.short_name,
       t.tournament_type,
       t.match_format,
       t.overs_per_innings,
       t.start_date,
       t.end_date,
       t.status,
       t.description,
       t.created_at
     FROM tournaments t
     WHERE t.id::text = $1
     LIMIT 1`,
    [identifier]
  );

  if (tournamentResult.rows.length === 0) {
    return null;
  }

  const tournament = tournamentResult.rows[0];

  const [teamsResult, matchesResult] = await Promise.all([
    pool.query(
      `SELECT DISTINCT
         tm.id,
         tm.name,
         tm.short_name,
         tm.logo_url
       FROM (
         SELECT mp.team_id
         FROM matches m
         JOIN match_players mp ON mp.match_id = m.id
         WHERE m.tournament_id = $1

         UNION

         SELECT m.batting_first_team_id AS team_id
         FROM matches m
         WHERE m.tournament_id = $1
           AND m.batting_first_team_id IS NOT NULL

         UNION

         SELECT m.winner_team_id AS team_id
         FROM matches m
         WHERE m.tournament_id = $1
           AND m.winner_team_id IS NOT NULL

         UNION

         SELECT m.toss_winner_team_id AS team_id
         FROM matches m
         WHERE m.tournament_id = $1
           AND m.toss_winner_team_id IS NOT NULL

           UNION

SELECT tt.team_id
FROM tournament_teams tt
WHERE tt.tournament_id = $1
       ) participating
       JOIN teams tm ON tm.id = participating.team_id
       ORDER BY tm.name`,
      [tournament.id]
    ),

        pool.query(
      `SELECT
         m.id,
         m.match_number,
         m.match_stage,
         m.match_type,
         m.scheduled_at,
         m.venue,
         m.status,
         m.toss_decision,
         m.result_type,
         m.result_method,
         m.result_description,
         m.result_explanation,
         m.completed_at,

         batting.id AS batting_first_team_id,
         batting.name AS batting_first_team_name,
         batting.short_name AS batting_first_team_short_name,

         winner.id AS winner_team_id,
         winner.name AS winner_team_name,
         winner.short_name AS winner_team_short_name,

         toss.id AS toss_winner_team_id,
         toss.name AS toss_winner_team_name,
         toss.short_name AS toss_winner_team_short_name,

         COALESCE(match_teams.teams, '[]'::json) AS teams,
         COALESCE(innings_summary.innings, '[]'::json) AS innings

       FROM matches m

       LEFT JOIN teams batting
         ON batting.id = m.batting_first_team_id

       LEFT JOIN teams winner
         ON winner.id = m.winner_team_id

       LEFT JOIN teams toss
         ON toss.id = m.toss_winner_team_id

       LEFT JOIN LATERAL (
         SELECT json_agg(
           json_build_object(
             'id', participant_teams.id,
             'name', participant_teams.name,
             'short_name', participant_teams.short_name,
             'logo_url', participant_teams.logo_url
           )
           ORDER BY participant_teams.name
         ) AS teams
         FROM (
           SELECT DISTINCT
             team.id,
             team.name,
             team.short_name,
             team.logo_url
           FROM (
             SELECT mp.team_id
             FROM match_players mp
             WHERE mp.match_id = m.id

            UNION

SELECT mt.team_id
FROM match_teams mt
WHERE mt.match_id = m.id

             UNION

             SELECT m.batting_first_team_id
             WHERE m.batting_first_team_id IS NOT NULL

             UNION

             SELECT m.winner_team_id
             WHERE m.winner_team_id IS NOT NULL

             UNION

             SELECT m.toss_winner_team_id
             WHERE m.toss_winner_team_id IS NOT NULL

             UNION

             SELECT i.batting_team_id
             FROM innings i
             WHERE i.match_id = m.id
               AND i.batting_team_id IS NOT NULL

             UNION

             SELECT i.bowling_team_id
             FROM innings i
             WHERE i.match_id = m.id
               AND i.bowling_team_id IS NOT NULL
           ) participant_ids
           JOIN teams team ON team.id = participant_ids.team_id
         ) participant_teams
       ) match_teams ON TRUE

       LEFT JOIN LATERAL (
         SELECT json_agg(
           json_build_object(
             'innings_number', i.innings_number,
             'batting_team_id', i.batting_team_id,
             'batting_team_name', bt.name,
             'runs', i.total_runs,
             'wickets', i.wickets,
             'legal_balls', i.legal_balls,
             'is_completed', i.is_completed
           )
           ORDER BY i.innings_number
         ) AS innings
         FROM innings i
         LEFT JOIN teams bt ON bt.id = i.batting_team_id
         WHERE i.match_id = m.id
           AND i.innings_type = 'regular'
       ) innings_summary ON TRUE

       WHERE m.tournament_id = $1
       ORDER BY m.match_number ASC`,
      [tournament.id]
    ),
  ]);

  return {
    tournament,
    teams: teamsResult.rows,
    matches: matchesResult.rows,
  };
};

const getTournamentStandings = async (identifier, client = pool) => {
  const tournamentResult = await client.query(
    `SELECT
       id,
       name,
       season_name,
       overs_per_innings
     FROM tournaments
     WHERE id::text = $1
     LIMIT 1`,
    [identifier]
  );

  if (tournamentResult.rows.length === 0) {
    return null;
  }

  const tournament = tournamentResult.rows[0];

  const standingsResult = await client.query(
    `WITH participants AS (
       SELECT
         tt.team_id,
         tt.group_name,
         tm.name AS team_name,
         tm.short_name,
         tm.logo_url
       FROM tournament_teams tt
       JOIN teams tm ON tm.id = tt.team_id
       WHERE tt.tournament_id = $1
     ),

     completed_matches AS (
       SELECT
         m.id AS match_id,
         m.winner_team_id,
         mt.team_id
       FROM matches m
       JOIN match_teams mt ON mt.match_id = m.id
       WHERE m.tournament_id = $1
         AND m.match_type = 'league'
         AND m.status = 'completed'
         AND m.winner_team_id IS NOT NULL
     ),

     match_stats AS (
       SELECT
         team_id,
         COUNT(DISTINCT match_id)::int AS played,
         COUNT(DISTINCT match_id) FILTER (
           WHERE winner_team_id = team_id
         )::int AS won
       FROM completed_matches
       GROUP BY team_id
     ),

     batting_stats AS (
       SELECT
         i.batting_team_id AS team_id,
         SUM(i.total_runs)::bigint AS runs_scored,
         SUM(
           CASE
             WHEN i.wickets >= 10
               THEN t.overs_per_innings * 6
             ELSE i.legal_balls
           END
         )::bigint AS balls_faced
       FROM innings i
       JOIN matches m ON m.id = i.match_id
       JOIN tournaments t ON t.id = m.tournament_id
       WHERE m.tournament_id = $1
         AND m.match_type = 'league'
         AND m.status = 'completed'
         AND i.innings_type = 'regular'
         AND i.is_completed = TRUE
       GROUP BY i.batting_team_id
     ),

         bowling_stats AS (
      SELECT
        i.bowling_team_id AS team_id,
        SUM(i.total_runs)::bigint AS runs_conceded,
        SUM(i.legal_balls)::bigint AS balls_bowled
      FROM innings i
      JOIN matches m ON m.id = i.match_id
      JOIN tournaments t ON t.id = m.tournament_id
      WHERE m.tournament_id = $1
        AND m.match_type = 'league'
        AND m.status = 'completed'
        AND i.innings_type = 'regular'
        AND i.is_completed = TRUE
      GROUP BY i.bowling_team_id
    )

     SELECT
       p.team_id,
       p.team_name,
       p.short_name,
       p.logo_url,
       p.group_name,
       COALESCE(ms.played, 0)::int AS played,
       COALESCE(ms.won, 0)::int AS won,
       (
         COALESCE(ms.played, 0) - COALESCE(ms.won, 0)
       )::int AS lost,
       (COALESCE(ms.won, 0) * 2)::int AS points,
       COALESCE(bs.runs_scored, 0)::bigint AS runs_scored,
       COALESCE(bs.balls_faced, 0)::bigint AS balls_faced,
       COALESCE(bws.runs_conceded, 0)::bigint AS runs_conceded,
       COALESCE(bws.balls_bowled, 0)::bigint AS balls_bowled
     FROM participants p
     LEFT JOIN match_stats ms ON ms.team_id = p.team_id
     LEFT JOIN batting_stats bs ON bs.team_id = p.team_id
     LEFT JOIN bowling_stats bws ON bws.team_id = p.team_id
     ORDER BY p.group_name, p.team_name`,
    [tournament.id]
  );

  const rows = standingsResult.rows;

  const groupCounts = {
    "Group A": rows.filter((row) => row.group_name === "Group A").length,
    "Group B": rows.filter((row) => row.group_name === "Group B").length,
  };

  if (
    rows.length !== 8 ||
    groupCounts["Group A"] !== 4 ||
    groupCounts["Group B"] !== 4
  ) {
    const error = new Error(
      "Standings require exactly eight registered teams: four in Group A and four in Group B."
    );
    error.statusCode = 409;
    throw error;
  }

  const formatOvers = (balls) => {
    const totalBalls = Number(balls);

    return `${Math.floor(totalBalls / 6)}.${totalBalls % 6}`;
  };

  const calculateRunRate = (runs, balls) => {
    const totalBalls = Number(balls);

    if (totalBalls === 0) {
      return 0;
    }

    return Number(runs) / (totalBalls / 6);
  };

  const groups = ["Group A", "Group B"].map((groupName) => {
    const groupStandings = rows
      .filter((row) => row.group_name === groupName)
      .map((row) => {
        const runsScored = Number(row.runs_scored);
        const ballsFaced = Number(row.balls_faced);
        const runsConceded = Number(row.runs_conceded);
        const ballsBowled = Number(row.balls_bowled);

        const scoringRate = calculateRunRate(runsScored, ballsFaced);
        const concedingRate = calculateRunRate(
          runsConceded,
          ballsBowled
        );

        const rawNetRunRate = scoringRate - concedingRate;

        return {
          teamId: row.team_id,
          teamName: row.team_name,
          shortName: row.short_name,
          logoUrl: row.logo_url,
          played: Number(row.played),
          won: Number(row.won),
          lost: Number(row.lost),
          points: Number(row.points),
          runsScored,
          oversFaced: formatOvers(ballsFaced),
          runsConceded,
          oversBowled: formatOvers(ballsBowled),
          netRunRate: Number(rawNetRunRate.toFixed(3)),
          rawNetRunRate,
        };
      })
      .sort(
        (a, b) =>
          b.points - a.points ||
          b.rawNetRunRate - a.rawNetRunRate ||
          a.teamName.localeCompare(b.teamName)
      )
      .map((team, index) => {
        const { rawNetRunRate, ...publicTeam } = team;

        return {
          position: index + 1,
          ...publicTeam,
        };
      });

    return {
      groupName,
      standings: groupStandings,
    };
  });

  return {
    tournament: {
      id: tournament.id,
      name: tournament.name,
      seasonName: tournament.season_name,
      oversPerInnings: tournament.overs_per_innings,
    },
    groups,
  };
};

const clearTournamentKnockoutAssignmentsAfterUndo = async (
  matchId,
  client = pool
) => {
  // Find the tournament and match type first.
  const sourceResult = await client.query(
    `
      SELECT id, tournament_id, match_type
      FROM matches
      WHERE id = $1
    `,
    [matchId]
  );

  if (sourceResult.rowCount === 0) {
    throw new Error("The match being undone was not found.");
  }

  const sourceMatch = sourceResult.rows[0];

  // Only league and semi-final results affect downstream fixtures.
  let downstreamMatchNumbers = [];

  if (sourceMatch.match_type === "league") {
    downstreamMatchNumbers = [25, 26, 27];
  } else if (sourceMatch.match_type === "semi_final") {
    downstreamMatchNumbers = [27];
  } else {
    return {
      cleared: false,
      reason: "This match has no downstream knockout assignments.",
    };
  }

  // Use the same tournament-level lock as knockout synchronization.
  await client.query(
    `
      SELECT pg_advisory_xact_lock(
        hashtext('bccuc-knockout:' || $1::text),
        0
      )
    `,
    [sourceMatch.tournament_id]
  );

  // Lock affected downstream fixtures in a consistent order.
  const downstreamResult = await client.query(
    `
      SELECT id, match_number, status
      FROM matches
      WHERE tournament_id = $1
        AND match_number = ANY($2::int[])
      ORDER BY match_number
      FOR UPDATE
    `,
    [sourceMatch.tournament_id, downstreamMatchNumbers]
  );

  if (downstreamResult.rowCount !== downstreamMatchNumbers.length) {
    throw new Error(
      "One or more downstream knockout fixtures are missing. Undo was cancelled."
    );
  }

  const downstreamMatches = downstreamResult.rows;
  const downstreamIds = downstreamMatches.map((match) => match.id);

  // Never remove teams from a fixture that has started or has innings.
  const inningsResult = await client.query(
    `
      SELECT DISTINCT match_id
      FROM innings
      WHERE match_id = ANY($1::uuid[])
    `,
    [downstreamIds]
  );

  if (
    inningsResult.rowCount > 0 ||
    downstreamMatches.some((match) => match.status !== "scheduled")
  ) {
    throw new Error(
      "A downstream knockout match has already started or finished. Undo was cancelled to protect its data."
    );
  }

  // Remove automatically populated squads before removing team assignments.
  await client.query(
    `
      DELETE FROM match_players
      WHERE match_id = ANY($1::uuid[])
    `,
    [downstreamIds]
  );

  await client.query(
    `
      DELETE FROM match_teams
      WHERE match_id = ANY($1::uuid[])
    `,
    [downstreamIds]
  );

  return {
    cleared: true,
    matchNumbers: downstreamMatchNumbers,
  };
};

const syncTournamentKnockoutFixtures = async (identifier, client = pool) => {
  const tournamentResult = await client.query(
    `SELECT id, name
     FROM tournaments
     WHERE id::text = $1
     LIMIT 1`,
    [identifier]
  );

  if (tournamentResult.rows.length === 0) {
    return null;
  }

  const tournamentId = tournamentResult.rows[0].id;

  // Serialize knockout synchronization for this tournament.
  // Concurrent match completions recheck league progress one at a time.
  await client.query(
    `
      SELECT pg_advisory_xact_lock(
        hashtext('bccuc-knockout:' || $1::text),
        0
      )
    `,
    [tournamentId]
  );

  // Only synchronize tournaments with the expected knockout fixtures.
  const fixturesResult = await client.query(
    `SELECT id, match_number, match_type, status, winner_team_id
     FROM matches
     WHERE tournament_id = $1
       AND match_number IN (25, 26, 27)
     ORDER BY match_number`,
    [tournamentId]
  );

  if (fixturesResult.rows.length !== 3) {
    return {
      synchronized: false,
      reason: "Expected knockout fixtures 25, 26 and 27 were not found.",
    };
  }

  const fixtures = new Map(
    fixturesResult.rows.map((fixture) => [
      Number(fixture.match_number),
      fixture,
    ])
  );

  const expectedFixtureTypes = {
    25: "semi_final",
    26: "semi_final",
    27: "final",
  };

  for (const [matchNumber, expectedType] of Object.entries(
    expectedFixtureTypes
  )) {
    const fixture = fixtures.get(Number(matchNumber));

    if (!fixture || fixture.match_type !== expectedType) {
      throw new Error(
        `Knockout fixture ${matchNumber} must have match type "${expectedType}".`
      );
    }
  }

  // Do not overwrite knockout fixtures that have already started.
  const leagueProgress = await client.query(
    `SELECT
       COUNT(*)::int AS total,
       COUNT(*) FILTER (
         WHERE status = 'completed'
       )::int AS completed
     FROM matches
     WHERE tournament_id = $1
       AND match_type = 'league'`,
    [tournamentId]
  );

  const { total, completed } = leagueProgress.rows[0];

  if (total !== 24 || completed !== 24) {
    return {
      synchronized: false,
      reason: "All 24 league matches must be completed first.",
    };
  }

  // Calculate group standings using the existing standings service.
  const standings = await getTournamentStandings(tournamentId, client);

  const groupA = standings.groups.find(
    (group) => group.groupName === "Group A"
  );

  const groupB = standings.groups.find(
    (group) => group.groupName === "Group B"
  );

  if (
    !groupA ||
    !groupB ||
    groupA.standings.length !== 4 ||
    groupB.standings.length !== 4
  ) {
    throw new Error("Valid Group A and Group B standings are required.");
  }

  const semiFinal1 = fixtures.get(25);
  const semiFinal2 = fixtures.get(26);
  const final = fixtures.get(27);

  const semiFinal1Teams = [
    groupA.standings[0].teamId,
    groupB.standings[1].teamId,
  ];

  const semiFinal2Teams = [
    groupB.standings[0].teamId,
    groupA.standings[1].teamId,
  ];

  const syncFixtureTeams = async (match, teamIds) => {
    if (match.status !== "scheduled") {
      return;
    }

    const existing = await client.query(
      `SELECT team_id, team_role
       FROM match_teams
       WHERE match_id = $1`,
      [match.id]
    );

    const existingIds = existing.rows
      .map((row) => row.team_id)
      .sort();

    const expectedIds = [...teamIds].sort();

    if (
      existingIds.length === expectedIds.length &&
      existingIds.every((id, index) => id === expectedIds[index])
    ) {
      return;
    }

    if (existingIds.length > 0) {
      throw new Error(
        `Knockout match ${match.match_number} already has different teams. Manual review is required.`
      );
    }

    await client.query(
      `INSERT INTO match_teams (match_id, team_id, team_role)
       VALUES
         ($1, $2, 'home'),
         ($1, $3, 'away')`,
      [match.id, teamIds[0], teamIds[1]]
    );
  };

  await syncFixtureTeams(semiFinal1, semiFinal1Teams);
  await syncFixtureTeams(semiFinal2, semiFinal2Teams);

  // The final can only be populated after both semi-finals are completed.
  if (
    semiFinal1.status === "completed" &&
    semiFinal2.status === "completed" &&
    semiFinal1.winner_team_id &&
    semiFinal2.winner_team_id
  ) {
    await syncFixtureTeams(final, [
      semiFinal1.winner_team_id,
      semiFinal2.winner_team_id,
    ]);
  }

  return {
    synchronized: true,
    semiFinals: {
      match25: semiFinal1Teams,
      match26: semiFinal2Teams,
    },
    finalReady:
      semiFinal1.status === "completed" &&
      semiFinal2.status === "completed",
  };
};

module.exports = {
  getTournaments,
  getTournamentByIdentifier,
  getTournamentStandings,
  syncTournamentKnockoutFixtures,
  clearTournamentKnockoutAssignmentsAfterUndo,
};