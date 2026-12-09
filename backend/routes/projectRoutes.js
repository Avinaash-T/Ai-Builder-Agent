const express = require("express");
const { authenticateCustomer } = require("../middleware/authMiddleware");
const {
  createProject,
  getCustomerProjects,
  getCustomerProjectById,
  deleteCustomerProject,
} = require("../controllers/projectController");

const router = express.Router();

// All project routes require an authenticated customer
router.use(authenticateCustomer);

router.post("/", createProject);
router.get("/", getCustomerProjects);
router.get("/:projectId", getCustomerProjectById);
router.delete("/:projectId", deleteCustomerProject);

module.exports = router;
