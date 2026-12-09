const { pool } = require("../config/db");

const PLANNING_FOCUS_MAP = {
  interior: "Interior",
  exterior: "Exterior",
  both: "Both",
  "both interior & exterior": "Both",
};

function parsePositiveDecimal(value, fieldLabel, maxValue) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return { valid: false, error: `${fieldLabel} is required.` };
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0 || num > maxValue) {
    return {
      valid: false,
      error: `${fieldLabel} must be a valid number greater than 0 and up to ${maxValue}.`,
    };
  }
  return { valid: true, value: Math.round(num * 100) / 100 };
}

function parseOptionalPositiveDecimal(value, fieldLabel, maxValue) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return { valid: true, value: null };
  }
  return parsePositiveDecimal(value, fieldLabel, maxValue);
}

function parseIntegerRange(value, fieldLabel, min, max, required = false) {
  if (value === undefined || value === null || String(value).trim() === "") {
    if (required) {
      return { valid: false, error: `${fieldLabel} is required.` };
    }
    return { valid: true, value: null };
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num < min || num > max) {
    return {
      valid: false,
      error: `${fieldLabel} must be a whole number between ${min} and ${max}.`,
    };
  }
  return { valid: true, value: num };
}

function normalizePlanningFocus(rawValue) {
  if (typeof rawValue !== "string") {
    return null;
  }
  return PLANNING_FOCUS_MAP[rawValue.trim().toLowerCase()] || null;
}

/**
 * Validates and creates a project owned by the authenticated customer.
 */
async function createProject(req, res, next) {
  try {
    const body = req.body || {};
    const customerId = req.customer.customer_id;

    const plotAreaCheck = parsePositiveDecimal(
      body.sqft ?? body.plotArea ?? body.plot_area,
      "Plot / Built-up Area",
      1000000
    );
    if (!plotAreaCheck.valid) {
      return res.status(400).json({ message: plotAreaCheck.error });
    }

    const builtupAreaCheck = parseOptionalPositiveDecimal(
      body.builtupArea ?? body.builtup_area,
      "Built-up Area",
      1000000
    );
    if (!builtupAreaCheck.valid) {
      return res.status(400).json({ message: builtupAreaCheck.error });
    }

    const budgetCheck = parsePositiveDecimal(
      body.budget,
      "Budget",
      1000000000
    );
    if (!budgetCheck.valid) {
      return res.status(400).json({ message: budgetCheck.error });
    }

    const planningFocus = normalizePlanningFocus(
      body.planType ?? body.planningFocus ?? body.planning_focus
    );
    if (!planningFocus) {
      return res.status(400).json({
        message: "Planning focus must be Interior, Exterior, or Both.",
      });
    }

    const floorsCheck = parseIntegerRange(
      body.floors,
      "Number of Floors",
      1,
      10,
      true
    );
    if (!floorsCheck.valid) {
      return res.status(400).json({ message: floorsCheck.error });
    }

    const bedroomsCheck = parseIntegerRange(
      body.bedrooms,
      "Bedrooms",
      0,
      50,
      false
    );
    if (!bedroomsCheck.valid) {
      return res.status(400).json({ message: bedroomsCheck.error });
    }

    const bathroomsCheck = parseIntegerRange(
      body.bathrooms,
      "Bathrooms",
      0,
      50,
      false
    );
    if (!bathroomsCheck.valid) {
      return res.status(400).json({ message: bathroomsCheck.error });
    }

    const rawProjectName =
      typeof (body.projectName ?? body.project_name) === "string"
        ? (body.projectName ?? body.project_name).trim()
        : "";
    if (rawProjectName && (rawProjectName.length < 2 || rawProjectName.length > 150)) {
      return res.status(400).json({
        message: "Project name must be between 2 and 150 characters.",
      });
    }

    const projectName =
      rawProjectName ||
      `${planningFocus} Home Plan (${Math.round(plotAreaCheck.value)} sq ft)`;

    const rawLocation =
      typeof body.location === "string" ? body.location.trim() : "";
    if (rawLocation.length > 200) {
      return res.status(400).json({
        message: "Location must not exceed 200 characters.",
      });
    }

    const parking = body.parking === true || body.parking === "true" || body.parking === 1;
    const garden = body.garden === true || body.garden === "true" || body.garden === 1;

    const [result] = await pool.query(
      `INSERT INTO projects (
         customer_id, project_name, plot_area, builtup_area, budget,
         planning_focus, floors, bedrooms, bathrooms, parking, garden, location
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        customerId,
        projectName,
        plotAreaCheck.value,
        builtupAreaCheck.value,
        budgetCheck.value,
        planningFocus,
        floorsCheck.value,
        bedroomsCheck.value,
        bathroomsCheck.value,
        parking ? 1 : 0,
        garden ? 1 : 0,
        rawLocation || null,
      ]
    );

    const [rows] = await pool.query(
      `SELECT project_id, customer_id, project_name, plot_area, builtup_area, budget,
              planning_focus, floors, bedrooms, bathrooms, parking, garden, location,
              created_at, updated_at
       FROM projects
       WHERE project_id = ? AND customer_id = ?
       LIMIT 1`,
      [result.insertId, customerId]
    );

    return res.status(201).json({
      message: "Project requirements saved successfully.",
      project: rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Lists all projects belonging to the authenticated customer.
 */
async function getCustomerProjects(req, res, next) {
  try {
    const customerId = req.customer.customer_id;

    const [projects] = await pool.query(
      `SELECT project_id, customer_id, project_name, plot_area, builtup_area, budget,
              planning_focus, floors, bedrooms, bathrooms, parking, garden, location,
              created_at, updated_at
       FROM projects
       WHERE customer_id = ?
       ORDER BY created_at DESC`,
      [customerId]
    );

    return res.status(200).json({ projects });
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns a single project only if it belongs to the authenticated customer.
 */
async function getCustomerProjectById(req, res, next) {
  try {
    const customerId = req.customer.customer_id;
    const projectId = Number(req.params.projectId);

    if (!Number.isInteger(projectId) || projectId <= 0) {
      return res.status(400).json({ message: "Invalid project ID." });
    }

    const [rows] = await pool.query(
      `SELECT project_id, customer_id, project_name, plot_area, builtup_area, budget,
              planning_focus, floors, bedrooms, bathrooms, parking, garden, location,
              created_at, updated_at
       FROM projects
       WHERE project_id = ? AND customer_id = ?
       LIMIT 1`,
      [projectId, customerId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Project not found." });
    }

    return res.status(200).json({ project: rows[0] });
  } catch (error) {
    return next(error);
  }
}

/**
 * Deletes a project only if it belongs to the authenticated customer.
 */
async function deleteCustomerProject(req, res, next) {
  try {
    const customerId = req.customer.customer_id;
    const projectId = Number(req.params.projectId);

    if (!Number.isInteger(projectId) || projectId <= 0) {
      return res.status(400).json({ message: "Invalid project ID." });
    }

    const [result] = await pool.query(
      "DELETE FROM projects WHERE project_id = ? AND customer_id = ?",
      [projectId, customerId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Project not found." });
    }

    return res.status(200).json({ message: "Project deleted successfully." });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createProject,
  getCustomerProjects,
  getCustomerProjectById,
  deleteCustomerProject,
};
