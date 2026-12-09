const { pool } = require("../config/db");
const defaultGeminiService = require("../services/geminiService");

const PLANNING_FOCUS_MAP = {
  interior: "Interior",
  exterior: "Exterior",
  both: "Both",
  "both interior & exterior": "Both",
};

function sanitizeString(value, maxLen = 500) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function sanitizeAnswers(rawAnswers) {
  if (!Array.isArray(rawAnswers)) return [];
  return rawAnswers
    .filter(
      (item) =>
        item &&
        typeof item.question === "string" &&
        item.question.trim() &&
        item.answer !== undefined &&
        item.answer !== null &&
        String(item.answer).trim() !== ""
    )
    .slice(0, 40)
    .map((item) => ({
      id: sanitizeString(String(item.id || ""), 60),
      question: sanitizeString(item.question, 300),
      answer: sanitizeString(String(item.answer), 500),
    }));
}

function validateNewProjectInput(rawProject) {
  if (!rawProject || typeof rawProject !== "object") {
    return { valid: false, error: "Select an existing project or provide project details." };
  }

  const plotArea = Number(rawProject.sqft ?? rawProject.plotArea ?? rawProject.plot_area);
  if (!Number.isFinite(plotArea) || plotArea <= 0 || plotArea > 1000000) {
    return { valid: false, error: "Valid plot / area (greater than 0 sq ft) is required." };
  }

  const budget = Number(rawProject.budget);
  if (!Number.isFinite(budget) || budget <= 0 || budget > 1000000000) {
    return { valid: false, error: "Valid budget greater than 0 is required." };
  }

  const rawFocus = String(
    rawProject.planType ?? rawProject.planningFocus ?? rawProject.planning_focus ?? "Both"
  )
    .trim()
    .toLowerCase();
  const planningFocus = PLANNING_FOCUS_MAP[rawFocus] || "Both";

  const floors = Number(rawProject.floors ?? 1);
  if (!Number.isInteger(floors) || floors < 1 || floors > 10) {
    return { valid: false, error: "Floors must be a whole number between 1 and 10." };
  }

  const bedrooms =
    rawProject.bedrooms === undefined || rawProject.bedrooms === null || rawProject.bedrooms === ""
      ? null
      : Number(rawProject.bedrooms);
  if (bedrooms !== null && (!Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 50)) {
    return { valid: false, error: "Bedrooms must be a whole number between 0 and 50." };
  }

  const bathrooms =
    rawProject.bathrooms === undefined || rawProject.bathrooms === null || rawProject.bathrooms === ""
      ? null
      : Number(rawProject.bathrooms);
  if (bathrooms !== null && (!Number.isInteger(bathrooms) || bathrooms < 0 || bathrooms > 50)) {
    return { valid: false, error: "Bathrooms must be a whole number between 0 and 50." };
  }

  const projectName =
    sanitizeString(rawProject.projectName ?? rawProject.project_name, 150) ||
    `${planningFocus} Home Plan (${Math.round(plotArea)} sq ft)`;
  const location = sanitizeString(rawProject.location, 200) || null;

  return {
    valid: true,
    value: {
      project_name: projectName,
      plot_area: Math.round(plotArea * 100) / 100,
      builtup_area: null,
      budget: Math.round(budget * 100) / 100,
      planning_focus: planningFocus,
      floors,
      bedrooms,
      bathrooms,
      parking: rawProject.parking ? 1 : 0,
      garden: rawProject.garden ? 1 : 0,
      location,
    },
  };
}

function joinTextList(items) {
  if (!Array.isArray(items)) return "";
  return items
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object") {
        return [item.element, item.material, item.rationale].filter(Boolean).join(": ");
      }
      return "";
    })
    .filter(Boolean)
    .join("\n");
}

function parseAiResponseJson(raw) {
  if (!raw) return null;
  if (typeof raw === "object") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function createAiAssistantController(aiService = defaultGeminiService) {
  /**
   * Generates dynamic follow-up questions tailored to the selected category and project.
   */
  async function getFollowUpQuestions(req, res, next) {
    try {
      const customerId = req.customer.customer_id;
      const body = req.body || {};
      const category = sanitizeString(body.category, 100);

      if (!category) {
        return res.status(400).json({ message: "Please select a design category." });
      }

      let project = null;
      if (body.projectId !== undefined && body.projectId !== null && body.projectId !== "") {
        const projectId = Number(body.projectId);
        if (!Number.isInteger(projectId) || projectId <= 0) {
          return res.status(400).json({ message: "Invalid project ID." });
        }
        const [rows] = await pool.query(
          `SELECT project_id, customer_id, project_name, plot_area, builtup_area, budget,
                  planning_focus, floors, bedrooms, bathrooms, parking, garden, location
           FROM projects
           WHERE project_id = ? AND customer_id = ?
           LIMIT 1`,
          [projectId, customerId]
        );
        if (rows.length === 0) {
          return res.status(404).json({ message: "Selected project not found." });
        }
        project = rows[0];
      } else if (body.newProject && typeof body.newProject === "object") {
        const check = validateNewProjectInput(body.newProject);
        if (check.valid) {
          project = check.value;
        }
      }

      const answers = sanitizeAnswers(body.answers);
      const customFocus = sanitizeString(body.customFocus, 500);
      const round = Math.max(1, Math.min(Number(body.round) || 1, 5));

      const result = await aiService.generateFollowUpQuestions({
        project,
        category,
        answers,
        round,
        customFocus,
      });

      return res.status(200).json({
        category,
        round,
        ...result,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Generates a structured AI home design plan + 2D SVG outline, and stores
   * the recommendation and cost estimate in MySQL scoped to the authenticated customer.
   */
  async function generateRecommendation(req, res, next) {
    try {
      const customerId = req.customer.customer_id;
      const body = req.body || {};
      const category = sanitizeString(body.category, 100);

      if (!category) {
        return res.status(400).json({ message: "Please select a design category." });
      }

      let existingProject = null;
      let newProjectData = null;

      if (body.projectId !== undefined && body.projectId !== null && body.projectId !== "") {
        const projectId = Number(body.projectId);
        if (!Number.isInteger(projectId) || projectId <= 0) {
          return res.status(400).json({ message: "Invalid project ID." });
        }
        const [rows] = await pool.query(
          `SELECT project_id, customer_id, project_name, plot_area, builtup_area, budget,
                  planning_focus, floors, bedrooms, bathrooms, parking, garden, location
           FROM projects
           WHERE project_id = ? AND customer_id = ?
           LIMIT 1`,
          [projectId, customerId]
        );
        if (rows.length === 0) {
          return res.status(404).json({ message: "Selected project not found." });
        }
        existingProject = rows[0];
      } else {
        const check = validateNewProjectInput(body.newProject);
        if (!check.valid) {
          return res.status(400).json({ message: check.error });
        }
        newProjectData = check.value;
      }

      const answers = sanitizeAnswers(body.answers);
      const customFocus = sanitizeString(body.customFocus, 500);
      const projectContext = existingProject || newProjectData;

      const plan = await aiService.generateHomeDesignPlan({
        project: projectContext,
        category,
        answers,
        customFocus,
      });

      const structuredPayload = {
        category,
        customFocus: customFocus || null,
        requirements_collected: answers,
        overview: plan.overview,
        architectural_suggestions: plan.architectural_suggestions,
        room_arrangements: plan.room_arrangements,
        floor_plan_description: plan.floor_plan_description,
        interior_suggestions: plan.interior_suggestions,
        exterior_suggestions: plan.exterior_suggestions,
        material_recommendations: plan.material_recommendations,
        cost_breakdown: plan.cost_breakdown,
        assumptions_and_limitations: plan.assumptions_and_limitations,
        floor_plan_outline: plan.floor_plan_outline,
      };

      const connection = await pool.getConnection();
      let projectId = existingProject ? existingProject.project_id : null;
      let recommendationId = null;
      let estimateId = null;

      try {
        await connection.beginTransaction();

        if (!projectId && newProjectData) {
          const [projResult] = await connection.query(
            `INSERT INTO projects (
               customer_id, project_name, plot_area, builtup_area, budget,
               planning_focus, floors, bedrooms, bathrooms, parking, garden, location
             )
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              customerId,
              newProjectData.project_name,
              newProjectData.plot_area,
              newProjectData.builtup_area,
              newProjectData.budget,
              newProjectData.planning_focus,
              newProjectData.floors,
              newProjectData.bedrooms,
              newProjectData.bathrooms,
              newProjectData.parking,
              newProjectData.garden,
              newProjectData.location,
            ]
          );
          projectId = projResult.insertId;
        }

        const [recResult] = await connection.query(
          `INSERT INTO ai_recommendations (
             project_id, customer_id, design_style, floor_plan,
             interior_suggestions, exterior_suggestions, material_suggestions,
             estimated_cost, ai_response
           )
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            projectId,
            customerId,
            plan.design_style,
            plan.floor_plan_description || plan.overview,
            joinTextList(plan.interior_suggestions) || null,
            joinTextList(plan.exterior_suggestions) || null,
            joinTextList(plan.material_recommendations) || null,
            plan.cost_breakdown.total_cost,
            JSON.stringify(structuredPayload),
          ]
        );
        recommendationId = recResult.insertId;

        const [estResult] = await connection.query(
          `INSERT INTO cost_estimates (
             project_id, customer_id, material_cost, labour_cost, interior_cost,
             electrical_cost, plumbing_cost, other_cost, total_cost
           )
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            projectId,
            customerId,
            plan.cost_breakdown.material_cost,
            plan.cost_breakdown.labour_cost,
            plan.cost_breakdown.interior_cost,
            plan.cost_breakdown.electrical_cost,
            plan.cost_breakdown.plumbing_cost,
            plan.cost_breakdown.other_cost,
            plan.cost_breakdown.total_cost,
          ]
        );
        estimateId = estResult.insertId;

        await connection.commit();
      } catch (txError) {
        await connection.rollback();
        throw txError;
      } finally {
        connection.release();
      }

      const [[recommendationRow]] = await pool.query(
        `SELECT r.recommendation_id, r.project_id, p.project_name, r.design_style,
                r.floor_plan, r.interior_suggestions, r.exterior_suggestions,
                r.material_suggestions, r.estimated_cost, r.ai_response, r.created_at,
                0 AS is_saved
         FROM ai_recommendations r
         INNER JOIN projects p ON p.project_id = r.project_id
         WHERE r.recommendation_id = ? AND r.customer_id = ?
         LIMIT 1`,
        [recommendationId, customerId]
      );

      const [[costEstimateRow]] = await pool.query(
        `SELECT estimate_id, project_id, material_cost, labour_cost, interior_cost,
                electrical_cost, plumbing_cost, other_cost, total_cost, created_at
         FROM cost_estimates
         WHERE estimate_id = ? AND customer_id = ?
         LIMIT 1`,
        [estimateId, customerId]
      );

      return res.status(201).json({
        message: "AI home design recommendation generated and saved.",
        recommendation: {
          ...recommendationRow,
          ai_response: parseAiResponseJson(recommendationRow.ai_response),
        },
        costEstimate: costEstimateRow,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Lists AI recommendations owned by the authenticated customer.
   */
  async function listRecommendations(req, res, next) {
    try {
      const customerId = req.customer.customer_id;
      const rawProjectId = req.query.projectId;
      const params = [customerId];
      let projectFilter = "";

      if (rawProjectId !== undefined && rawProjectId !== "") {
        const projectId = Number(rawProjectId);
        if (!Number.isInteger(projectId) || projectId <= 0) {
          return res.status(400).json({ message: "Invalid projectId filter." });
        }
        projectFilter = "AND r.project_id = ?";
        params.push(projectId);
      }

      const [rows] = await pool.query(
        `SELECT r.recommendation_id, r.project_id, p.project_name, r.design_style,
                r.floor_plan, r.interior_suggestions, r.exterior_suggestions,
                r.material_suggestions, r.estimated_cost, r.ai_response, r.created_at,
                CASE WHEN sd.saved_design_id IS NOT NULL THEN 1 ELSE 0 END AS is_saved
         FROM ai_recommendations r
         INNER JOIN projects p ON p.project_id = r.project_id
         LEFT JOIN saved_designs sd
           ON sd.recommendation_id = r.recommendation_id AND sd.customer_id = r.customer_id
         WHERE r.customer_id = ? ${projectFilter}
         ORDER BY r.created_at DESC`,
        params
      );

      const recommendations = rows.map((row) => ({
        ...row,
        ai_response: parseAiResponseJson(row.ai_response),
      }));

      return res.status(200).json({ recommendations });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Retrieves a single recommendation owned by the authenticated customer.
   */
  async function getRecommendationById(req, res, next) {
    try {
      const customerId = req.customer.customer_id;
      const recommendationId = Number(req.params.recommendationId);

      if (!Number.isInteger(recommendationId) || recommendationId <= 0) {
        return res.status(400).json({ message: "Invalid recommendation ID." });
      }

      const [rows] = await pool.query(
        `SELECT r.recommendation_id, r.project_id, p.project_name, r.design_style,
                r.floor_plan, r.interior_suggestions, r.exterior_suggestions,
                r.material_suggestions, r.estimated_cost, r.ai_response, r.created_at,
                CASE WHEN sd.saved_design_id IS NOT NULL THEN 1 ELSE 0 END AS is_saved
         FROM ai_recommendations r
         INNER JOIN projects p ON p.project_id = r.project_id
         LEFT JOIN saved_designs sd
           ON sd.recommendation_id = r.recommendation_id AND sd.customer_id = r.customer_id
         WHERE r.recommendation_id = ? AND r.customer_id = ?
         LIMIT 1`,
        [recommendationId, customerId]
      );

      if (rows.length === 0) {
        return res.status(404).json({ message: "Recommendation not found." });
      }

      return res.status(200).json({
        recommendation: {
          ...rows[0],
          ai_response: parseAiResponseJson(rows[0].ai_response),
        },
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Bookmarks an AI recommendation into saved_designs for the authenticated customer.
   */
  async function saveDesign(req, res, next) {
    try {
      const customerId = req.customer.customer_id;
      const recommendationId = Number(req.params.recommendationId);

      if (!Number.isInteger(recommendationId) || recommendationId <= 0) {
        return res.status(400).json({ message: "Invalid recommendation ID." });
      }

      const [owned] = await pool.query(
        "SELECT recommendation_id FROM ai_recommendations WHERE recommendation_id = ? AND customer_id = ? LIMIT 1",
        [recommendationId, customerId]
      );
      if (owned.length === 0) {
        return res.status(404).json({ message: "Recommendation not found." });
      }

      await pool.query(
        `INSERT IGNORE INTO saved_designs (customer_id, recommendation_id)
         VALUES (?, ?)`,
        [customerId, recommendationId]
      );

      const [[saved]] = await pool.query(
        `SELECT saved_design_id, customer_id, recommendation_id, saved_at
         FROM saved_designs
         WHERE customer_id = ? AND recommendation_id = ?
         LIMIT 1`,
        [customerId, recommendationId]
      );

      return res.status(200).json({
        message: "Design saved to your account.",
        savedDesign: saved,
      });
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Removes a bookmarked AI recommendation from saved_designs.
   */
  async function unsaveDesign(req, res, next) {
    try {
      const customerId = req.customer.customer_id;
      const recommendationId = Number(req.params.recommendationId);

      if (!Number.isInteger(recommendationId) || recommendationId <= 0) {
        return res.status(400).json({ message: "Invalid recommendation ID." });
      }

      const [result] = await pool.query(
        "DELETE FROM saved_designs WHERE customer_id = ? AND recommendation_id = ?",
        [customerId, recommendationId]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Saved design not found." });
      }

      return res.status(200).json({
        message: "Design removed from saved designs.",
      });
    } catch (error) {
      return next(error);
    }
  }

  return {
    getFollowUpQuestions,
    generateRecommendation,
    listRecommendations,
    getRecommendationById,
    saveDesign,
    unsaveDesign,
  };
}

module.exports = {
  createAiAssistantController,
  ...createAiAssistantController(),
};
