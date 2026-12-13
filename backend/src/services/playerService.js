const { pool } = require("../config/db");

const ACTIVE_MATCH_STATUSES = ["in_progress", "completed"];

const TOURNAMENT_AWARD_TYPES = [
  "player_of_series",
  "best_batter",
  "best_bowler",
];

const getPlayers = async ({
  search = "",
  role = "",
  teamId = "",
  page = 1,
  limit = 20,
} = {}) => {
  const safePage = Math.max(Number.parseInt(page, 10) || 1, 1);
  const safeLimit = Math.min(
    Math.max(Number.parseInt(limit, 10) || 20, 1),
    100
  );
  const offset = (safePage - 1) * safeLimit;

  const values = [];
  const conditions = ["p.is_active = TRUE"];

  if (search.trim()) {
    values.push(`%${search.trim()}%`);
    conditions.push(
      `(p.full_name ILIKE $${values.length}
        OR p.display_name ILIKE $${values.length}
        OR p.slug ILIKE $${values.length})`
    );
  }

  if (role.trim()) {
    values.push(role.trim());
    conditions.push(`p.role = $${values.length}`);
  }

  if (teamId.trim()) {
    values.push(teamId.trim());
    conditions.push(`p.team_id = $${values.length}`);
  }

  const whereClause = conditions.join(" AND ");

  const countResult = await pool.query(
    `
      SELECT COUNT(*)::int AS total
      FROM players p
      WHERE ${whereClause}
    `,
    values
  );

  const dataValues = [...values, safeLimit, offset];

  const playersResult = await pool.query(
    `
      SELECT
        p.id,
        p.slug,
        p.full_name,
        p.display_name,
        p.role,
        p.team_id,
        t.name AS team_name,
        t.short_name AS team_short_name,
        p.profile_image_url,
        p.jersey_number
      FROM players p
      LEFT JOIN teams t ON t.id = p.team_id
      WHERE ${whereClause}
      ORDER BY p.full_name ASC
      LIMIT $${dataValues.length - 1}
      OFFSET $${dataValues.length}
    `,
    dataValues
  );

  const total = countResult.rows[0].total;

  return {
    players: playersResult.rows,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
};

const getPlayerByIdentifier = async (identifier) => {
  const result = await pool.query(
    `
      SELECT
        p.id,
        p.slug,
        p.full_name,
        p.display_name,
        p.role,
        p.team_id,
        t.name AS team_name,
        t.short_name AS team_short_name,
        p.profile_image_url,
        p.date_of_birth,
        p.jersey_number,
        p.is_active,
        p.created_at
      FROM players p
      LEFT JOIN teams t ON t.id = p.team_id
      WHERE (p.id::text = $1 OR p.slug = $1)
        AND p.is_active = TRUE
      LIMIT 1
    `,
    [identifier]
  );

  return result.rows[0] || null;
};

const getPerformanceStats = async (
  playerId,
  grouping = "career"
) => {
  const groupings = {
    career: {
      select: "",
      groupBy: "",
      orderBy: "",
      key: () => "career",
    },
    tournament: {
      select: `
        t.id AS tournament_id,
        t.name AS tournament_name,
        t.season_name,
        t.match_format,
      `,
      groupBy: "t.id, t.name, t.season_name, t.match_format",
      orderBy: "ORDER BY t.season_name DESC, t.name ASC",
      key: (row) => String(row.tournament_id),
    },
    season: {
      select: "t.season_name,",
      groupBy: "t.season_name",
      orderBy: "ORDER BY t.season_name DESC",
      key: (row) => String(row.season_name),
    },
  };

  const selectedGrouping = groupings[grouping];

  if (!selectedGrouping) {
    throw new Error("Invalid performance grouping.");
  }

  // Count appearances from match_players, not performance rows.
  const appearancesResult = await pool.query(
    `
      SELECT
        ${selectedGrouping.select}
        COUNT(DISTINCT m.id)::int AS matches
      FROM match_players mp
      INNER JOIN matches m
        ON m.id = mp.match_id
      INNER JOIN tournaments t
        ON t.id = m.tournament_id
      WHERE mp.player_id = $1
        AND m.status = ANY($2::varchar[])
      ${
        selectedGrouping.groupBy
          ? `GROUP BY ${selectedGrouping.groupBy}`
          : ""
      }
      ${selectedGrouping.orderBy}
    `,
    [playerId, ACTIVE_MATCH_STATUSES]
  );

  // Aggregate batting and bowling figures independently of appearances.
  const performanceResult = await pool.query(
    `
      SELECT
        ${selectedGrouping.select}

        COUNT(*) FILTER (
          WHERE mps.did_bat = TRUE
        )::int AS batting_innings,

        COALESCE(
          SUM(mps.runs_scored) FILTER (
            WHERE mps.did_bat = TRUE
          ), 0
        )::int AS runs,

        COALESCE(
          SUM(mps.balls_faced) FILTER (
            WHERE mps.did_bat = TRUE
          ), 0
        )::int AS balls_faced,

        COALESCE(
          SUM(mps.fours) FILTER (
            WHERE mps.did_bat = TRUE
          ), 0
        )::int AS fours,

        COALESCE(
          SUM(mps.sixes) FILTER (
            WHERE mps.did_bat = TRUE
          ), 0
        )::int AS sixes,

        COALESCE(MAX(mps.runs_scored) FILTER (
          WHERE mps.did_bat = TRUE
        ), 0)::int AS highest_score,

        COUNT(*) FILTER (
          WHERE mps.did_bat = TRUE
            AND mps.runs_scored >= 50
            AND mps.runs_scored < 100
        )::int AS fifties,

        COUNT(*) FILTER (
          WHERE mps.did_bat = TRUE
            AND mps.runs_scored >= 100
        )::int AS hundreds,

        COUNT(*) FILTER (
          WHERE mps.did_bat = TRUE
            AND mps.dismissal_type IS NOT NULL
            AND mps.dismissal_type <> 'retired_hurt'
        )::int AS dismissals,

        COUNT(*) FILTER (
          WHERE mps.did_bowl = TRUE
        )::int AS bowling_innings,

        COALESCE(
          SUM(mps.bowling_legal_balls) FILTER (
            WHERE mps.did_bowl = TRUE
          ), 0
        )::int AS bowling_legal_balls,

        COALESCE(
          SUM(mps.maidens) FILTER (
            WHERE mps.did_bowl = TRUE
          ), 0
        )::int AS maidens,

        COALESCE(
          SUM(mps.runs_conceded) FILTER (
            WHERE mps.did_bowl = TRUE
          ), 0
        )::int AS runs_conceded,

        COALESCE(
          SUM(mps.wickets_taken) FILTER (
            WHERE mps.did_bowl = TRUE
          ), 0
        )::int AS wickets,

        (
          ARRAY_AGG(
            jsonb_build_object(
              'wickets', mps.wickets_taken,
              'runsConceded', mps.runs_conceded
            )
            ORDER BY
              mps.wickets_taken DESC,
              mps.runs_conceded ASC
          ) FILTER (
            WHERE mps.did_bowl = TRUE
          )
        )[1] AS best_bowling

      FROM match_player_stats mps
      INNER JOIN innings i
        ON i.id = mps.innings_id
      INNER JOIN matches m
        ON m.id = i.match_id
      INNER JOIN tournaments t
        ON t.id = m.tournament_id

      WHERE mps.player_id = $1
        AND m.status = ANY($2::varchar[])
        AND i.innings_type = 'regular'

      ${
        selectedGrouping.groupBy
          ? `GROUP BY ${selectedGrouping.groupBy}`
          : ""
      }
      ${selectedGrouping.orderBy}
    `,
    [playerId, ACTIVE_MATCH_STATUSES]
  );

  const performanceByKey = new Map();

  for (const row of performanceResult.rows) {
    performanceByKey.set(
      selectedGrouping.key(row),
      row
    );
  }

  return appearancesResult.rows.map((appearance) => {
    const key = selectedGrouping.key(appearance);
    const stats = performanceByKey.get(key) || {};

    const runs = Number(stats.runs || 0);
    const balls = Number(stats.balls_faced || 0);
    const dismissals = Number(stats.dismissals || 0);
    const bowlingBalls = Number(stats.bowling_legal_balls || 0);
    const bowlingRuns = Number(stats.runs_conceded || 0);
    const wickets = Number(stats.wickets || 0);

    return {
      ...appearance,
      ...stats,

      matches: Number(appearance.matches),

      batting_innings: Number(stats.batting_innings || 0),
      runs,
      balls_faced: balls,
      fours: Number(stats.fours || 0),
      sixes: Number(stats.sixes || 0),
      highest_score: Number(stats.highest_score || 0),
      fifties: Number(stats.fifties || 0),
      hundreds: Number(stats.hundreds || 0),
      dismissals,

      batting_average:
        dismissals > 0
          ? Number((runs / dismissals).toFixed(2))
          : null,

      strike_rate:
        balls > 0
          ? Number(((runs * 100) / balls).toFixed(2))
          : null,

      bowling_innings: Number(stats.bowling_innings || 0),
      bowling_legal_balls: bowlingBalls,
      bowling_overs: `${Math.floor(bowlingBalls / 6)}.${
        bowlingBalls % 6
      }`,
      maidens: Number(stats.maidens || 0),
      runs_conceded: bowlingRuns,
      wickets,

      bowling_average:
        wickets > 0
          ? Number((bowlingRuns / wickets).toFixed(2))
          : null,

      economy:
        bowlingBalls > 0
          ? Number(
              ((bowlingRuns * 6) / bowlingBalls).toFixed(2)
            )
          : null,

      best_bowling: stats.best_bowling || null,
    };
  });
};

const getPlayerAwardStats = async (playerId) => {
  const result = await pool.query(
    `
      WITH award_records AS (
        SELECT
          ma.player_id,
          ma.award_type,
          m.tournament_id,
          'match'::text AS award_scope
        FROM match_awards ma
        INNER JOIN matches m
          ON m.id = ma.match_id
        WHERE ma.player_id = $1
          AND m.status = ANY($2::varchar[])
          AND ma.award_type = 'player_of_match'

        UNION ALL

        SELECT
          ta.player_id,
          ta.award_type,
          ta.tournament_id,
          'tournament'::text AS award_scope
        FROM tournament_awards ta
        WHERE ta.player_id = $1
          AND ta.award_type = ANY($3::varchar[])
      )
      SELECT
        COUNT(*) FILTER (
          WHERE award_type = 'player_of_match'
        )::int AS player_of_match,

        COUNT(*) FILTER (
          WHERE award_type = 'player_of_series'
        )::int AS player_of_series,

        COUNT(*) FILTER (
          WHERE award_type = 'best_batter'
        )::int AS best_batsman,

        COUNT(*) FILTER (
          WHERE award_type = 'best_bowler'
        )::int AS best_bowler

      FROM award_records
    `,
    [
      playerId,
      ACTIVE_MATCH_STATUSES,
      TOURNAMENT_AWARD_TYPES,
    ]
  );

  return result.rows[0];
};

const getPlayerAwardBreakdown = async (playerId) => {
  const result = await pool.query(
    `
      WITH award_records AS (
        SELECT
          ma.player_id,
          ma.award_type,
          m.tournament_id
        FROM match_awards ma
        INNER JOIN matches m
          ON m.id = ma.match_id
        WHERE ma.player_id = $1
          AND m.status = ANY($2::varchar[])
          AND ma.award_type = 'player_of_match'

        UNION ALL

        SELECT
          ta.player_id,
          ta.award_type,
          ta.tournament_id
        FROM tournament_awards ta
        WHERE ta.player_id = $1
          AND ta.award_type = ANY($3::varchar[])
      )
      SELECT
        t.id AS tournament_id,
        t.name AS tournament_name,
        t.season_name,

        COUNT(*) FILTER (
          WHERE ar.award_type = 'player_of_match'
        )::int AS player_of_match,

        COUNT(*) FILTER (
          WHERE ar.award_type = 'player_of_series'
        )::int AS player_of_series,

        COUNT(*) FILTER (
          WHERE ar.award_type = 'best_batter'
        )::int AS best_batsman,

        COUNT(*) FILTER (
          WHERE ar.award_type = 'best_bowler'
        )::int AS best_bowler

      FROM award_records ar
      INNER JOIN tournaments t
        ON t.id = ar.tournament_id

      GROUP BY t.id, t.name, t.season_name
      ORDER BY t.season_name DESC, t.name ASC
    `,
    [
      playerId,
      ACTIVE_MATCH_STATUSES,
      TOURNAMENT_AWARD_TYPES,
    ]
  );

  return result.rows;
};

const getPlayerProfile = async (identifier) => {
  const player = await getPlayerByIdentifier(identifier);

  if (!player) {
    return null;
  }

  const [
    career,
    tournaments,
    seasons,
    awards,
    awardBreakdown,
  ] = await Promise.all([
    getPerformanceStats(player.id, "career"),
    getPerformanceStats(player.id, "tournament"),
    getPerformanceStats(player.id, "season"),
    getPlayerAwardStats(player.id),
    getPlayerAwardBreakdown(player.id),
  ]);

  return {
    player,
    career: career[0] || null,
    tournaments,
    seasons,
    awards,
    awardBreakdown,
  };
};

const getSeasonRankings = async (season = "") => {
const result = await pool.query(
  `
    SELECT
      p.id AS player_id,
      p.slug,
      p.full_name,
      p.display_name,
      p.team_id,
      t.name AS team_name,
      t.short_name AS team_short_name,

      COUNT(*) FILTER (
        WHERE mps.did_bat = TRUE
      )::int AS batting_innings,

      COALESCE(
        SUM(mps.runs_scored) FILTER (
          WHERE mps.did_bat = TRUE
        ), 0
      )::int AS runs,

      COALESCE(
        SUM(mps.balls_faced) FILTER (
          WHERE mps.did_bat = TRUE
        ), 0
      )::int AS balls_faced,

      COALESCE(
        SUM(mps.fours) FILTER (
          WHERE mps.did_bat = TRUE
        ), 0
      )::int AS fours,

      COALESCE(
        SUM(mps.sixes) FILTER (
          WHERE mps.did_bat = TRUE
        ), 0
      )::int AS sixes,

      COUNT(*) FILTER (
        WHERE mps.did_bowl = TRUE
      )::int AS bowling_innings,

      COALESCE(
        SUM(mps.bowling_legal_balls) FILTER (
          WHERE mps.did_bowl = TRUE
        ), 0
      )::int AS bowling_legal_balls,

      COALESCE(
        SUM(mps.runs_conceded) FILTER (
          WHERE mps.did_bowl = TRUE
        ), 0
      )::int AS runs_conceded,

      COALESCE(
        SUM(mps.wickets_taken) FILTER (
          WHERE mps.did_bowl = TRUE
        ), 0
      )::int AS wickets,

      COUNT(DISTINCT m.id)::int AS matches

    FROM match_player_stats mps

    INNER JOIN innings i
      ON i.id = mps.innings_id

    INNER JOIN matches m
      ON m.id = i.match_id

    INNER JOIN tournaments tr
      ON tr.id = m.tournament_id

    INNER JOIN players p
      ON p.id = mps.player_id

    LEFT JOIN teams t
      ON t.id = p.team_id

    WHERE m.status = 'completed'
  AND i.innings_type = 'regular'
  AND (
    $1 = ''
    OR tr.season_year = $1::int
  )

    GROUP BY
      p.id,
      p.slug,
      p.full_name,
      p.display_name,
      p.team_id,
      t.name,
      t.short_name
  `,
  [season.trim()]
);

  const players = result.rows.map((row) => {
    const runs = Number(row.runs);
    const ballsFaced = Number(row.balls_faced);
    const dismissals = Number(row.dismissals);
    const wickets = Number(row.wickets);
    const bowlingBalls = Number(row.bowling_legal_balls);
    const runsConceded = Number(row.runs_conceded);

    return {
      id: row.player_id,
      slug: row.slug,
      name: row.display_name || row.full_name,
      teamId: row.team_id,
      teamName: row.team_name,
      teamShortName: row.team_short_name,
      matches: Number(row.matches),

      batting: {
        innings: Number(row.batting_innings),
        runs,
        ballsFaced,
        fours: Number(row.fours),
        sixes: Number(row.sixes),
        dismissals,
        average:
          dismissals > 0
            ? Number((runs / dismissals).toFixed(2))
            : null,
        strikeRate:
          ballsFaced > 0
            ? Number(((runs * 100) / ballsFaced).toFixed(2))
            : null,
      },

      bowling: {
        innings: Number(row.bowling_innings),
        wickets,
        legalBalls: bowlingBalls,
        overs: `${Math.floor(bowlingBalls / 6)}.${bowlingBalls % 6}`,
        runsConceded,
        average:
          wickets > 0
            ? Number((runsConceded / wickets).toFixed(2))
            : null,
        economy:
          bowlingBalls > 0
            ? Number(((runsConceded * 6) / bowlingBalls).toFixed(2))
            : null,
      },
    };
  });

  const batsmen = players
    .filter((player) => player.batting.runs > 0)
    .sort(
      (a, b) =>
        b.batting.runs - a.batting.runs ||
        a.name.localeCompare(b.name)
    )
    .map((player, index) => ({
      ...player,
      position: index + 1,
    }));

  const bowlers = players
    .filter((player) => player.bowling.wickets > 0)
    .sort(
      (a, b) =>
        b.bowling.wickets - a.bowling.wickets ||
        a.name.localeCompare(b.name)
    )
    .map((player, index) => ({
      ...player,
      position: index + 1,
    }));

  return {
    season: season.trim() || null,
    batsmen,
    bowlers,
  };
};

module.exports = {
  getPlayers,
  getPlayerByIdentifier,
  getPlayerProfile,
  getSeasonRankings,
};