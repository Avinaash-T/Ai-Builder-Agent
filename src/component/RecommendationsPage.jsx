import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchAiRecommendations,
  saveAiDesign,
  unsaveAiDesign,
} from "../services/aiAssistantService";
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

function RecommendationsPage() {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [togglingId, setTogglingId] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await fetchAiRecommendations();
        if (active) {
          setRecommendations(data.recommendations || []);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load AI recommendations.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const handleRetry = () => {
    setError("");
    setLoading(true);
    setReloadTick((prev) => prev + 1);
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return recommendations.filter((rec) => {
      const matchesTab = tab === "all" || Boolean(rec.is_saved);
      const matchesSearch =
        !query ||
        String(rec.design_style || "").toLowerCase().includes(query) ||
        String(rec.project_name || "").toLowerCase().includes(query);
      return matchesTab && matchesSearch;
    });
  }, [recommendations, tab, search]);

  const handleToggleSave = async (rec) => {
    setTogglingId(rec.recommendation_id);
    setError("");
    try {
      if (rec.is_saved) {
        await unsaveAiDesign(rec.recommendation_id);
      } else {
        await saveAiDesign(rec.recommendation_id);
      }
      const nextSaved = rec.is_saved ? 0 : 1;
      setRecommendations((prev) =>
        prev.map((item) =>
          item.recommendation_id === rec.recommendation_id
            ? { ...item, is_saved: nextSaved }
            : item
        )
      );
    } catch (err) {
      setError(err.message || "Unable to update saved design status.");
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <main className="dp-page">
      <div className="dp-container">
        <header className="dp-header">
          <div>
            <span className="dp-eyebrow">AI Recommendations &amp; Saved Designs</span>
            <h1>Your Conceptual Home Designs</h1>
            <p className="dp-subtitle">
              Browse all AI-generated designs or filter to your saved bookmarks,
              inspect 2D floor plans, and export printable reports.
            </p>
          </div>
          <div className="dp-actions">
            <Link to="/dashboard" className="dp-secondary-btn">
              ← Dashboard
            </Link>
            <Link to="/ai-assistant" className="dp-primary-btn">
              ✦ New AI Design
            </Link>
          </div>
        </header>

        <div className="dp-disclaimer">
          Preliminary Guidance: All architectural layouts, room arrangements, and
          cost estimates are conceptual planning aids, not certified architectural
          drawings or verified contractor quotes.
        </div>

        <div className="dp-toolbar">
          <div className="dp-filter-tabs">
            <button
              type="button"
              className={`dp-filter-btn ${tab === "all" ? "active" : ""}`}
              onClick={() => setTab("all")}
            >
              All Recommendations ({recommendations.length})
            </button>
            <button
              type="button"
              className={`dp-filter-btn ${tab === "saved" ? "active" : ""}`}
              onClick={() => setTab("saved")}
            >
              Saved Designs ({recommendations.filter((r) => Boolean(r.is_saved)).length})
            </button>
          </div>

          <div className="dp-search-group">
            <input
              type="search"
              className="dp-input"
              placeholder="Search by style or project..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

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
            <h3>Loading recommendations...</h3>
          </div>
        ) : filtered.length === 0 ? (
          <div className="dp-empty">
            <h3>
              {tab === "saved"
                ? "No saved designs yet"
                : "No AI recommendations generated yet"}
            </h3>
            <p>
              {tab === "saved"
                ? "Bookmark any AI recommendation you like to compare and revisit it easily."
                : "Launch the AI Home Design Assistant to generate your first concept and 2D outline."}
            </p>
            <Link to="/ai-assistant" className="dp-primary-btn">
              Open AI Design Assistant
            </Link>
          </div>
        ) : (
          <div className="dp-grid">
            {filtered.map((rec) => {
              const outline = rec.ai_response?.floor_plan_outline;
              return (
                <article key={rec.recommendation_id} className="dp-item-card">
                  <div>
                    <div className="dp-item-top" style={{ marginBottom: "10px" }}>
                      <h3>{rec.design_style}</h3>
                      <span className={`dp-pill ${rec.is_saved ? "rose" : "sage"}`}>
                        {rec.is_saved ? "Saved" : rec.ai_response?.category || "AI Concept"}
                      </span>
                    </div>

                    <p className="dp-subtitle" style={{ marginBottom: "10px" }}>
                      <strong>Project:</strong> {rec.project_name}
                    </p>
                    <p className="dp-subtitle" style={{ marginBottom: "12px" }}>
                      {rec.ai_response?.overview || rec.floor_plan}
                    </p>

                    <div className="dp-specs">
                      <span>
                        <strong>Est. Total:</strong> {formatInr(rec.estimated_cost)}
                      </span>
                      <span>
                        <strong>2D Zones:</strong> {outline?.rooms?.length || 0}
                      </span>
                      <span>
                        <strong>Created:</strong> {formatDate(rec.created_at)}
                      </span>
                    </div>
                  </div>

                  <div className="dp-actions" style={{ justifyContent: "space-between" }}>
                    <Link
                      to={`/recommendations/${rec.recommendation_id}`}
                      className="dp-primary-btn"
                    >
                      View Full Plan →
                    </Link>

                    <button
                      type="button"
                      className={`dp-save-btn ${rec.is_saved ? "saved" : ""}`}
                      disabled={togglingId === rec.recommendation_id}
                      onClick={() => handleToggleSave(rec)}
                    >
                      {rec.is_saved ? "✓ Saved" : "♡ Save"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

export default RecommendationsPage;
