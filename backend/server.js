const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { testConnection } = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const projectRoutes = require("./routes/projectRoutes");
const aiAssistantRoutes = require("./routes/aiAssistantRoutes");

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "1mb" }));

// Test route
app.get("/", (req, res) => {
  res.send("BUILD-KNOT Backend is Running!");
});

// Database health check route
app.get("/api/health", async (req, res) => {
  try {
    await testConnection();
    res.json({
      status: "ok",
      database: "connected",
    });
  } catch (error) {
    console.error("Health check database error:", error.message);
    res.status(503).json({
      status: "error",
      database: "disconnected",
      message: "Unable to connect to MySQL database",
    });
  }
});

// Customer authentication routes
app.use("/api/auth", authRoutes);

// Customer dashboard routes
app.use("/api/dashboard", dashboardRoutes);

// Customer project routes
app.use("/api/projects", projectRoutes);

// Customer AI assistant & recommendation routes
app.use("/api/ai", aiAssistantRoutes);

// 404 handler for unmatched routes
app.use((req, res) => {
  res.status(404).json({
    message: "Route not found.",
  });
});

// Centralized error handler
app.use((err, req, res, next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Invalid JSON request body.",
    });
  }

  const statusCode = err.status || 500;
  const exposeMessage = err.isOperational || (statusCode >= 400 && statusCode < 500);
  console.error("Unhandled server error:", err.message);
  return res.status(statusCode).json({
    message: exposeMessage ? err.message : "Internal server error.",
  });
});

// Start server
const PORT = process.env.PORT || 5000;

if (require.main === module) {
  app.listen(PORT, async () => {
    console.log(`BUILD-KNOT server running on port ${PORT}`);
    try {
      await testConnection();
      console.log(
        `Connected to MySQL database '${process.env.DB_NAME || "build_knot"}'`
      );
    } catch (error) {
      console.warn(`MySQL connection check failed on startup: ${error.message}`);
    }
  });
}

module.exports = app;