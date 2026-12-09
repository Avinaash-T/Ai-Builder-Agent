const { pool } = require("../config/db");

/**
 * Returns aggregated counts, recent projects, recent recommendations,
 * and recent activity for the authenticated customer.
 */
async function getOverview(req, res, next) {
  try {
    const customerId = req.customer.customer_id;

    const [
      [[projectCount]],
      [[recCount]],
      [[savedDesignCount]],
      [[estimateCount]],
      [[chatCount]],
      [recentProjects],
      [recentRecommendations],
      [recentActivity],
    ] = await Promise.all([
      pool.query(
        "SELECT COUNT(*) AS total FROM projects WHERE customer_id = ?",
        [customerId]
      ),
      pool.query(
        "SELECT COUNT(*) AS total FROM ai_recommendations WHERE customer_id = ?",
        [customerId]
      ),
      pool.query(
        "SELECT COUNT(*) AS total FROM saved_designs WHERE customer_id = ?",
        [customerId]
      ),
      pool.query(
        "SELECT COUNT(*) AS total FROM cost_estimates WHERE customer_id = ?",
        [customerId]
      ),
      pool.query(
        "SELECT COUNT(*) AS total FROM chat_history WHERE customer_id = ?",
        [customerId]
      ),
      pool.query(
        `SELECT project_id, project_name, plot_area, builtup_area, budget,
                planning_focus, floors, bedrooms, bathrooms, parking, garden,
                location, created_at, updated_at
         FROM projects
         WHERE customer_id = ?
         ORDER BY created_at DESC
         LIMIT 5`,
        [customerId]
      ),
      pool.query(
        `SELECT r.recommendation_id, r.project_id, p.project_name, r.design_style,
                r.estimated_cost, r.created_at
         FROM ai_recommendations r
         INNER JOIN projects p ON p.project_id = r.project_id
         WHERE r.customer_id = ?
         ORDER BY r.created_at DESC
         LIMIT 5`,
        [customerId]
      ),
      pool.query(
        `SELECT activity_type, title, detail, activity_at
         FROM (
           SELECT 'project' AS activity_type,
                  project_name AS title,
                  CONCAT(planning_focus, ' plan · ', floors, ' floor(s)') AS detail,
                  created_at AS activity_at
           FROM projects
           WHERE customer_id = ?

           UNION ALL

           SELECT 'recommendation' AS activity_type,
                  COALESCE(r.design_style, 'AI Home Recommendation') AS title,
                  CONCAT('Generated for ', p.project_name) AS detail,
                  r.created_at AS activity_at
           FROM ai_recommendations r
           INNER JOIN projects p ON p.project_id = r.project_id
           WHERE r.customer_id = ?

           UNION ALL

           SELECT 'saved_design' AS activity_type,
                  COALESCE(r.design_style, 'Saved AI Design') AS title,
                  CONCAT('Bookmarked from ', p.project_name) AS detail,
                  sd.saved_at AS activity_at
           FROM saved_designs sd
           INNER JOIN ai_recommendations r ON r.recommendation_id = sd.recommendation_id
           INNER JOIN projects p ON p.project_id = r.project_id
           WHERE sd.customer_id = ?

           UNION ALL

           SELECT 'estimate' AS activity_type,
                  'Cost Estimate Recorded' AS title,
                  CONCAT('Total ₹', FORMAT(ce.total_cost, 2), ' · ', p.project_name) AS detail,
                  ce.created_at AS activity_at
           FROM cost_estimates ce
           INNER JOIN projects p ON p.project_id = ce.project_id
           WHERE ce.customer_id = ?

           UNION ALL

           SELECT 'enquiry' AS activity_type,
                  CONCAT('Enquiry to ', b.company_name) AS title,
                  CONCAT('Status: ', be.status) AS detail,
                  be.created_at AS activity_at
           FROM builder_enquiries be
           INNER JOIN builders b ON b.builder_id = be.builder_id
           WHERE be.customer_id = ?
         ) AS combined_activity
         ORDER BY activity_at DESC
         LIMIT 8`,
        [customerId, customerId, customerId, customerId, customerId]
      ),
    ]);

    return res.status(200).json({
      stats: {
        totalProjects: Number(projectCount.total) || 0,
        totalRecommendations: Number(recCount.total) || 0,
        savedDesigns: Number(savedDesignCount.total) || 0,
        totalCostEstimates: Number(estimateCount.total) || 0,
        totalChats: Number(chatCount.total) || 0,
      },
      recentProjects,
      recentRecommendations,
      recentActivity,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns all projects belonging to the authenticated customer.
 */
async function getProjects(req, res, next) {
  try {
    const customerId = req.customer.customer_id;

    const [projects] = await pool.query(
      `SELECT p.project_id, p.project_name, p.plot_area, p.builtup_area, p.budget,
              p.planning_focus, p.floors, p.bedrooms, p.bathrooms, p.parking, p.garden,
              p.location, p.created_at, p.updated_at,
              COUNT(r.recommendation_id) AS recommendation_count
       FROM projects p
       LEFT JOIN ai_recommendations r ON r.project_id = p.project_id
       WHERE p.customer_id = ?
       GROUP BY p.project_id
       ORDER BY p.created_at DESC`,
      [customerId]
    );

    return res.status(200).json({ projects });
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns all AI recommendations belonging to the authenticated customer.
 */
async function getRecommendations(req, res, next) {
  try {
    const customerId = req.customer.customer_id;

    const [recommendations] = await pool.query(
      `SELECT r.recommendation_id, r.project_id, p.project_name, r.design_style,
              r.floor_plan, r.interior_suggestions, r.exterior_suggestions,
              r.material_suggestions, r.estimated_cost, r.ai_response, r.created_at,
              CASE WHEN sd.saved_design_id IS NOT NULL THEN 1 ELSE 0 END AS is_saved
       FROM ai_recommendations r
       INNER JOIN projects p ON p.project_id = r.project_id
       LEFT JOIN saved_designs sd
         ON sd.recommendation_id = r.recommendation_id AND sd.customer_id = r.customer_id
       WHERE r.customer_id = ?
       ORDER BY r.created_at DESC`,
      [customerId]
    );

    return res.status(200).json({ recommendations });
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns all saved AI designs belonging to the authenticated customer.
 */
async function getSavedDesigns(req, res, next) {
  try {
    const customerId = req.customer.customer_id;

    const [savedDesigns] = await pool.query(
      `SELECT sd.saved_design_id, sd.saved_at, r.recommendation_id, r.project_id,
              p.project_name, r.design_style, r.floor_plan, r.interior_suggestions,
              r.exterior_suggestions, r.material_suggestions, r.estimated_cost
       FROM saved_designs sd
       INNER JOIN ai_recommendations r ON r.recommendation_id = sd.recommendation_id
       INNER JOIN projects p ON p.project_id = r.project_id
       WHERE sd.customer_id = ?
       ORDER BY sd.saved_at DESC`,
      [customerId]
    );

    return res.status(200).json({ savedDesigns });
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns all cost estimates belonging to the authenticated customer.
 */
async function getCostEstimates(req, res, next) {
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
      projectFilter = "AND ce.project_id = ?";
      params.push(projectId);
    }

    const [costEstimates] = await pool.query(
      `SELECT ce.estimate_id, ce.project_id, p.project_name, ce.material_cost,
              ce.labour_cost, ce.interior_cost, ce.electrical_cost, ce.plumbing_cost,
              ce.other_cost, ce.total_cost, ce.created_at
       FROM cost_estimates ce
       INNER JOIN projects p ON p.project_id = ce.project_id
       WHERE ce.customer_id = ? ${projectFilter}
       ORDER BY ce.created_at DESC`,
      params
    );

    return res.status(200).json({ costEstimates });
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns AI assistant chat history for the authenticated customer.
 */
async function getChatHistory(req, res, next) {
  try {
    const customerId = req.customer.customer_id;

    const [chats] = await pool.query(
      `SELECT ch.chat_id, ch.project_id, p.project_name, ch.user_message,
              ch.ai_response, ch.created_at
       FROM chat_history ch
       LEFT JOIN projects p ON p.project_id = ch.project_id
       WHERE ch.customer_id = ?
       ORDER BY ch.created_at DESC`,
      [customerId]
    );

    return res.status(200).json({ chats });
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns builders directory along with saved status and the customer's enquiries.
 */
async function getBuildersData(req, res, next) {
  try {
    const customerId = req.customer.customer_id;

    const [[builders], [enquiries]] = await Promise.all([
      pool.query(
        `SELECT b.builder_id, b.builder_name, b.company_name, b.email, b.phone,
                b.city, b.state, b.experience, b.description, b.created_at,
                CASE WHEN sb.id IS NOT NULL THEN 1 ELSE 0 END AS is_saved
         FROM builders b
         LEFT JOIN saved_builders sb
           ON sb.builder_id = b.builder_id AND sb.customer_id = ?
         ORDER BY is_saved DESC, b.experience DESC, b.created_at DESC`,
        [customerId]
      ),
      pool.query(
        `SELECT be.enquiry_id, be.builder_id, b.builder_name, b.company_name,
                be.project_id, p.project_name, be.message, be.status, be.created_at
         FROM builder_enquiries be
         INNER JOIN builders b ON b.builder_id = be.builder_id
         LEFT JOIN projects p ON p.project_id = be.project_id
         WHERE be.customer_id = ?
         ORDER BY be.created_at DESC`,
        [customerId]
      ),
    ]);

    return res.status(200).json({ builders, enquiries });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getOverview,
  getProjects,
  getRecommendations,
  getSavedDesigns,
  getCostEstimates,
  getChatHistory,
  getBuildersData,
};
