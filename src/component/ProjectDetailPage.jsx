import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchProjectById } from "../services/projectService";
import { fetchAiRecommendations } from "../services/aiAssistantService";
import { fetchDashboardCostEstimates } from "../services/dashboardService";
import "./DetailPages.css";

function formatInr(value) {
  const num = Number(value);
  return Number.isFinite(num) ? `₹${num.toLocaleString("en-IN")}` : "—";
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function ProjectDetailPage() {
  const { projectId } = useParams();

  const [project, setProject] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [estimates, setEstimates] = useState([]);
  const [compareIds, setCompareIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [projRes, recRes, estRes] = await Promise.all([
          fetchProjectById(projectId),
          fetchAiRecommendations(projectId),
          fetchDashboardCostEstimates(projectId),
        ]);
        if (!active) return;
        setProject(projRes.project || null);
        const recList = recRes.recommendations || [];
        setRecommendations(recList);
        setEstimates(estRes.costEstimates || []);
        setCompareIds(recList.slice(0, 2).map((r) => r.recommendation_id));
        setError("");
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load project history.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [projectId, reloadTick]);

  const handleRetry = () => {
    setError("");
    setLoading(true);
    setReloadTick((prev) => prev + 1);
  };

  const toggleCompare = (recId) => {
    setCompareIds((prev) => {
      if (prev.includes(recId)) {
        return prev.filter((id) => id !== recId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), recId];
      }
      return [...prev, recId];
    });
  };

  const comparedItems = recommendations.filter((r) =>
    compareIds.includes(r.recommendation_id)
  );

  return (
    <main className="dp-page">
      <div className="dp-container">
        <header className="dp-header">
          <div>
            <span className="dp-eyebrow">Project History &amp; Comparison</span>
            <h1>{project ? project.project_name : "Project Details"}</h1>
            <p className="dp-subtitle">
              Review requirements, compare regenerated AI architectural concepts, and
              inspect recorded preliminary cost estimates for this project.
            </p>
          </div>
          <div className="dp-actions">
            <Link to="/projects" className="dp-secondary-btn">
              ← All Projects
            </Link>
            {project && (
              <Link
                to="/ai-assistant"
                state={{ projectId: project.project_id }}
                className="dp-primary-btn"
              >
                ✦ Generate / Regenerate AI Plan
              </Link>
            )}
          </div>
        </header>

        {error && (
          <div className="dp-alert-error" role="alert">
            <span>{error}</span>
            <button type="button" className="dp-secondary-btn" onClick={handleRetry}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="dp-empty">
            <h3>Loading project history...</h3>
          </div>
        ) : !project ? (
          <div className="dp-empty">
            <h3>Project not found</h3>
            <p>This project could not be located in your account.</p>
            <Link to="/projects" className="dp-primary-btn">
              Back to My Projects
            </Link>
          </div>
        ) : (
          <>
            <section className="dp-card">
              <h2>Project Specifications</h2>
              <div className="dp-specs" style={{ marginTop: "12px" }}>
                <span>
                  <strong>Plot Area:</strong> {project.plot_area} sq ft
                </span>
                <span>
                  <strong>Budget:</strong> ₹{Number(project.budget).toLocaleString("en-IN")} Lakhs
                </span>
                <span>
                  <strong>Planning Focus:</strong> {project.planning_focus}
                </span>
                <span>
                  <strong>Floors:</strong> {project.floors}
                </span>
                <span>
                  <strong>Bedrooms:</strong> {project.bedrooms ?? "—"}
                </span>
                <span>
                  <strong>Bathrooms:</strong> {project.bathrooms ?? "—"}
                </span>
                <span>
                  <strong>Parking:</strong> {project.parking ? "Required" : "Not specified"}
                </span>
                <span>
                  <strong>Garden:</strong> {project.garden ? "Required" : "Not specified"}
                </span>
                <span>
                  <strong>Location:</strong> {project.location || "—"}
                </span>
                <span>
                  <strong>Created:</strong> {formatDate(project.created_at)}
                </span>
              </div>
            </section>

            <section className="dp-card">
              <div className="dp-item-top">
                <div>
                  <h2>AI Recommendations ({recommendations.length})</h2>
                  <p className="dp-subtitle">
                    Select up to 3 concepts to compare side by side, or open any plan
                    to inspect its 2D SVG blueprint.
                  </p>
                </div>
              </div>

              {recommendations.length === 0 ? (
                <div className="dp-empty" style={{ marginTop: "14px" }}>
                  <h3>No AI recommendations generated for this project yet</h3>
                  <p>
                    Launch the AI Design Assistant to answer tailored questions and
                    generate your first conceptual plan.
                  </p>
                  <Link
                    to="/ai-assistant"
                    state={{ projectId: project.project_id }}
                    className="dp-primary-btn"
                  >
                    Open AI Design Assistant
                  </Link>
                </div>
              ) : (
                <>
                  <div className="dp-grid" style={{ marginTop: "16px" }}>
                    {recommendations.map((rec) => {
                      const isCompared = compareIds.includes(rec.recommendation_id);
                      return (
                        <article
                          key={rec.recommendation_id}
                          className="dp-item-card"
                          style={{ background: "#F5F0E5" }}
                        >
                          <div>
                            <div className="dp-item-top" style={{ marginBottom: "8px" }}>
                              <h3>{rec.design_style}</h3>
                              {Boolean(rec.is_saved) && (
                                <span className="dp-pill rose">Saved</span>
                              )}
                            </div>
                            <p className="dp-subtitle" style={{ marginBottom: "10px" }}>
                              {rec.ai_response?.overview || rec.floor_plan}
                            </p>
                            <div className="dp-specs">
                              <span>
                                <strong>Preliminary Est.:</strong> {formatInr(rec.estimated_cost)}
                              </span>
                              <span>
                                <strong>Generated:</strong> {formatDate(rec.created_at)}
                              </span>
                            </div>
                          </div>

                          <div className="dp-actions">
                            <Link
                              to={`/recommendations/${rec.recommendation_id}`}
                              className="dp-primary-btn"
                            >
                              Open Full Plan →
                            </Link>
                            {recommendations.length > 1 && (
                              <button
                                type="button"
                                className={`dp-filter-btn ${isCompared ? "active" : ""}`}
                                onClick={() => toggleCompare(rec.recommendation_id)}
                              >
                                {isCompared ? "Comparing ✓" : "Compare"}
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {comparedItems.length >= 2 && (
                    <div style={{ marginTop: "24px" }}>
                      <h2>Side-by-Side Design Comparison</h2>
                      <div className="dp-compare-grid">
                        {comparedItems.map((item) => {
                          const ai = item.ai_response || {};
                          const outline = ai.floor_plan_outline;
                          return (
                            <div key={item.recommendation_id} className="dp-compare-col">
                              <span className="dp-pill sage">
                                Concept #{item.recommendation_id}
                              </span>
                              <h3>{item.design_style}</h3>
                              <p className="dp-subtitle">
                                <strong>Estimated Total:</strong>{" "}
                                {formatInr(item.estimated_cost)}
                              </p>
                              <p className="dp-subtitle">
                                <strong>2D Footprint:</strong>{" "}
                                {outline
                                  ? `${outline.canvasWidth} × ${outline.canvasHeight} ${outline.unit || "ft"} (${outline.rooms?.length || 0} zones)`
                                  : "—"}
                              </p>
                              <p className="dp-subtitle">
                                <strong>Materials:</strong>{" "}
                                {(ai.material_recommendations || [])
                                  .slice(0, 3)
                                  .map((m) => m.material)
                                  .join(", ") || "—"}
                              </p>
                              <Link
                                to={`/recommendations/${item.recommendation_id}`}
                                className="dp-secondary-btn"
                              >
                                Inspect 2D Outline →
                              </Link>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>

            <section className="dp-card">
              <h2>Recorded Cost Estimates ({estimates.length})</h2>
              {estimates.length === 0 ? (
                <p className="dp-subtitle" style={{ marginTop: "8px" }}>
                  No preliminary cost estimates recorded for this project yet.
                </p>
              ) : (
                <div className="dp-grid" style={{ marginTop: "14px" }}>
                  {estimates.map((est) => (
                    <article
                      key={est.estimate_id}
                      className="dp-item-card"
                      style={{ background: "#F5F0E5" }}
                    >
                      <div className="dp-item-top">
                        <h3>Estimate #{est.estimate_id}</h3>
                        <span className="dp-pill sage">
                          {formatInr(est.total_cost)}
                        </span>
                      </div>
                      <div className="dp-specs">
                        <span><strong>Materials:</strong> {formatInr(est.material_cost)}</span>
                        <span><strong>Labour:</strong> {formatInr(est.labour_cost)}</span>
                        <span><strong>Interior:</strong> {formatInr(est.interior_cost)}</span>
                        <span><strong>Electrical:</strong> {formatInr(est.electrical_cost)}</span>
                        <span><strong>Plumbing:</strong> {formatInr(est.plumbing_cost)}</span>
                        <span><strong>Other:</strong> {formatInr(est.other_cost)}</span>
                      </div>
                      <span className="dp-subtitle">
                        Recorded {formatDate(est.created_at)}
                      </span>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}

export default ProjectDetailPage;
