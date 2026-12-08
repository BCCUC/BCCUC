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

module.exports = {
  getTournaments,
  getTournamentByIdentifier,
};