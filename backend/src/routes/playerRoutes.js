const express = require("express");

const {
  getPublicPlayers,
  getPublicPlayerProfile,
} = require("../controllers/playerController");

const router = express.Router();

// Public player directory
router.get("/", getPublicPlayers);

// Public player profile
router.get("/:playerId", getPublicPlayerProfile);

module.exports = router;