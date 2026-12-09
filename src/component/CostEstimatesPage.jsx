import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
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

const COST_CATEGORIES = [
  { key: "material_cost", label: "Materials", tone: "" },
  { key: "labour_cost", label: "Labour", tone: "sage" },
  { key: "interior_cost", label: "Interior", tone: "mauve" },
  { key: "electrical_cost", label: "Electrical", tone: "" },
  { key: "plumbing_cost", label: "Plumbing", tone: "sage" },
  { key: "other_cost", label: "Other / Contingency", tone: "mauve" },
];

function CostEstimatesPage() {
  const [estimates, setEstimates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await fetchDashboardCostEstimates();
        if (active) {
          setEstimates(data.costEstimates || []);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load cost estimates.");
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

  const projectOptions = useMemo(() => {
    const map = new Map();
    for (const est of estimates) {
      if (!map.has(est.project_id)) {
        map.set(est.project_id, est.project_name);
      }
    }
    return Array.from(map.entries());
  }, [estimates]);

  const filtered = useMemo(() => {
    if (projectFilter === "all") return estimates;
    return estimates.filter((e) => String(e.project_id) === projectFilter);
  }, [estimates, projectFilter]);

  return (
    <main className="dp-page">
      <div className="dp-container">
        <header className="dp-header">
          <div>
            <span className="dp-eyebrow">Budget &amp; Cost Breakdown</span>
            <h1>Preliminary Cost Estimates</h1>
            <p className="dp-subtitle">
              Compare category-wise construction cost allocations recorded across your
              AI design consultations.
            </p>
          </div>
          <div className="dp-actions dp-no-print">
            <Link to="/dashboard" className="dp-secondary-btn">
              ← Dashboard
            </Link>
            {filtered.length > 0 && (
              <button
                type="button"
                className="dp-secondary-btn"
                onClick={() => window.print()}
              >
                Print / Save PDF
              </button>
            )}
            <Link to="/ai-assistant" className="dp-primary-btn">
              ✦ Generate New Estimate
            </Link>
          </div>
        </header>

        <div className="dp-disclaimer">
          Preliminary Cost Guidance: All amounts shown here are approximate planning
          references derived during AI consultations and must be verified with a
          licensed contractor or quantity surveyor before construction.
        </div>

        {estimates.length > 0 && (
          <div className="dp-toolbar dp-no-print">
            <span className="dp-subtitle">
              Showing {filtered.length} estimate(s)
            </span>
            <select
              className="dp-select"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              aria-label="Filter estimates by project"
            >
              <option value="all">All Projects</option>
              {projectOptions.map(([id, name]) => (
                <option key={id} value={String(id)}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        )}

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
            <h3>Loading cost estimates...</h3>
          </div>
        ) : filtered.length === 0 ? (
          <div className="dp-empty">
            <h3>No cost estimates recorded yet</h3>
            <p>
              Generate an AI home design plan in the AI Assistant to store a detailed
              preliminary cost breakdown for your project.
            </p>
            <Link to="/ai-assistant" className="dp-primary-btn">
              Open AI Design Assistant
            </Link>
          </div>
        ) : (
          <div className="dp-grid">
            {filtered.map((est) => {
              const total = Math.max(Number(est.total_cost) || 0, 1);
              return (
                <article key={est.estimate_id} className="dp-item-card">
                  <div>
                    <div className="dp-item-top" style={{ marginBottom: "14px" }}>
                      <div>
                        <h3>{est.project_name}</h3>
                        <span className="dp-subtitle">
                          Estimate #{est.estimate_id} · {formatDate(est.created_at)}
                        </span>
                      </div>
                      <span className="dp-pill sage">{formatInr(est.total_cost)}</span>
                    </div>

                    <div className="dp-mini-list">
                      {COST_CATEGORIES.map((cat) => {
                        const amount = Number(est[cat.key]) || 0;
                        const pct = Math.min(100, Math.round((amount / total) * 100));
                        return (
                          <div key={cat.key} className="dp-bar-row">
                            <div className="dp-bar-label">
                              <span>{cat.label}</span>
                              <strong>
                                {formatInr(amount)} ({pct}%)
                              </strong>
                            </div>
                            <div className="dp-bar-track">
                              <div
                                className={`dp-bar-fill ${cat.tone}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="dp-actions dp-no-print">
                    <Link
                      to={`/projects/${est.project_id}`}
                      className="dp-secondary-btn"
                    >
                      View Project History →
                    </Link>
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

export default CostEstimatesPage;
