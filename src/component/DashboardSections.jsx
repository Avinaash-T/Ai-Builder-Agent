import { useState } from "react";
import { Link } from "react-router-dom";

function formatDate(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatCurrency(value) {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (Number.isNaN(num)) return "—";
  return `₹${num.toLocaleString("en-IN")}`;
}

export function EmptyState({ title, description, actionLabel, actionTo }) {
  return (
    <div className="dash-state-box">
      <h3>{title}</h3>
      <p>{description}</p>
      {actionLabel && actionTo && (
        <Link to={actionTo} className="dash-primary-btn">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

export function OverviewSection({ data, onNavigate }) {
  const stats = data?.stats || {
    totalProjects: 0,
    totalRecommendations: 0,
    savedDesigns: 0,
  };
  const recentProjects = data?.recentProjects || [];
  const recentActivity = data?.recentActivity || [];

  return (
    <>
      <div className="dash-kpi-grid">
        <div className="dash-kpi-card">
          <div>
            <div className="dash-kpi-label">Total Projects</div>
            <div className="dash-kpi-value">{stats.totalProjects}</div>
          </div>
          <div className="dash-kpi-icon" aria-hidden="true">⌂</div>
        </div>

        <div className="dash-kpi-card sage">
          <div>
            <div className="dash-kpi-label">Total AI Recommendations</div>
            <div className="dash-kpi-value">{stats.totalRecommendations}</div>
          </div>
          <div className="dash-kpi-icon" aria-hidden="true">✦</div>
        </div>

        <div className="dash-kpi-card">
          <div>
            <div className="dash-kpi-label">Saved Designs</div>
            <div className="dash-kpi-value">{stats.savedDesigns}</div>
          </div>
          <div className="dash-kpi-icon" aria-hidden="true">♡</div>
        </div>
      </div>

      <div className="dash-split-grid">
        <section className="dash-panel">
          <div className="dash-panel-header">
            <h2>Recent Projects</h2>
            <button
              type="button"
              className="dash-link-action"
              onClick={() => onNavigate("projects")}
            >
              View All →
            </button>
          </div>

          {recentProjects.length === 0 ? (
            <EmptyState
              title="No projects yet"
              description="Submit your plot size, budget, and preferences in the AI Planner to create your first home project."
              actionLabel="Start New Project"
              actionTo="/planner"
            />
          ) : (
            <div className="dash-list">
              {recentProjects.map((project) => (
                <div key={project.project_id} className="dash-list-row">
                  <div>
                    <h4>{project.project_name}</h4>
                    <p>
                      {project.planning_focus} · {project.floors} floor(s) · Budget{" "}
                      {formatCurrency(project.budget)}
                    </p>
                  </div>
                  <span className="dash-timestamp">
                    {formatDate(project.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="dash-panel">
          <div className="dash-panel-header">
            <h2>Recent Activity</h2>
            <button
              type="button"
              className="dash-link-action"
              onClick={() => onNavigate("recommendations")}
            >
              Recommendations →
            </button>
          </div>

          {recentActivity.length === 0 ? (
            <EmptyState
              title="No activity recorded yet"
              description="Your project creations, AI design generations, saved plans, and builder enquiries will appear here."
            />
          ) : (
            <div className="dash-list">
              {recentActivity.map((item, index) => (
                <div
                  key={`${item.activity_type}-${item.activity_at}-${index}`}
                  className="dash-list-row"
                >
                  <div>
                    <h4>{item.title}</h4>
                    <p>{item.detail}</p>
                  </div>
                  <span className="dash-timestamp">
                    {formatDate(item.activity_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

export function ProjectsSection({ projects }) {
  if (!projects || projects.length === 0) {
    return (
      <EmptyState
        title="You have no projects yet"
        description="Once you create a home plan in the AI Planner, your plot details, budget, and room counts will appear here."
        actionLabel="Create New Project"
        actionTo="/planner"
      />
    );
  }

  return (
    <>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "14px" }}>
        <Link to="/projects" className="dash-secondary-btn">
          Manage All Projects →
        </Link>
      </div>
      <div className="dash-card-grid">
        {projects.map((project) => (
          <article key={project.project_id} className="dash-item-card">
            <div className="dash-item-head">
              <h3>{project.project_name}</h3>
              <span className="dash-pill sage">{project.planning_focus}</span>
            </div>
            <div className="dash-specs">
              <span>
                <strong>Budget:</strong> {formatCurrency(project.budget)}
              </span>
              <span>
                <strong>Floors:</strong> {project.floors}
              </span>
              <span>
                <strong>Plot Area:</strong>{" "}
                {project.plot_area ? `${project.plot_area} sq ft` : "—"}
              </span>
              <span>
                <strong>Built-up:</strong>{" "}
                {project.builtup_area ? `${project.builtup_area} sq ft` : "—"}
              </span>
              <span>
                <strong>Bedrooms:</strong> {project.bedrooms ?? "—"}
              </span>
              <span>
                <strong>Bathrooms:</strong> {project.bathrooms ?? "—"}
              </span>
            </div>
            <div className="dash-item-head">
              <span className="dash-pill">
                {project.recommendation_count || 0} AI plan(s)
              </span>
              <span className="dash-timestamp">
                Created {formatDate(project.created_at)}
              </span>
            </div>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <Link to={`/projects/${project.project_id}`} className="dash-secondary-btn">
                View History →
              </Link>
              <Link
                to="/ai-assistant"
                state={{ projectId: project.project_id }}
                className="dash-primary-btn"
              >
                ✦ AI Design
              </Link>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

export function RecommendationsSection({ recommendations }) {
  if (!recommendations || recommendations.length === 0) {
    return (
      <EmptyState
        title="No AI recommendations yet"
        description="Launch the AI Home Design Assistant to answer tailored questions and generate a conceptual 2D plan, material list, and cost estimate."
        actionLabel="Open AI Design Assistant"
        actionTo="/ai-assistant"
      />
    );
  }

  return (
    <>
      <div className="dash-disclaimer">
        Preliminary AI Guidance: Floor-plan descriptions, material suggestions, and
        estimated costs shown here are preliminary concepts and not certified
        architectural drawings or verified builder quotations.
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "14px" }}>
        <Link to="/recommendations" className="dash-secondary-btn">
          Browse &amp; Filter All Recommendations →
        </Link>
      </div>
      <div className="dash-card-grid">
        {recommendations.map((rec) => (
          <article key={rec.recommendation_id} className="dash-item-card">
            <div className="dash-item-head">
              <h3>{rec.design_style || "AI Architectural Concept"}</h3>
              <span className={`dash-pill ${rec.is_saved ? "rose" : ""}`}>
                {rec.is_saved ? "Saved" : rec.project_name}
              </span>
            </div>
            <p className="dash-subtitle">
              <strong>Project:</strong> {rec.project_name}
            </p>
            {rec.floor_plan && (
              <p className="dash-subtitle">{rec.floor_plan}</p>
            )}
            <div className="dash-item-head">
              <span className="dash-pill sage">
                Est. {formatCurrency(rec.estimated_cost)}
              </span>
              <span className="dash-timestamp">
                {formatDate(rec.created_at)}
              </span>
            </div>
            <Link
              to={`/recommendations/${rec.recommendation_id}`}
              className="dash-secondary-btn"
            >
              View Full Plan &amp; 2D Blueprint →
            </Link>
          </article>
        ))}
      </div>
    </>
  );
}

export function SavedDesignsSection({ savedDesigns }) {
  if (!savedDesigns || savedDesigns.length === 0) {
    return (
      <EmptyState
        title="No saved designs yet"
        description="Bookmark AI recommendations you like so you can revisit and compare them anytime."
        actionLabel="Explore AI Planner"
        actionTo="/planner"
      />
    );
  }

  return (
    <div className="dash-card-grid">
      {savedDesigns.map((design) => (
        <article key={design.saved_design_id} className="dash-item-card">
          <div className="dash-item-head">
            <h3>{design.design_style || "Saved Home Design"}</h3>
            <span className="dash-pill rose">Saved</span>
          </div>
          <p className="dash-subtitle">
            <strong>Project:</strong> {design.project_name}
          </p>
          {design.floor_plan && (
            <p className="dash-subtitle">{design.floor_plan}</p>
          )}
          <div className="dash-item-head">
            <span className="dash-pill sage">
              Est. {formatCurrency(design.estimated_cost)}
            </span>
            <span className="dash-timestamp">
              Saved {formatDate(design.saved_at)}
            </span>
          </div>
          <Link
            to={`/recommendations/${design.recommendation_id}`}
            className="dash-secondary-btn"
          >
            View Full Plan &amp; 2D Blueprint →
          </Link>
        </article>
      ))}
    </div>
  );
}

export function CostEstimatesSection({ costEstimates }) {
  if (!costEstimates || costEstimates.length === 0) {
    return (
      <EmptyState
        title="No cost estimates recorded yet"
        description="Detailed material, labour, interior, electrical, and plumbing estimates linked to your projects will appear here."
        actionLabel="Plan a Project"
        actionTo="/planner"
      />
    );
  }

  return (
    <>
      <div className="dash-disclaimer">
        Preliminary Cost Guidance: All category amounts are approximate planning
        estimates and should be verified with a licensed contractor or quantity
        surveyor.
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "14px" }}>
        <Link to="/cost-estimates" className="dash-secondary-btn">
          Open Cost Breakdown View →
        </Link>
      </div>
      <div className="dash-card-grid">
        {costEstimates.map((est) => (
          <article key={est.estimate_id} className="dash-item-card">
            <div className="dash-item-head">
              <h3>{est.project_name}</h3>
              <span className="dash-pill sage">
                Total {formatCurrency(est.total_cost)}
              </span>
            </div>
            <div className="dash-specs">
              <span>
                <strong>Materials:</strong> {formatCurrency(est.material_cost)}
              </span>
              <span>
                <strong>Labour:</strong> {formatCurrency(est.labour_cost)}
              </span>
              <span>
                <strong>Interior:</strong> {formatCurrency(est.interior_cost)}
              </span>
              <span>
                <strong>Electrical:</strong> {formatCurrency(est.electrical_cost)}
              </span>
              <span>
                <strong>Plumbing:</strong> {formatCurrency(est.plumbing_cost)}
              </span>
              <span>
                <strong>Other:</strong> {formatCurrency(est.other_cost)}
              </span>
            </div>
            <div className="dash-item-head">
              <Link to={`/projects/${est.project_id}`} className="dash-secondary-btn">
                Project History →
              </Link>
              <span className="dash-timestamp">
                Recorded {formatDate(est.created_at)}
              </span>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

export function ChatHistorySection({ chats }) {
  if (!chats || chats.length === 0) {
    return (
      <EmptyState
        title="No AI chat history yet"
        description="Your questions and BUILD-KNOT AI construction assistant responses will be saved here for easy reference."
      />
    );
  }

  return (
    <div className="dash-list">
      {chats.map((chat) => (
        <article key={chat.chat_id} className="dash-panel">
          <div className="dash-panel-header">
            <span className="dash-pill">
              {chat.project_name || "General Architecture Query"}
            </span>
            <span className="dash-timestamp">{formatDate(chat.created_at)}</span>
          </div>
          <p className="dash-subtitle" style={{ marginBottom: "10px", color: "#292727" }}>
            <strong>You:</strong> {chat.user_message}
          </p>
          <p className="dash-subtitle">
            <strong>AI Assistant:</strong> {chat.ai_response}
          </p>
        </article>
      ))}
    </div>
  );
}

export function BuildersSection({ builders, enquiries }) {
  return (
    <div className="dash-list" style={{ gap: "24px" }}>
      <section className="dash-panel">
        <div className="dash-panel-header">
          <h2>Builders Directory</h2>
          <span className="dash-pill">{builders.length} available</span>
        </div>

        {builders.length === 0 ? (
          <EmptyState
            title="No builders in the directory yet"
            description="Verified construction partners added to the BUILD-KNOT database will be listed here."
          />
        ) : (
          <div className="dash-card-grid">
            {builders.map((builder) => (
              <article key={builder.builder_id} className="dash-item-card">
                <div className="dash-item-head">
                  <h3>{builder.company_name}</h3>
                  {Boolean(builder.is_saved) && (
                    <span className="dash-pill rose">Saved</span>
                  )}
                </div>
                <p className="dash-subtitle">
                  <strong>Lead:</strong> {builder.builder_name} · {builder.experience}{" "}
                  yrs experience
                </p>
                <p className="dash-subtitle">
                  {builder.city}, {builder.state}
                </p>
                {builder.description && (
                  <p className="dash-subtitle">{builder.description}</p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="dash-panel">
        <div className="dash-panel-header">
          <h2>Your Builder Enquiries</h2>
          <span className="dash-pill sage">{enquiries.length} sent</span>
        </div>

        {enquiries.length === 0 ? (
          <EmptyState
            title="No builder enquiries sent yet"
            description="When you contact a builder about one of your projects, your enquiry status will appear here."
          />
        ) : (
          <div className="dash-list">
            {enquiries.map((item) => (
              <div key={item.enquiry_id} className="dash-list-row">
                <div>
                  <h4>
                    {item.company_name}
                    {item.project_name ? ` · ${item.project_name}` : ""}
                  </h4>
                  <p>{item.message}</p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span className="dash-pill sage">{item.status}</span>
                  <div className="dash-timestamp" style={{ marginTop: "6px" }}>
                    {formatDate(item.created_at)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function ProfileSection({ customer, onUpdateProfile }) {
  const [form, setForm] = useState({
    fullName: customer?.full_name || "",
    phone: customer?.phone || "",
    city: customer?.city || "",
    state: customer?.state || "",
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (feedback.message) setFeedback({ type: "", message: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: "", message: "" });

    try {
      await onUpdateProfile({
        fullName: form.fullName.trim(),
        phone: form.phone.trim() || null,
        city: form.city.trim() || null,
        state: form.state.trim() || null,
      });
      setFeedback({
        type: "success",
        message: "Your profile has been updated.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: error.message || "Unable to update profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="dash-panel">
      <div className="dash-panel-header">
        <h2>My Profile</h2>
        <span className="dash-pill">Customer #{customer?.customer_id}</span>
      </div>

      {feedback.message && (
        <div
          className={`dash-alert ${
            feedback.type === "success" ? "dash-alert-success" : "dash-alert-error"
          }`}
          role="alert"
        >
          <span>{feedback.message}</span>
        </div>
      )}

      <form className="dash-profile-form" onSubmit={handleSubmit}>
        <div className="dash-form-field">
          <label htmlFor="profile-fullname">Full Name</label>
          <input
            id="profile-fullname"
            type="text"
            name="fullName"
            value={form.fullName}
            onChange={handleChange}
            required
          />
        </div>

        <div className="dash-form-field">
          <label htmlFor="profile-email">Email Address</label>
          <input
            id="profile-email"
            type="email"
            value={customer?.email || ""}
            disabled
          />
        </div>

        <div className="dash-form-field">
          <label htmlFor="profile-phone">Phone Number</label>
          <input
            id="profile-phone"
            type="tel"
            name="phone"
            placeholder="e.g. +91 98765 43210"
            value={form.phone}
            onChange={handleChange}
          />
        </div>

        <div className="dash-form-field">
          <label htmlFor="profile-city">City</label>
          <input
            id="profile-city"
            type="text"
            name="city"
            placeholder="e.g. Chennai"
            value={form.city}
            onChange={handleChange}
          />
        </div>

        <div className="dash-form-field full">
          <label htmlFor="profile-state">State</label>
          <input
            id="profile-state"
            type="text"
            name="state"
            placeholder="e.g. Tamil Nadu"
            value={form.state}
            onChange={handleChange}
          />
        </div>

        <div className="dash-form-field full">
          <button type="submit" className="dash-primary-btn" disabled={saving}>
            {saving ? "Saving Changes..." : "Save Profile Changes"}
          </button>
        </div>
      </form>
    </section>
  );
}
