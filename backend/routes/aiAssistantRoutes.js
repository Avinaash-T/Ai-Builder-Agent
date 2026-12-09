const express = require("express");
const { authenticateCustomer } = require("../middleware/authMiddleware");
const {
  getFollowUpQuestions,
  generateRecommendation,
  listRecommendations,
  getRecommendationById,
  saveDesign,
  unsaveDesign,
} = require("../controllers/aiAssistantController");

const router = express.Router();

// Protect all AI assistant and recommendation endpoints
router.use(authenticateCustomer);

router.post("/questions", getFollowUpQuestions);
router.post("/recommendations/generate", generateRecommendation);
router.get("/recommendations", listRecommendations);
router.get("/recommendations/:recommendationId", getRecommendationById);
router.post("/recommendations/:recommendationId/save", saveDesign);
router.delete("/recommendations/:recommendationId/save", unsaveDesign);

module.exports = router;
