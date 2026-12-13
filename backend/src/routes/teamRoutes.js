const express = require("express");

const {
  getPublicTeams,
  getPublicTeamDetails,
} = require("../controllers/teamController");

const router = express.Router();

// Public team directory
router.get("/", getPublicTeams);

// Public team profile and squad
router.get("/:teamId", getPublicTeamDetails);

module.exports = router;