const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Provide a test-only JWT secret.
process.env.JWT_SECRET = "bccuc-isolated-test-secret";

// Mock PostgreSQL before loading the authentication modules.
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

const auth = require("../controllers/authController");
const { requireAuth, requireAdmin } = require("../middleware/authMiddleware");

// Restore normal module loading.
Module._load = originalLoad;

const createResponse = () => ({
  statusCode: null,
  body: null,
  headers: [],

  status(code) {
    this.statusCode = code;
    return this;
  },

  json(body) {
    this.body = body;
    return this;
  },

  append(name, value) {
    this.headers.push({ name, value });
    return this;
  },
});

const createRequest = (body = {}, headers = {}) => ({
  body,
  headers,
  params: {},
  query: {},
  member: null,
});

test.beforeEach(() => {
  fakePool.query = async () => ({ rows: [] });
});

// REGISTRATION

test("registration rejects an invalid full name", async () => {
  let queryCalled = false;

  fakePool.query = async () => {
    queryCalled = true;
    return { rows: [] };
  };

  const req = createRequest({ fullName: "A" });
  const res = createResponse();

  await auth.register(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(queryCalled, false);
});

test("registration rejects duplicate applications", async () => {
  fakePool.query = async () => ({
    rows: [{ id: "member-1", status: "pending" }],
  });

  const req = createRequest({ fullName: "Test Member" });
  const res = createResponse();

  await auth.register(req, res);

  assert.equal(res.statusCode, 409);
});

test("registration creates a pending member", async () => {
  let queryCount = 0;

  fakePool.query = async () => {
    queryCount++;

    if (queryCount === 1) {
      return { rows: [] };
    }

    return {
      rows: [{
        id: "test-member-1",
        full_name: "Test Member",
        status: "pending",
      }],
    };
  };

  const req = createRequest({ fullName: "Test Member" });
  const res = createResponse();

  await auth.register(req, res);

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.member.status, "pending");
  assert.equal(queryCount, 2);
});

// LOGIN

test("login rejects passwords exceeding 72 UTF-8 bytes", async () => {
  let queryCalled = false;

  fakePool.query = async () => {
    queryCalled = true;
    return { rows: [] };
  };

  const req = createRequest({
    loginName: "testuser",
    password: "a".repeat(73),
  });

  const res = createResponse();

  await auth.login(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(queryCalled, false);
});

test("login blocks members who are not approved", async () => {
  fakePool.query = async () => ({
    rows: [{
      id: "test-member-1",
      full_name: "Test Member",
      login_name: "testuser",
      password_hash: "unused",
      role: "member",
      status: "pending",
    }],
  });

  const req = createRequest({
    loginName: "testuser",
    password: "ValidPassword123",
  });

  const res = createResponse();

  await auth.login(req, res);

  assert.equal(res.statusCode, 403);
});

test("login succeeds and issues access and refresh tokens", async () => {
  const password = "ValidPassword123";
  const passwordHash = await bcrypt.hash(password, 4);

  let queryCount = 0;

  fakePool.query = async () => {
    queryCount++;

    if (queryCount === 1) {
      return {
        rows: [{
          id: "test-member-1",
          full_name: "Test Member",
          login_name: "testuser",
          password_hash: passwordHash,
          role: "member",
          status: "approved",
        }],
      };
    }

    return { rows: [] };
  };

  const req = createRequest({
    loginName: " TESTUSER ",
    password,
  });

  const res = createResponse();

  await auth.login(req, res);

  assert.equal(res.statusCode, 200);
  assert.ok(res.body.accessToken);
  assert.equal(res.body.member.loginName, "testuser");

  const cookie = res.headers.find(
    (header) => header.name === "Set-Cookie"
  );

  assert.ok(cookie);
  assert.match(cookie.value, /HttpOnly/);
  assert.match(cookie.value, /Path=\/api\/auth/);
  assert.equal(queryCount, 3);
});

// REFRESH TOKEN

test("refresh rejects a missing refresh cookie", async () => {
  let queryCalled = false;

  fakePool.query = async () => {
    queryCalled = true;
    return { rows: [] };
  };

  const req = createRequest();
  const res = createResponse();

  await auth.refresh(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(queryCalled, false);
  assert.match(res.headers[0].value, /Max-Age=0/);
});

test("refresh rotates a valid refresh token", async () => {
  let queryCount = 0;

  fakePool.query = async () => {
    queryCount++;

    if (queryCount === 1) {
      return {
        rows: [{
          session_id: "session-1",
          member_id: "test-member-1",
          full_name: "Test Member",
          login_name: "testuser",
          role: "member",
          status: "approved",
        }],
      };
    }

    return { rows: [{ id: "session-1" }] };
  };

  const req = createRequest({}, {
    cookie: "bccuc_refresh_token=old-test-token",
  });

  const res = createResponse();

  await auth.refresh(req, res);

  assert.equal(res.statusCode, 200);
  assert.ok(res.body.accessToken);
  assert.equal(queryCount, 2);

  const cookie = res.headers.find(
    (header) => header.name === "Set-Cookie"
  );

  assert.ok(cookie);
  assert.match(cookie.value, /bccuc_refresh_token=/);
  assert.doesNotMatch(cookie.value, /old-test-token/);
});

test("refresh rejects a token that has already been rotated", async () => {
  let queryCount = 0;

  fakePool.query = async () => {
    queryCount++;

    if (queryCount === 1) {
      return {
        rows: [{
          session_id: "session-1",
          member_id: "test-member-1",
          full_name: "Test Member",
          login_name: "testuser",
          role: "member",
          status: "approved",
        }],
      };
    }

    return { rows: [] };
  };

  const req = createRequest({}, {
    cookie: "bccuc_refresh_token=already-used-token",
  });

  const res = createResponse();

  await auth.refresh(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(queryCount, 2);
  assert.match(res.headers[0].value, /Max-Age=0/);
});

// LOGOUT

test("logout revokes the refresh session and clears the cookie", async () => {
  let queryCalled = false;

  fakePool.query = async () => {
    queryCalled = true;
    return { rows: [] };
  };

  const req = createRequest({}, {
    cookie: "bccuc_refresh_token=test-refresh-token",
  });

  const res = createResponse();

  await auth.logout(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(queryCalled, true);
  assert.match(res.headers[0].value, /Max-Age=0/);
});

// MEMBER APPROVAL

test("approval rejects an invalid login name without querying the database", async () => {
  let queryCalled = false;

  fakePool.query = async () => {
    queryCalled = true;
    return { rows: [] };
  };

  const req = createRequest({
    loginName: "ab",
    password: "ValidPassword123",
  });

  req.params.memberId = "test-member-1";
  req.member = { id: "test-admin-1", role: "admin" };

  const res = createResponse();

  await auth.approveMember(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(queryCalled, false);
});

test("approval rejects passwords shorter than 12 characters", async () => {
  let queryCalled = false;

  fakePool.query = async () => {
    queryCalled = true;
    return { rows: [] };
  };

  const req = createRequest({
    loginName: "testuser",
    password: "Short123",
  });

  req.params.memberId = "test-member-1";
  req.member = { id: "test-admin-1", role: "admin" };

  const res = createResponse();

  await auth.approveMember(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(queryCalled, false);
});

test("approval assigns credentials to a pending member", async () => {
  let queryCount = 0;

  fakePool.query = async () => {
    queryCount++;

    if (queryCount === 1) {
      return {
        rows: [{
          id: "test-member-1",
          full_name: "Test Member",
          status: "pending",
        }],
      };
    }

    if (queryCount === 2) {
      return { rows: [] };
    }

    return {
      rows: [{
        id: "test-member-1",
        full_name: "Test Member",
        login_name: "testuser",
        role: "member",
        status: "approved",
      }],
    };
  };

  const req = createRequest({
    loginName: "TestUser",
    password: "ValidPassword123",
  });

  req.params.memberId = "test-member-1";
  req.member = { id: "test-admin-1", role: "admin" };

  const res = createResponse();

  await auth.approveMember(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.member.status, "approved");
  assert.equal(res.body.member.login_name, "testuser");
  assert.equal(queryCount, 3);
});

// MEMBER REJECTION

test("rejection updates a pending member", async () => {
  fakePool.query = async () => ({
    rows: [{
      id: "test-member-1",
      full_name: "Test Member",
      status: "rejected",
    }],
  });

  const req = createRequest();
  req.params.memberId = "test-member-1";

  const res = createResponse();

  await auth.rejectMember(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.member.status, "rejected");
});

// AUTHORIZATION

test("authentication rejects a missing bearer token", async () => {
  const req = createRequest();
  const res = createResponse();

  await requireAuth(req, res, () => {
    assert.fail("next should not be called");
  });

  assert.equal(res.statusCode, 401);
});

test("authentication accepts an approved member with a valid token", async () => {
  const token = jwt.sign(
    { role: "member" },
    process.env.JWT_SECRET,
    {
      subject: "test-member-1",
      expiresIn: "5m",
    }
  );

  fakePool.query = async () => ({
    rows: [{
      id: "test-member-1",
      full_name: "Test Member",
      login_name: "testuser",
      role: "member",
      status: "approved",
    }],
  });

  const req = createRequest({}, {
    authorization: `Bearer ${token}`,
  });

  const res = createResponse();
  let nextCalled = false;

  await requireAuth(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(req.member.id, "test-member-1");
});

test("authentication blocks a member who is no longer approved", async () => {
  const token = jwt.sign(
    { role: "member" },
    process.env.JWT_SECRET,
    {
      subject: "test-member-1",
      expiresIn: "5m",
    }
  );

  fakePool.query = async () => ({ rows: [] });

  const req = createRequest({}, {
    authorization: `Bearer ${token}`,
  });

  const res = createResponse();

  await requireAuth(req, res, () => {
    assert.fail("next should not be called");
  });

  assert.equal(res.statusCode, 401);
});

test("administrator authorization rejects a normal member", () => {
  const req = createRequest();
  req.member = { id: "test-member-1", role: "member" };

  const res = createResponse();

  requireAdmin(req, res, () => {
    assert.fail("next should not be called");
  });

  assert.equal(res.statusCode, 403);
});

test("administrator authorization accepts an administrator", () => {
  const req = createRequest();
  req.member = { id: "test-admin-1", role: "admin" };

  const res = createResponse();
  let nextCalled = false;

  requireAdmin(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
});