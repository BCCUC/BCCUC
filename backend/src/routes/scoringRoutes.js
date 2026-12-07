const express = require("express");

const {
  getPublicInningsState,
  startInnings,
  addDelivery,
  changeBowler,
} = require("../controllers/scoringController");

const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

// Public: live innings state.
router.get(
  "/innings/:inningsId",
  getPublicInningsState
);

// Approved members only: scoring operations.
router.post(
  "/innings/start",
  requireAuth,
  startInnings
);

router.post(
  "/innings/:inningsId/deliveries",
  requireAuth,
  addDelivery
);

router.patch(
  "/innings/:inningsId/bowler",
  requireAuth,
  changeBowler
);

module.exports = router;