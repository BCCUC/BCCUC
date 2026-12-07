const express = require("express");

const {
  register,
  login,
  refresh,
  logout,
  getCurrentMember,
  getMembers,
  approveMember,
  rejectMember,
} = require("../controllers/authController");

const {
  requireAuth,
  requireAdmin,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Public authentication routes
router.post("/register", register);
router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);

// Authenticated member route
router.get("/me", requireAuth, getCurrentMember);

// Administrator-only routes
router.get(
  "/admin/members",
  requireAuth,
  requireAdmin,
  getMembers
);

router.patch(
  "/admin/members/:memberId/approve",
  requireAuth,
  requireAdmin,
  approveMember
);

router.patch(
  "/admin/members/:memberId/reject",
  requireAuth,
  requireAdmin,
  rejectMember
);

module.exports = router;