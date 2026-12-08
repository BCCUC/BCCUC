const {
  startInnings: startInningsService,
  getInningsState,
  recordDelivery,
  changeBowler: changeBowlerService,
  undoLastEvent: undoLastEventService,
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

module.exports = {
  getPublicInningsState,
  startInnings,
  addDelivery,
  changeBowler,
  undoLastScoringEvent,
};