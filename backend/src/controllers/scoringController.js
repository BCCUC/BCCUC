const {
  startInnings: startInningsService,
  getOpeningBatterEligibility,
  getInningsState,
  getBowlerEligibility,
  recordDelivery,
  getLiveMatches,
  getMatchScorecard,
  getPlayerOfMatchRecommendations,
  selectPlayerOfMatch,
  getInningsDeliveries,
  changeBowler: changeBowlerService,
  activatePowerPlay: activatePowerPlayService,
  changeBatter: changeBatterService,
  swapEnds: swapEndsService,
  undoLastEvent: undoLastEventService,
  redoLastEvent: redoLastEventService,
  completeInnings: completeInningsService,
} = require("../services/scoringService");

const getActorDetails = (req) => ({
  actorMemberId: req.member.id,
  actorLabel:
    req.member.full_name ||
    req.member.login_name ||
    "Approved member",
});

const handleScoringError = (error, res, next) => {
  // PostgreSQL errors and unexpected server errors go to Express.
  if (error.code || error.status >= 500) {
    return next(error);
  }

  const status = error.message?.toLowerCase().includes("not found")
    ? 404
    : 400;

  return res.status(status).json({
    success: false,
    message: error.message || "Scoring request failed.",
  });
};

const publishScoreUpdate = (req, action, inningsId, result) => {
  const io = req.app.get("io");

  if (io) {
    io.emit("score:update", {
      action,
      inningsId,
      result,
      timestamp: new Date().toISOString(),
    });
  }
};

// Public: retrieve the current state of an innings.
const getPublicInningsState = async (req, res, next) => {
  try {
    const state = await getInningsState(req.params.inningsId);

    return res.status(200).json({
      success: true,
      data: state,
    });
  } catch (error) {
    return handleScoringError(error, res, next);
  }
};

// Public: retrieve opening-batter participation for a League Stage match.
const getPublicOpeningBatterEligibility = async (req, res, next) => {
  try {
    const result = await getOpeningBatterEligibility(
      req.params.matchId,
      req.query.battingTeamId
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleScoringError(error, res, next);
  }
};

// Public: retrieve eligible new bowlers for a league innings.
const getPublicBowlerEligibility = async (req, res, next) => {
  try {
    const result = await getBowlerEligibility(req.params.inningsId);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleScoringError(error, res, next);
  }
};

// Public: retrieve all currently live matches.
const getPublicLiveMatches = async (req, res, next) => {
  try {
    const matches = await getLiveMatches();

    return res.status(200).json({
      success: true,
      count: matches.length,
      data: matches,
    });
  } catch (error) {
    return handleScoringError(error, res, next);
  }
};

// Public: retrieve a match and its complete scorecard.
const getPublicMatchScorecard = async (req, res, next) => {
  try {
    const scorecard = await getMatchScorecard(req.params.matchId);

    return res.status(200).json({
      success: true,
      data: scorecard,
    });
  } catch (error) {
    return handleScoringError(error, res, next);
  }
};

// Public: retrieve Player of the Match recommendations.
const getPublicPlayerOfMatchRecommendations = async (
  req,
  res,
  next
) => {
  try {
    const result = await getPlayerOfMatchRecommendations(
      req.params.matchId
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleScoringError(error, res, next);
  }
};

// Approved members: manually select or replace Player of the Match.
const selectMatchPlayerOfMatch = async (req, res, next) => {
  try {
    const result = await selectPlayerOfMatch({
      matchId: req.params.matchId,
      playerId: req.body.playerId,
      selectionNotes: req.body.selectionNotes,
      ...getActorDetails(req),
    });

    const io = req.app.get("io");

    if (io) {
      io.emit("score:update", {
        action: "select_award",
        matchId: req.params.matchId,
        result,
        timestamp: new Date().toISOString(),
      });
    }

    return res.status(200).json({
      success: true,
      message: "Player of the Match selected successfully.",
      data: result,
    });
  } catch (error) {
    return handleScoringError(error, res, next);
  }
};

// Approved members: start an innings.
const startInnings = async (req, res, next) => {
  try {
    const result = await startInningsService({
      ...req.body,
      ...getActorDetails(req),
    });

    publishScoreUpdate(
      req,
      "start_innings",
      result.innings.id,
      result
    );

    return res.status(201).json({
      success: true,
      message: "Innings started successfully.",
      data: result,
    });
  } catch (error) {
    return handleScoringError(error, res, next);
  }
};

// Approved members: record a delivery.
const addDelivery = async (req, res, next) => {
  try {
    const inningsId = req.params.inningsId;

    const result = await recordDelivery({
      ...req.body,
      inningsId,
      ...getActorDetails(req),
    });

    publishScoreUpdate(
      req,
      "record_delivery",
      inningsId,
      result
    );

    return res.status(201).json({
      success: true,
      message: "Delivery recorded successfully.",
      data: result,
    });
  } catch (error) {
    return handleScoringError(error, res, next);
  }
};

// Approved members: activate the innings Power Play.
const activatePowerPlay = async (req, res, next) => {
  try {
    const inningsId = req.params.inningsId;

    const result = await activatePowerPlayService({
      inningsId,
      ...getActorDetails(req),
    });

    publishScoreUpdate(
      req,
      "activate_power_play",
      inningsId,
      result
    );

    return res.status(200).json({
      success: true,
      message: "Power Play activated successfully.",
      data: result,
    });
  } catch (error) {
    return handleScoringError(error, res, next);
  }
};

// Approved members: change the bowler.
const changeBowler = async (req, res, next) => {
  try {
    const inningsId = req.params.inningsId;

    const result = await changeBowlerService({
      inningsId,
      newBowlerId: req.body.newBowlerId,
      ...getActorDetails(req),
    });

    publishScoreUpdate(
      req,
      "change_bowler",
      inningsId,
      result
    );

    return res.status(200).json({
      success: true,
      message: "Bowler changed successfully.",
      data: result,
    });
  } catch (error) {
    return handleScoringError(error, res, next);
  }
};

// Approved members: replace a batter (for example, retired hurt).
const changeBatter = async (req, res, next) => {
  try {
    const inningsId = req.params.inningsId;

    const result = await changeBatterService({
      inningsId,
      slot: req.body.slot,
      incomingBatterId: req.body.incomingBatterId,
      reason: req.body.reason,
      ...getActorDetails(req),
    });

    publishScoreUpdate(
      req,
      "change_batter",
      inningsId,
      result
    );

    return res.status(200).json({
      success: true,
      message: "Batter changed successfully.",
      data: result,
    });
  } catch (error) {
    return handleScoringError(error, res, next);
  }
};

// Approved members: swap striker and non-striker.
const swapEnds = async (req, res, next) => {
  try {
    const inningsId = req.params.inningsId;

    const result = await swapEndsService({
      inningsId,
      ...getActorDetails(req),
    });

    publishScoreUpdate(
      req,
      "swap_ends",
      inningsId,
      result
    );

    return res.status(200).json({
      success: true,
      message: "Batter ends swapped successfully.",
      data: result,
    });
  } catch (error) {
    return handleScoringError(error, res, next);
  }
};

// Approved members: manually complete an innings.
const completeInnings = async (req, res, next) => {
  try {
    const inningsId = req.params.inningsId;

    const result = await completeInningsService({
      inningsId,
      reason: req.body.reason,
      ...getActorDetails(req),
    });

    publishScoreUpdate(
      req,
      "complete_innings",
      inningsId,
      result
    );

    return res.status(200).json({
      success: true,
      message: "Innings completed successfully.",
      data: result,
    });
  } catch (error) {
    return handleScoringError(error, res, next);
  }
};

const redoLastScoringEvent = async (req, res, next) => {
  try {
    const { inningsId } = req.params;

    const result = await redoLastEventService({
      inningsId,
      ...getActorDetails(req),
    });

    publishScoreUpdate(
      req,
      "redo_score_event",
      inningsId,
      result
    );

    return res.status(200).json({
      success: true,
      message: "Last undone scoring event restored successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const undoLastScoringEvent = async (req, res, next) => {
  try {
    const inningsId = req.params.inningsId;

    const result = await undoLastEventService({
      inningsId,
      ...getActorDetails(req),
    });

    publishScoreUpdate(req, "undo_score_event", inningsId, result);

    return res.status(200).json({
      success: true,
      message: "Last scoring event undone successfully.",
      data: result,
    });
  } catch (error) {
    return handleScoringError(error, res, next);
  }
};


const getPublicInningsDeliveries = async (req, res, next) => {
  try {
    const deliveries = await getInningsDeliveries(
      req.params.inningsId
    );

    return res.status(200).json({
      success: true,
      count: deliveries.length,
      data: deliveries,
    });
  } catch (error) {
    return handleScoringError(error, res, next);
  }
};


module.exports = {
  getPublicInningsState,
  getPublicOpeningBatterEligibility,
  getPublicBowlerEligibility,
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
  getPublicInningsDeliveries
};