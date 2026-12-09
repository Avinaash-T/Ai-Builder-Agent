import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import FloorPlanSvg from "./FloorPlanSvg";
import {
  fetchAiRecommendationById,
  saveAiDesign,
  unsaveAiDesign,
} from "../services/aiAssistantService";
import "./AiAssistant.css";
import "./DetailPages.css";

function formatInr(value) {
  const num = Number(value);
  return Number.isFinite(num) ? `₹${num.toLocaleString("en-IN")}` : "—";
}

function RecommendationDetailPage() {
  const { recommendationId } = useParams();

  const [recommendation, setRecommendation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await fetchAiRecommendationById(recommendationId);
        if (active) {
          setRecommendation(data.recommendation || null);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load recommendation details.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [recommendationId, reloadTick]);

  const handleRetry = () => {
    setError("");
    setLoading(true);
    setReloadTick((prev) => prev + 1);
  };

  const handleToggleSave = async () => {
    if (!recommendation || saving) return;
    setSaving(true);
    setError("");
    try {
      if (recommendation.is_saved) {
        await unsaveAiDesign(recommendation.recommendation_id);
      } else {
        await saveAiDesign(recommendation.recommendation_id);
      }
      setRecommendation((prev) =>
        prev ? { ...prev, is_saved: prev.is_saved ? 0 : 1 } : prev
      );
    } catch (err) {
      setError(err.message || "Unable to update saved state.");
    } finally {
      setSaving(false);
    }
  };

  const ai = recommendation?.ai_response || {};
  const cost = ai.cost_breakdown || {};

  return (
    <main className="dp-page">
      <div className="dp-container">
        <header className="dp-header">
          <div>
            <span className="dp-eyebrow">
              {ai.category || "AI Design Report"}
              {recommendation ? ` · ${recommendation.project_name}` : ""}
            </span>
            <h1>{recommendation?.design_style || "AI Design Recommendation"}</h1>
          </div>

          <div className="dp-actions dp-no-print">
            <Link to="/recommendations" className="dp-secondary-btn">
              ← All Designs
            </Link>
            {recommendation && (
              <>
                <Link
                  to={`/projects/${recommendation.project_id}`}
                  className="dp-secondary-btn"
                >
                  Project History
                </Link>
                <button
                  type="button"
                  className={`dp-save-btn ${recommendation.is_saved ? "saved" : ""}`}
                  disabled={saving}
                  onClick={handleToggleSave}
                >
                  {recommendation.is_saved ? "✓ Saved to Account" : "♡ Save Design"}
                </button>
                <button
                  type="button"
                  className="dp-primary-btn"
                  onClick={() => window.print()}
                >
                  Print / Save PDF
                </button>
              </>
            )}
          </div>
        </header>

        {error && (
          <div className="dp-alert-error" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="dp-secondary-btn"
              onClick={handleRetry}
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="dp-empty">
            <h3>Loading recommendation report...</h3>
          </div>
        ) : !recommendation ? (
          <div className="dp-empty">
            <h3>Recommendation not found</h3>
            <p>This recommendation could not be found in your account.</p>
            <Link to="/recommendations" className="dp-primary-btn">
              Back to Recommendations
            </Link>
          </div>
        ) : (
          <>
            <div className="dp-disclaimer">
              Preliminary Guidance Notice: This conceptual 2D plan, material list,
              and cost estimate are for preliminary planning only and do not constitute
              certified architectural drawings or verified builder quotations.
            </div>

            <section className="dp-card">
              <h2>Design Overview</h2>
              <p className="dp-subtitle" style={{ color: "#292727", marginBottom: "10px" }}>
                {ai.overview || recommendation.floor_plan}
              </p>
              {ai.floor_plan_description && (
                <p className="dp-subtitle">{ai.floor_plan_description}</p>
              )}
            </section>

            <section className="dp-card">
              <FloorPlanSvg outline={ai.floor_plan_outline} />
            </section>

            <div className="dp-two-col">
              <section className="dp-card">
                <h2>Architectural Suggestions</h2>
                <ul className="dp-bullets">
                  {(ai.architectural_suggestions || []).map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </section>

              <section className="dp-card">
                <h2>Room Arrangements</h2>
                <div className="dp-mini-list">
                  {(ai.room_arrangements || []).map((room, idx) => (
                    <div key={idx} className="dp-mini-row">
                      <strong>
                        {room.room} · {room.dimensions}
                      </strong>
                      <span>
                        {room.placement} — {room.notes}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {Array.isArray(ai.interior_suggestions) &&
                ai.interior_suggestions.length > 0 && (
                  <section className="dp-card">
                    <h2>Interior Suggestions</h2>
                    <ul className="dp-bullets">
                      {ai.interior_suggestions.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </section>
                )}

              {Array.isArray(ai.exterior_suggestions) &&
                ai.exterior_suggestions.length > 0 && (
                  <section className="dp-card">
                    <h2>Exterior Suggestions</h2>
                    <ul className="dp-bullets">
                      {ai.exterior_suggestions.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </section>
                )}
            </div>

            <section className="dp-card">
              <h2>Material Recommendations</h2>
              <div className="dp-mini-list">
                {(ai.material_recommendations || []).map((mat, idx) => (
                  <div key={idx} className="dp-mini-row">
                    <strong>
                      {mat.element}: {mat.material}
                    </strong>
                    <span>{mat.rationale}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="dp-card">
              <h2>Preliminary Cost Breakdown</h2>
              <p className="dp-subtitle" style={{ marginBottom: "14px" }}>
                {cost.budget_guidance ||
                  "Approximate preliminary cost allocation based on project inputs."}
              </p>
              <div className="dp-specs">
                <span><strong>Materials:</strong> {formatInr(cost.material_cost)}</span>
                <span><strong>Labour:</strong> {formatInr(cost.labour_cost)}</span>
                <span><strong>Interior:</strong> {formatInr(cost.interior_cost)}</span>
                <span><strong>Electrical:</strong> {formatInr(cost.electrical_cost)}</span>
                <span><strong>Plumbing:</strong> {formatInr(cost.plumbing_cost)}</span>
                <span><strong>Other:</strong> {formatInr(cost.other_cost)}</span>
                <span>
                  <strong>Preliminary Total:</strong>{" "}
                  {formatInr(cost.total_cost || recommendation.estimated_cost)}
                </span>
              </div>
            </section>

            <section className="dp-card">
              <h2>Design Assumptions &amp; Limitations</h2>
              <ul className="dp-bullets">
                {(ai.assumptions_and_limitations || []).map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </main>
  );
}

export default RecommendationDetailPage;
