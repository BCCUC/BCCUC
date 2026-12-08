const express = require("express");

const {
  getPublicInningsState,
  startInnings,
  addDelivery,
  changeBowler,
  changeBatter,
  swapEnds,
  undoLastScoringEvent,
  completeInnings,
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

router.patch(
  "/innings/:inningsId/batter",
  requireAuth,
  changeBatter
);

router.post(
  "/innings/:inningsId/swap-ends",
  requireAuth,
  swapEnds
);

router.post(
  "/innings/:inningsId/complete",
  requireAuth,
  completeInnings
);

router.post(
  "/innings/:inningsId/undo",
  requireAuth,
  undoLastScoringEvent
);

module.exports = router;