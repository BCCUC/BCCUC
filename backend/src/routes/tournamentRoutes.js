const express = require("express");

const {
  getPublicTournaments,
  getPublicTournamentDetails,
  getPublicTournamentStandings,
} = require("../controllers/tournamentController");

const router = express.Router();

// Public tournament group standings and net run rate
router.get(
  "/:tournamentId/standings",
  getPublicTournamentStandings
);

// Public tournament directory
router.get("/", getPublicTournaments);

// Public tournament details and fixtures
router.get("/:tournamentId", getPublicTournamentDetails);

module.exports = router;