const {
  getTournaments,
  getTournamentByIdentifier,
} = require("../services/tournamentService");

const handleTournamentError = (res, error) => {
  console.error("Tournament API error:", error);

  return res.status(500).json({
    success: false,
    message: "An unexpected error occurred while retrieving tournament data.",
  });
};

// GET /api/tournaments
const getPublicTournaments = async (req, res) => {
  try {
    const {
      search = "",
      status = "",
      season = "",
      page = 1,
      limit = 20,
    } = req.query;

    const result = await getTournaments({
      search,
      status,
      season,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.tournaments,
      pagination: result.pagination,
    });
  } catch (error) {
    return handleTournamentError(res, error);
  }
};

// GET /api/tournaments/:tournamentId
const getPublicTournamentDetails = async (req, res) => {
  try {
    const { tournamentId } = req.params;

    const result = await getTournamentByIdentifier(tournamentId);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Tournament not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleTournamentError(res, error);
  }
};

module.exports = {
  getPublicTournaments,
  getPublicTournamentDetails,
};