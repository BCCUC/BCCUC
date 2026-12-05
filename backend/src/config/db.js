const { Pool } = require("pg");

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing from backend .env");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error.message);
});

const testDatabaseConnection = async () => {
  try {
    const result = await pool.query(`
      SELECT
        NOW() AS current_time,
        current_database() AS database_name,
        version() AS postgres_version
    `);

    console.log("Neon PostgreSQL connected successfully!");
    console.log("Database:", result.rows[0].database_name);
    console.log("Time:", result.rows[0].current_time);

    return result.rows[0];
  } catch (error) {
    console.error("Database connection failed:", error.message);
    throw error;
  }
};

module.exports = {
  pool,
  testDatabaseConnection,
};