const express = require("express");

const {
  getPublicInningsState,
  getPublicOpeningBatterEligibility,
  getPublicInningsDeliveries,
  startInnings,
  addDelivery,
  activatePowerPlay,
  changeBowler,
  changeBatter,
  swapEnds,
  undoLastScoringEvent,
  redoLastScoringEvent,
  completeInnings,
  getPublicLiveMatches,
  getPublicMatchScorecard,
  getPublicPlayerOfMatchRecommendations,
  selectMatchPlayerOfMatch,
  getPublicBowlerEligibility,
} = require("../controllers/scoringController");

const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

// Public: live innings state.
router.get(
  "/innings/:inningsId",
  getPublicInningsState
);

// Public: retrieve all currently live matches.
router.get(
  "/live",
  getPublicLiveMatches
);

// Public: retrieve Player of the Match recommendations.
router.get(
  "/matches/:matchId/award-recommendations",
  getPublicPlayerOfMatchRecommendations
);

// Approved members only: select or replace Player of the Match.
router.put(
  "/matches/:matchId/player-of-match",
  requireAuth,
  selectMatchPlayerOfMatch
);

// Public: retrieve a match and its full scorecard.
router.get(
  "/matches/:matchId",
  getPublicMatchScorecard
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

// Approved members only: activate the innings Power Play.
router.post(
  "/innings/:inningsId/power-play",
  requireAuth,
  activatePowerPlay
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

router.post(
  "/innings/:inningsId/redo",
  requireAuth,
  redoLastScoringEvent
);

// Public: retrieve eligible and previously-used opening batters.
router.get(
  "/matches/:matchId/opening-batter-eligibility",
  getPublicOpeningBatterEligibility
);

// Public: retrieve eligible new bowlers for an innings.
router.get(
  "/innings/:inningsId/bowler-eligibility",
  getPublicBowlerEligibility
);

router.get(
  "/innings/:inningsId/deliveries",
  getPublicInningsDeliveries
);

module.exports = router;