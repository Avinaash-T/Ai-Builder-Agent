const express = require("express");
const { authenticateCustomer } = require("../middleware/authMiddleware");
const {
  getOverview,
  getProjects,
  getRecommendations,
  getSavedDesigns,
  getCostEstimates,
  getChatHistory,
  getBuildersData,
} = require("../controllers/dashboardController");

const router = express.Router();

// Protect every customer dashboard endpoint
router.use(authenticateCustomer);

router.get("/overview", getOverview);
router.get("/projects", getProjects);
router.get("/recommendations", getRecommendations);
router.get("/saved-designs", getSavedDesigns);
router.get("/cost-estimates", getCostEstimates);
router.get("/chat-history", getChatHistory);
router.get("/builders", getBuildersData);

module.exports = router;
