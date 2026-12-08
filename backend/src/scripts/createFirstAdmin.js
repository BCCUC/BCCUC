require("dotenv").config();

const readline = require("readline/promises");
const bcrypt = require("bcryptjs");
const { pool } = require("../config/db");

const normalizeLoginName = (value) => value.trim().toLowerCase();

const askHiddenPassword = (prompt) => {
  return new Promise((resolve, reject) => {
    const input = process.stdin;

    if (!input.isTTY || typeof input.setRawMode !== "function") {
      reject(
        new Error("Run this setup directly in an interactive Windows CMD terminal.")
      );
      return;
    }

    process.stdout.write(prompt);

    let password = "";

    const cleanup = () => {
      input.removeListener("data", onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write("\n");
    };

    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === "\u0003") {
          cleanup();
          reject(new Error("Setup cancelled."));
          return;
        }

        if (char === "\r" || char === "\n") {
          cleanup();
          resolve(password);
          return;
        }

        if (char === "\u007f" || char === "\b") {
          password = password.slice(0, -1);
          continue;
        }

        if (char >= " " && char !== "\u007f") {
          password += char;
        }
      }
    };

    input.setEncoding("utf8");
    input.setRawMode(true);
    input.resume();
    input.on("data", onData);
  });
};

const createFirstAdmin = async () => {
  const terminal = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  let client;

  try {
    console.log("\nBCCUC - FIRST ADMINISTRATOR SETUP\n");

    const fullName = (
      await terminal.question("Administrator full name: ")
    ).trim();

    const loginName = normalizeLoginName(
      await terminal.question("Administrator login name: ")
    );

    terminal.close();

    if (fullName.length < 2 || fullName.length > 150) {
      throw new Error("Name must be between 2 and 150 characters.");
    }

    if (!/^[a-z0-9._-]{3,50}$/.test(loginName)) {
      throw new Error(
        "Login name must be 3-50 characters using lowercase letters, numbers, dots, underscores or hyphens."
      );
    }

    const password = await askHiddenPassword(
      "Administrator password (minimum 12 characters): "
    );

    const confirmation = await askHiddenPassword(
      "Confirm administrator password: "
    );

    if (
      password.length < 12 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      throw new Error(
        "Password must be at least 12 characters and no more than 72 UTF-8 bytes."
      );
    }

    if (password !== confirmation) {
      throw new Error("The passwords do not match.");
    }

    if (!password.trim()) {
      throw new Error("Password cannot contain only spaces.");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    client = await pool.connect();
    await client.query("BEGIN");

    // Prevent two simultaneous setup processes from creating admins.
    await client.query(
      "SELECT pg_advisory_xact_lock(728194620)"
    );

    const existingAdmin = await client.query(
      `SELECT id
       FROM members
       WHERE role = 'admin'
       LIMIT 1`
    );

    if (existingAdmin.rows.length > 0) {
      throw new Error(
        "An administrator already exists. First-admin setup is disabled."
      );
    }

    const existingLogin = await client.query(
      `SELECT id
       FROM members
       WHERE LOWER(login_name) = $1
       LIMIT 1`,
      [loginName]
    );

    if (existingLogin.rows.length > 0) {
      throw new Error("This login name is already in use.");
    }

    const result = await client.query(
      `INSERT INTO members (
         full_name,
         login_name,
         password_hash,
         role,
         status,
         approved_at
       )
       VALUES ($1, $2, $3, 'admin', 'approved', NOW())
       RETURNING id, full_name, login_name, role, status, created_at`,
      [fullName, loginName, passwordHash]
    );

    await client.query("COMMIT");

    console.log("\nAdministrator created successfully!\n");
    console.log({
      id: result.rows[0].id,
      fullName: result.rows[0].full_name,
      loginName: result.rows[0].login_name,
      role: result.rows[0].role,
      status: result.rows[0].status,
    });

    console.log("\nKeep your administrator credentials safe.");
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK");
    }

    throw error;
  } finally {
    terminal.close();
    if (client) {
      client.release();
    }
    await pool.end();
  }
};

createFirstAdmin().catch((error) => {
  console.error("\nAdministrator setup failed:", error.message);
  process.exitCode = 1;
});