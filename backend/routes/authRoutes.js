const express = require("express");
const {
  register,
  login,
  getProfile,
  updateProfile,
  logout,
} = require("../controllers/authController");
const { authenticateCustomer } = require("../middleware/authMiddleware");

const router = express.Router();

// Public customer authentication routes
router.post("/register", register);
router.post("/login", login);

// Protected customer routes
router.get("/profile", authenticateCustomer, getProfile);
router.put("/profile", authenticateCustomer, updateProfile);
router.post("/logout", authenticateCustomer, logout);

module.exports = router;
