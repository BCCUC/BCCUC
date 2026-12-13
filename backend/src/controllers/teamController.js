const {
  getTeams,
  getTeamByIdentifier,
} = require("../services/teamService");

const handleTeamError = (res, error) => {
  console.error("Team API error:", error);

  return res.status(500).json({
    success: false,
    message: "An unexpected error occurred while retrieving team data.",
  });
};

// GET /api/teams
const getPublicTeams = async (req, res) => {
  try {
    const teams = await getTeams();

    return res.status(200).json({
      success: true,
      data: teams,
    });
  } catch (error) {
    return handleTeamError(res, error);
  }
};

// GET /api/teams/:teamId
const getPublicTeamDetails = async (req, res) => {
  try {
    const team = await getTeamByIdentifier(req.params.teamId);

    if (!team) {
      return res.status(404).json({
        success: false,
        message: "Team not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: team,
    });
  } catch (error) {
    return handleTeamError(res, error);
  }
};

module.exports = {
  getPublicTeams,
  getPublicTeamDetails,
};