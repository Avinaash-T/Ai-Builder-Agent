const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { pool } = require("../config/db");

const SALT_ROUNDS = 12;
const AUTH_COOKIE_NAME = "build_knot_token";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;

function getCookieOptions(rememberMe = false) {
  const maxAgeDays = rememberMe ? 30 : 7;
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeDays * 24 * 60 * 60 * 1000,
  };
}

function sanitizeText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function formatCustomer(row) {
  return {
    customer_id: row.customer_id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    city: row.city,
    state: row.state,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function generateToken(customerId, email, rememberMe = false) {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not configured in environment variables.");
  }

  const expiresIn = rememberMe
    ? "30d"
    : process.env.JWT_EXPIRES_IN || "7d";

  return jwt.sign({ customerId, email }, jwtSecret, { expiresIn });
}

function validatePhone(rawPhone) {
  if (rawPhone === undefined || rawPhone === null || String(rawPhone).trim() === "") {
    return { valid: true, value: null };
  }
  const trimmed = String(rawPhone).trim();
  if (!PHONE_REGEX.test(trimmed)) {
    return {
      valid: false,
      error: "Phone number must be 7 to 20 characters and contain only digits, spaces, +, -, or parentheses.",
    };
  }
  return { valid: true, value: trimmed };
}

/**
 * Registers a new customer account with hashed password and returns a JWT.
 */
async function register(req, res, next) {
  try {
    const body = req.body || {};
    const fullName = sanitizeText(body.fullName ?? body.full_name);
    const email = sanitizeText(body.email).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    const confirmPassword =
      typeof (body.confirmPassword ?? body.confirm_password) === "string"
        ? body.confirmPassword ?? body.confirm_password
        : "";
    const phoneCheck = validatePhone(body.phone);

    if (!fullName || fullName.length < 2 || fullName.length > 120) {
      return res.status(400).json({
        message: "Full name is required and must be between 2 and 120 characters.",
      });
    }

    if (!email || email.length > 255 || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        message: "Please provide a valid email address.",
      });
    }

    if (!phoneCheck.valid) {
      return res.status(400).json({ message: phoneCheck.error });
    }

    if (!password || password.length < 8 || password.length > 72) {
      return res.status(400).json({
        message: "Password must be between 8 and 72 characters long.",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        message: "Password and confirm password do not match.",
      });
    }

    const [existing] = await pool.query(
      "SELECT customer_id FROM customers WHERE email = ? LIMIT 1",
      [email]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const [result] = await pool.query(
      `INSERT INTO customers (full_name, email, password_hash, phone)
       VALUES (?, ?, ?, ?)`,
      [fullName, email, passwordHash, phoneCheck.value]
    );

    const [rows] = await pool.query(
      `SELECT customer_id, full_name, email, phone, city, state, created_at, updated_at
       FROM customers
       WHERE customer_id = ?
       LIMIT 1`,
      [result.insertId]
    );

    const customer = formatCustomer(rows[0]);
    const token = generateToken(customer.customer_id, customer.email);

    res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions(false));

    return res.status(201).json({
      message: "Account created successfully.",
      token,
      customer,
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }
    return next(error);
  }
}

/**
 * Authenticates an existing customer by email and password and returns a JWT.
 */
async function login(req, res, next) {
  try {
    const body = req.body || {};
    const email = sanitizeText(body.email).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    const rememberMe = Boolean(body.rememberMe ?? body.remember_me);

    if (!email || !EMAIL_REGEX.test(email) || !password) {
      return res.status(400).json({
        message: "Valid email and password are required.",
      });
    }

    const [rows] = await pool.query(
      `SELECT customer_id, full_name, email, password_hash, phone, city, state, created_at, updated_at
       FROM customers
       WHERE email = ?
       LIMIT 1`,
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const record = rows[0];
    const isPasswordValid = await bcrypt.compare(password, record.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const customer = formatCustomer(record);
    const token = generateToken(customer.customer_id, customer.email, rememberMe);

    res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions(rememberMe));

    return res.status(200).json({
      message: "Signed in successfully.",
      token,
      customer,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns the authenticated customer's profile.
 */
async function getProfile(req, res) {
  return res.status(200).json({
    customer: formatCustomer(req.customer),
  });
}

/**
 * Updates allowed profile fields for the authenticated customer.
 */
async function updateProfile(req, res, next) {
  try {
    const body = req.body || {};
    const customerId = req.customer.customer_id;

    const hasFullName =
      Object.prototype.hasOwnProperty.call(body, "fullName") ||
      Object.prototype.hasOwnProperty.call(body, "full_name");
    const hasPhone = Object.prototype.hasOwnProperty.call(body, "phone");
    const hasCity = Object.prototype.hasOwnProperty.call(body, "city");
    const hasState = Object.prototype.hasOwnProperty.call(body, "state");

    const nextFullName = hasFullName
      ? sanitizeText(body.fullName ?? body.full_name)
      : req.customer.full_name;

    if (!nextFullName || nextFullName.length < 2 || nextFullName.length > 120) {
      return res.status(400).json({
        message: "Full name must be between 2 and 120 characters.",
      });
    }

    let nextPhone = req.customer.phone;
    if (hasPhone) {
      const phoneCheck = validatePhone(body.phone);
      if (!phoneCheck.valid) {
        return res.status(400).json({ message: phoneCheck.error });
      }
      nextPhone = phoneCheck.value;
    }

    let nextCity = req.customer.city;
    if (hasCity) {
      const trimmedCity = sanitizeText(body.city);
      if (trimmedCity.length > 100) {
        return res.status(400).json({
          message: "City must not exceed 100 characters.",
        });
      }
      nextCity = trimmedCity || null;
    }

    let nextState = req.customer.state;
    if (hasState) {
      const trimmedState = sanitizeText(body.state);
      if (trimmedState.length > 100) {
        return res.status(400).json({
          message: "State must not exceed 100 characters.",
        });
      }
      nextState = trimmedState || null;
    }

    await pool.query(
      `UPDATE customers
       SET full_name = ?, phone = ?, city = ?, state = ?
       WHERE customer_id = ?`,
      [nextFullName, nextPhone, nextCity, nextState, customerId]
    );

    const [rows] = await pool.query(
      `SELECT customer_id, full_name, email, phone, city, state, created_at, updated_at
       FROM customers
       WHERE customer_id = ?
       LIMIT 1`,
      [customerId]
    );

    return res.status(200).json({
      message: "Profile updated successfully.",
      customer: formatCustomer(rows[0]),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Confirms customer logout and clears the HttpOnly authentication cookie.
 */
async function logout(req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  return res.status(200).json({
    message: "Logged out successfully.",
  });
}

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  logout,
};
