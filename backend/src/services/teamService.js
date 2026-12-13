const { pool } = require("../config/db");

const getTeamQuery = `
  SELECT
    t.id,
    t.name,
    t.short_name,
    t.description,
    t.logo_url,

    CASE
      WHEN captain.id IS NULL THEN NULL
      ELSE jsonb_build_object(
        'id', captain.id,
        'slug', captain.slug,
        'full_name', captain.full_name,
        'display_name', captain.display_name,
        'role', captain.role,
        'profile_image_url', captain.profile_image_url,
        'jersey_number', captain.jersey_number
      )
    END AS captain,

    COALESCE(
      jsonb_agg(
        DISTINCT jsonb_build_object(
          'id', p.id,
          'slug', p.slug,
          'full_name', p.full_name,
          'display_name', p.display_name,
          'role', p.role,
          'profile_image_url', p.profile_image_url,
          'jersey_number', p.jersey_number
        )
      ) FILTER (WHERE p.id IS NOT NULL),
      '[]'::jsonb
    ) AS players

  FROM teams t

  LEFT JOIN players captain
    ON captain.id = t.captain_player_id

  LEFT JOIN players p
    ON p.team_id = t.id
    AND p.is_active = TRUE

  WHERE t.is_active = TRUE
`;

const getTeams = async () => {
  const result = await pool.query(
    `
      ${getTeamQuery}
      GROUP BY t.id, captain.id
      ORDER BY t.name ASC
    `
  );

  return result.rows;
};

const getTeamByIdentifier = async (teamId) => {
  const result = await pool.query(
    `
      ${getTeamQuery}
        AND t.id::text = $1
      GROUP BY t.id, captain.id
      LIMIT 1
    `,
    [teamId]
  );

  return result.rows[0] || null;
};

module.exports = {
  getTeams,
  getTeamByIdentifier,
};