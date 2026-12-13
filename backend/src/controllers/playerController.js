const {
  getPlayers,
  getPlayerProfile,
} = require("../services/playerService");

const handlePlayerError = (res, error) => {
  console.error("Player API error:", error);

  return res.status(500).json({
    success: false,
    message: "An unexpected error occurred while retrieving player data.",
  });
};

// GET /api/players
const getPublicPlayers = async (req, res) => {
  try {
    const {
      search = "",
      role = "",
      teamId = "",
      page = 1,
      limit = 20,
    } = req.query;

    const result = await getPlayers({
      search,
      role,
      teamId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.players,
      pagination: result.pagination,
    });
  } catch (error) {
    return handlePlayerError(res, error);
  }
};

// GET /api/players/:playerId
const getPublicPlayerProfile = async (req, res) => {
  try {
    const { playerId } = req.params;

    const profile = await getPlayerProfile(playerId);

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Player not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: profile,
    });
  } catch (error) {
    return handlePlayerError(res, error);
  }
};

module.exports = {
  getPublicPlayers,
  getPublicPlayerProfile,
};