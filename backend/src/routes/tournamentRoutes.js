const express = require("express");

const {
  getPublicTournaments,
  getPublicTournamentDetails,
} = require("../controllers/tournamentController");

const router = express.Router();

// Public tournament directory
router.get("/", getPublicTournaments);

// Public tournament details and fixtures
router.get("/:tournamentId", getPublicTournamentDetails);

module.exports = router;