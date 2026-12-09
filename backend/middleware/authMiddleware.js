const jwt = require("jsonwebtoken");
const { pool } = require("../config/db");

const AUTH_COOKIE_NAME = "build_knot_token";

function extractCookieToken(cookieHeader) {
  if (!cookieHeader || typeof cookieHeader !== "string") {
    return "";
  }
  const cookies = cookieHeader.split(";");
  for (const part of cookies) {
    const [rawName, ...rest] = part.trim().split("=");
    if (rawName === AUTH_COOKIE_NAME) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return "";
}

/**
 * Verifies the Bearer JWT or HttpOnly auth cookie and attaches the customer to req.customer.
 */
async function authenticateCustomer(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : "";
    const token = bearerToken || extractCookieToken(req.headers.cookie);

    if (!token) {
      return res.status(401).json({
        message: "Authentication required. Please sign in.",
      });
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not configured in environment variables.");
    }

    const decoded = jwt.verify(token, jwtSecret);
    if (!decoded || !decoded.customerId) {
      return res.status(401).json({
        message: "Invalid authentication token.",
      });
    }

    const [rows] = await pool.query(
      `SELECT customer_id, full_name, email, phone, city, state, created_at, updated_at
       FROM customers
       WHERE customer_id = ?
       LIMIT 1`,
      [decoded.customerId]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        message: "Customer account no longer exists.",
      });
    }

    req.customer = rows[0];
    return next();
  } catch (error) {
    if (
      error.name === "TokenExpiredError" ||
      error.name === "JsonWebTokenError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        message: "Invalid or expired authentication token.",
      });
    }
    return next(error);
  }
}

module.exports = {
  authenticateCustomer,
};
