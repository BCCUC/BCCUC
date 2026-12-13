const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { pool } = require("../config/db");

const REFRESH_TOKEN_DAYS = 30;
const REFRESH_COOKIE_NAME = "bccuc_refresh_token";

const normalizeLoginName = (value) => {
  return value.trim().toLowerCase();
};

const hashRefreshToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

const createAccessToken = (member) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured.");
  }

  return jwt.sign(
    { role: member.role },
    process.env.JWT_SECRET,
    {
      subject: member.id,
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    }
  );
};

const setRefreshCookie = (res, token) => {
  const secure = process.env.COOKIE_SECURE === "true";

  const cookieParts = [
    `${REFRESH_COOKIE_NAME}=${token}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/api/auth",
    `Max-Age=${REFRESH_TOKEN_DAYS * 24 * 60 * 60}`,
  ];

  if (secure) {
    cookieParts.push("Secure");
  }

  res.append("Set-Cookie", cookieParts.join("; "));
};

const clearRefreshCookie = (res) => {
  const secure = process.env.COOKIE_SECURE === "true";

  const cookieParts = [
    `${REFRESH_COOKIE_NAME}=`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/api/auth",
    "Max-Age=0",
  ];

  if (secure) {
    cookieParts.push("Secure");
  }

  res.append("Set-Cookie", cookieParts.join("; "));
};

const getRefreshTokenFromRequest = (req) => {
  const cookieHeader = req.headers.cookie || "";

  const cookies = cookieHeader.split(";");

  for (const cookie of cookies) {
    const separatorIndex = cookie.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const name = cookie.slice(0, separatorIndex).trim();
    const value = cookie.slice(separatorIndex + 1).trim();

    if (name === REFRESH_COOKIE_NAME) {
      return value;
    }
  }

  return null;
};

// POST /api/auth/register
// Anyone can submit their name. The account remains pending.
const register = async (req, res) => {
  const fullName =
    typeof req.body.fullName === "string"
      ? req.body.fullName.trim()
      : "";

  if (!fullName || fullName.length < 2 || fullName.length > 150) {
    return res.status(400).json({
      success: false,
      message: "Please provide a name between 2 and 150 characters.",
    });
  }

  const existing = await pool.query(
    `SELECT id, status
     FROM members
     WHERE LOWER(TRIM(full_name)) = LOWER($1)
       AND status IN ('pending', 'approved', 'suspended')
     LIMIT 1`,
    [fullName]
  );

  if (existing.rows.length > 0) {
    return res.status(409).json({
      success: false,
      message:
        "An application or account with this name already exists. Please contact an administrator.",
    });
  }

  const result = await pool.query(
    `INSERT INTO members (full_name)
     VALUES ($1)
     RETURNING id, full_name, status, created_at`,
    [fullName]
  );

  return res.status(201).json({
    success: true,
    message:
      "Registration request submitted. Your account will be available after administrator approval.",
    member: result.rows[0],
  });
};

// POST /api/auth/login
const login = async (req, res) => {
  const loginName =
    typeof req.body.loginName === "string"
      ? normalizeLoginName(req.body.loginName)
      : "";

  const password =
    typeof req.body.password === "string"
      ? req.body.password
      : "";

  if (!loginName || !password) {
    return res.status(400).json({
      success: false,
      message: "Login name and password are required.",
    });
  }

  if (Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({
      success: false,
      message: "Password must not exceed 72 UTF-8 bytes.",
    });
  }

  const result = await pool.query(
    `SELECT id, full_name, login_name, password_hash, role, status
     FROM members
     WHERE LOWER(login_name) = $1
     LIMIT 1`,
    [loginName]
  );

  if (result.rows.length === 0) {
    return res.status(401).json({
      success: false,
      message: "Invalid login name or password.",
    });
  }

  const member = result.rows[0];

  if (member.status !== "approved" || !member.password_hash) {
    return res.status(403).json({
      success: false,
      message: "Your account has not been approved for login.",
    });
  }

  const passwordMatches = await bcrypt.compare(
    password,
    member.password_hash
  );

  if (!passwordMatches) {
    return res.status(401).json({
      success: false,
      message: "Invalid login name or password.",
    });
  }

  const refreshToken = crypto.randomBytes(48).toString("base64url");
  const refreshTokenHash = hashRefreshToken(refreshToken);

  await pool.query(
    `INSERT INTO member_sessions (
       member_id,
       refresh_token_hash,
       expires_at
     )
     VALUES (
       $1,
       $2,
       NOW() + ($3 * INTERVAL '1 day')
     )`,
    [member.id, refreshTokenHash, REFRESH_TOKEN_DAYS]
  );

  await pool.query(
    `UPDATE members
     SET last_login_at = NOW(),
         updated_at = NOW()
     WHERE id = $1`,
    [member.id]
  );

  const accessToken = createAccessToken(member);

  setRefreshCookie(res, refreshToken);

  return res.status(200).json({
    success: true,
    message: "Login successful.",
    accessToken,
    member: {
      id: member.id,
      fullName: member.full_name,
      loginName: member.login_name,
      role: member.role,
      status: member.status,
    },
  });
};

// POST /api/auth/refresh
// Rotates the refresh token on every successful refresh.
const refresh = async (req, res) => {
  const oldRefreshToken = getRefreshTokenFromRequest(req);

  if (!oldRefreshToken) {
    clearRefreshCookie(res);

    return res.status(401).json({
      success: false,
      message: "Refresh session not found. Please log in again.",
    });
  }

  const oldHash = hashRefreshToken(oldRefreshToken);

  const result = await pool.query(
    `SELECT
       ms.id AS session_id,
       ms.member_id,
       m.full_name,
       m.login_name,
       m.role,
       m.status
     FROM member_sessions ms
     INNER JOIN members m ON m.id = ms.member_id
     WHERE ms.refresh_token_hash = $1
       AND ms.revoked_at IS NULL
       AND ms.expires_at > NOW()
     LIMIT 1`,
    [oldHash]
  );

  if (
    result.rows.length === 0 ||
    result.rows[0].status !== "approved"
  ) {
    clearRefreshCookie(res);

    return res.status(401).json({
      success: false,
      message: "Your session is invalid or expired. Please log in again.",
    });
  }

  const session = result.rows[0];

  const newRefreshToken = crypto.randomBytes(48).toString("base64url");
  const newHash = hashRefreshToken(newRefreshToken);

  const rotation = await pool.query(
    `UPDATE member_sessions
     SET refresh_token_hash = $1,
         expires_at = NOW() + ($2 * INTERVAL '1 day')
     WHERE id = $3
       AND refresh_token_hash = $4
       AND revoked_at IS NULL
       AND expires_at > NOW()
     RETURNING id`,
    [
      newHash,
      REFRESH_TOKEN_DAYS,
      session.session_id,
      oldHash,
    ]
  );

  if (rotation.rows.length === 0) {
    clearRefreshCookie(res);

    return res.status(401).json({
      success: false,
      message: "This session has already been refreshed or revoked.",
    });
  }

  const member = {
    id: session.member_id,
    role: session.role,
    member: {
      id: session.member_id,
      fullName: session.full_name,
      loginName: session.login_name,
      role: session.role,
      status: session.status,
    },
  };

  const accessToken = createAccessToken(member);

  setRefreshCookie(res, newRefreshToken);

  return res.status(200).json({
    success: true,
    accessToken,
    member: {
      id: session.member_id,
      fullName: session.full_name,
      loginName: session.login_name,
      role: session.role,
      status: session.status,
    },
  });
};

// POST /api/auth/logout
const logout = async (req, res) => {
  const refreshToken = getRefreshTokenFromRequest(req);

  if (refreshToken) {
    const refreshTokenHash = hashRefreshToken(refreshToken);

    await pool.query(
      `UPDATE member_sessions
       SET revoked_at = COALESCE(revoked_at, NOW())
       WHERE refresh_token_hash = $1`,
      [refreshTokenHash]
    );
  }

  clearRefreshCookie(res);

  return res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
};

// GET /api/auth/me
const getCurrentMember = async (req, res) => {
  return res.status(200).json({
    success: true,
    member: {
      id: req.member.id,
      fullName: req.member.full_name,
      loginName: req.member.login_name,
      role: req.member.role,
    },
  });
};

// GET /api/auth/admin/members
const getMembers = async (req, res) => {
  const allowedStatuses = [
    "pending",
    "approved",
    "rejected",
    "suspended",
  ];

  const requestedStatus = req.query.status || "pending";

  if (!allowedStatuses.includes(requestedStatus)) {
    return res.status(400).json({
      success: false,
      message: "Invalid member status filter.",
    });
  }

  const result = await pool.query(
    `SELECT
       id,
       full_name,
       login_name,
       role,
       status,
       approved_by,
       approved_at,
       last_login_at,
       created_at
     FROM members
     WHERE status = $1
     ORDER BY created_at DESC`,
    [requestedStatus]
  );

  return res.status(200).json({
    success: true,
    count: result.rows.length,
    members: result.rows,
  });
};

// PATCH /api/auth/admin/members/:memberId/approve
// The administrator assigns login name and initial password.
const approveMember = async (req, res) => {
  const { memberId } = req.params;

  const loginName =
    typeof req.body.loginName === "string"
      ? normalizeLoginName(req.body.loginName)
      : "";

  const password =
    typeof req.body.password === "string"
      ? req.body.password
      : "";

  if (!/^[a-z0-9._-]{3,50}$/.test(loginName)) {
    return res.status(400).json({
      success: false,
      message:
        "Login name must be 3-50 characters and may contain lowercase letters, numbers, dots, underscores and hyphens.",
    });
  }

  if (
    !password.trim() ||
    password.length < 12 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Password must contain non-space characters, be at least 12 characters, and no more than 72 UTF-8 bytes.",
    });
  }

  const memberResult = await pool.query(
    `SELECT id, full_name, status
     FROM members
     WHERE id = $1
     LIMIT 1`,
    [memberId]
  );

  if (memberResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: "Member application not found.",
    });
  }

  if (memberResult.rows[0].status !== "pending") {
    return res.status(409).json({
      success: false,
      message: "Only pending applications can be approved.",
    });
  }

  const duplicate = await pool.query(
    `SELECT id
     FROM members
     WHERE LOWER(login_name) = $1
       AND id <> $2
     LIMIT 1`,
    [loginName, memberId]
  );

  if (duplicate.rows.length > 0) {
    return res.status(409).json({
      success: false,
      message: "This login name is already assigned to another member.",
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const result = await pool.query(
    `UPDATE members
     SET login_name = $1,
         password_hash = $2,
         status = 'approved',
         approved_by = $3,
         approved_at = NOW(),
         updated_at = NOW()
     WHERE id = $4
       AND status = 'pending'
     RETURNING id, full_name, login_name, role, status, approved_at`,
    [loginName, passwordHash, req.member.id, memberId]
  );

  if (result.rows.length === 0) {
    return res.status(409).json({
      success: false,
      message: "This application was changed before approval completed.",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Member approved and login credentials assigned.",
    member: result.rows[0],
  });
};

// PATCH /api/auth/admin/members/:memberId/reject
const rejectMember = async (req, res) => {
  const { memberId } = req.params;

  const result = await pool.query(
    `UPDATE members
     SET status = 'rejected',
         updated_at = NOW()
     WHERE id = $1
       AND status = 'pending'
     RETURNING id, full_name, status`,
    [memberId]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: "Pending member application not found.",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Member application rejected.",
    member: result.rows[0],
  });
};

module.exports = {
  register,
  login,
  refresh,
  logout,
  getCurrentMember,
  getMembers,
  approveMember,
  rejectMember,
};