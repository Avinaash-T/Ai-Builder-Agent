import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fetchDashboardProjects } from "../services/dashboardService";
import { deleteProjectById } from "../services/projectService";
import "./DetailPages.css";

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [focusFilter, setFocusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await fetchDashboardProjects();
        if (active) {
          setProjects(data.projects || []);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load your saved projects.");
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

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesFocus = focusFilter === "All" || p.planning_focus === focusFilter;
      const matchesSearch =
        !query ||
        String(p.project_name || "").toLowerCase().includes(query) ||
        String(p.location || "").toLowerCase().includes(query);
      return matchesFocus && matchesSearch;
    });
  }, [projects, focusFilter, search]);

  const handleDelete = async (projectId) => {
    setDeletingId(projectId);
    setError("");
    try {
      await deleteProjectById(projectId);
      setProjects((prev) => prev.filter((p) => p.project_id !== projectId));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err.message || "Unable to delete project.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="dp-page">
      <div className="dp-container">
        <header className="dp-header">
          <div>
            <span className="dp-eyebrow">Saved Projects</span>
            <h1>My Home Construction Projects</h1>
            <p className="dp-subtitle">
              Inspect saved plot specifications, view AI design history per project,
              or launch a new AI design consultation.
            </p>
          </div>
          <div className="dp-actions">
            <Link to="/dashboard" className="dp-secondary-btn">
              ← Dashboard
            </Link>
            <Link to="/planner" className="dp-primary-btn">
              + New Project
            </Link>
          </div>
        </header>

        <div className="dp-toolbar">
          <div className="dp-filter-tabs" role="group" aria-label="Filter by planning focus">
            {["All", "Interior", "Exterior", "Both"].map((focus) => (
              <button
                key={focus}
                type="button"
                className={`dp-filter-btn ${focusFilter === focus ? "active" : ""}`}
                onClick={() => setFocusFilter(focus)}
              >
                {focus}
              </button>
            ))}
          </div>

          <div className="dp-search-group">
            <input
              type="search"
              className="dp-input"
              placeholder="Search by project name or city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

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
            <h3>Loading your projects...</h3>
            <p>Fetching your saved BUILD-KNOT projects from MySQL.</p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="dp-empty">
            <h3>
              {projects.length === 0
                ? "No saved projects yet"
                : "No projects match your current filter"}
            </h3>
            <p>
              {projects.length === 0
                ? "Create your first project in the AI Planner to start organizing plans and estimates."
                : "Try clearing the search query or switching the planning focus filter."}
            </p>
            {projects.length === 0 && (
              <Link to="/planner" className="dp-primary-btn">
                Create New Project
              </Link>
            )}
          </div>
        ) : (
          <div className="dp-grid">
            {filteredProjects.map((project) => (
              <article key={project.project_id} className="dp-item-card">
                <div>
                  <div className="dp-item-top" style={{ marginBottom: "12px" }}>
                    <h3>{project.project_name}</h3>
                    <span className="dp-pill sage">{project.planning_focus}</span>
                  </div>

                  <div className="dp-specs">
                    <span>
                      <strong>Plot Area:</strong>{" "}
                      {project.plot_area ? `${project.plot_area} sq ft` : "—"}
                    </span>
                    <span>
                      <strong>Budget:</strong> ₹{Number(project.budget).toLocaleString("en-IN")} L
                    </span>
                    <span>
                      <strong>Floors:</strong> {project.floors}
                    </span>
                    <span>
                      <strong>Rooms:</strong> {project.bedrooms ?? "—"} Bed / {project.bathrooms ?? "—"} Bath
                    </span>
                    <span>
                      <strong>AI Plans:</strong> {project.recommendation_count || 0}
                    </span>
                    <span>
                      <strong>Created:</strong> {formatDate(project.created_at)}
                    </span>
                  </div>
                </div>

                <div className="dp-actions" style={{ justifyContent: "space-between" }}>
                  <div className="dp-actions">
                    <Link
                      to={`/projects/${project.project_id}`}
                      className="dp-secondary-btn"
                    >
                      View History →
                    </Link>
                    <Link
                      to="/ai-assistant"
                      state={{ projectId: project.project_id }}
                      className="dp-primary-btn"
                    >
                      ✦ AI Design
                    </Link>
                  </div>

                  {confirmDeleteId === project.project_id ? (
                    <div className="dp-actions">
                      <button
                        type="button"
                        className="dp-danger-btn"
                        disabled={deletingId === project.project_id}
                        onClick={() => handleDelete(project.project_id)}
                      >
                        {deletingId === project.project_id ? "Deleting..." : "Confirm"}
                      </button>
                      <button
                        type="button"
                        className="dp-secondary-btn"
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="dp-danger-btn"
                      onClick={() => setConfirmDeleteId(project.project_id)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

export default ProjectsPage;
