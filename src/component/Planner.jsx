import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "./Planner.css";
import { useAuth } from "../context/useAuth";
import { createProject } from "../services/projectService";

const INITIAL_FORM = {
  sqft: "",
  planType: "Interior",
  floors: "1",
  budget: "",
  bedrooms: "",
  bathrooms: "",
  parking: false,
  garden: false,
};

function Planner() {
  const location = useLocation();
  const { customer, authLoading } = useAuth();

  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [status, setStatus] = useState({ type: "", message: "", project: null });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (status.message) {
      setStatus({ type: "", message: "", project: null });
    }
  };

  const validateForm = () => {
    const errors = {};
    const sqft = Number(form.sqft);
    const budget = Number(form.budget);
    const floors = Number(form.floors);

    if (!form.sqft || !Number.isFinite(sqft) || sqft <= 0 || sqft > 1000000) {
      errors.sqft = "Enter a valid plot/built-up area greater than 0 sq ft.";
    }

    if (!form.budget || !Number.isFinite(budget) || budget <= 0 || budget > 1000000000) {
      errors.budget = "Enter a valid budget greater than 0.";
    }

    if (!Number.isInteger(floors) || floors < 1 || floors > 10) {
      errors.floors = "Select a valid number of floors.";
    }

    if (form.bedrooms !== "") {
      const bedrooms = Number(form.bedrooms);
      if (!Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 50) {
        errors.bedrooms = "Bedrooms must be a whole number between 0 and 50.";
      }
    }

    if (form.bathrooms !== "") {
      const bathrooms = Number(form.bathrooms);
      if (!Number.isInteger(bathrooms) || bathrooms < 0 || bathrooms > 50) {
        errors.bathrooms = "Bathrooms must be a whole number between 0 and 50.";
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submitting || authLoading) {
      return;
    }

    if (!customer) {
      setStatus({
        type: "error",
        message: "Please sign in to save your home planning requirements.",
        project: null,
      });
      return;
    }

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    setStatus({ type: "", message: "", project: null });

    try {
      const data = await createProject({
        sqft: Number(form.sqft),
        budget: Number(form.budget),
        planType: form.planType,
        floors: Number(form.floors),
        bedrooms: form.bedrooms === "" ? null : Number(form.bedrooms),
        bathrooms: form.bathrooms === "" ? null : Number(form.bathrooms),
        parking: form.parking,
        garden: form.garden,
      });

      setForm(INITIAL_FORM);
      setFieldErrors({});
      setStatus({
        type: "success",
        message: `Project "${data.project?.project_name || "Your home plan"}" has been saved to your account.`,
        project: data.project || null,
      });
    } catch (error) {
      setStatus({
        type: "error",
        message: error.message || "Unable to save project details. Please try again.",
        project: null,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="planner" className="planner-section">
      <div className="planner-container">
        <div className="planner-heading">
          <span className="eyebrow">
            ● Step 01 — Tell Us Your Vision
          </span>

          <h2>AI Home Planner</h2>

          <p>
            Answer a few quick questions and let the AI draft your plan.
          </p>
        </div>

        <form className="planner-form" onSubmit={handleSubmit} noValidate>
          {!authLoading && !customer && (
            <div className="planner-status planner-status-info" role="status">
              <span>Sign in to save your project requirements to your BUILD-KNOT account.</span>
              <Link
                to="/signin"
                state={{ from: location }}
                className="planner-status-link"
              >
                Sign In →
              </Link>
            </div>
          )}

          {status.message && (
            <div
              className={`planner-status ${
                status.type === "success"
                  ? "planner-status-success"
                  : "planner-status-error"
              }`}
              role="alert"
            >
              <span>{status.message}</span>
              {status.type === "success" ? (
                <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
                  <Link
                    to="/ai-assistant"
                    state={{ projectId: status.project?.project_id }}
                    className="planner-status-link"
                  >
                    Open AI Design Assistant →
                  </Link>
                  <Link to="/dashboard" className="planner-status-link">
                    View in My Projects →
                  </Link>
                </div>
              ) : (
                !customer && (
                  <Link
                    to="/signin"
                    state={{ from: location }}
                    className="planner-status-link"
                  >
                    Sign In →
                  </Link>
                )
              )}
            </div>
          )}

          <div className="form-grid">

            <div className="field">
              <label>Plot / Built-up Area (sq ft)</label>

              <input
                type="number"
                name="sqft"
                placeholder="e.g. 2400"
                min="1"
                value={form.sqft}
                onChange={handleChange}
                required
              />
              {fieldErrors.sqft && (
                <span className="planner-field-error">{fieldErrors.sqft}</span>
              )}
            </div>

            <div className="field">
              <label>Budget (₹ in Lakhs)</label>

              <input
                type="number"
                name="budget"
                placeholder="e.g. 35"
                min="1"
                value={form.budget}
                onChange={handleChange}
                required
              />
              {fieldErrors.budget && (
                <span className="planner-field-error">{fieldErrors.budget}</span>
              )}
            </div>

            <div className="field">
              <label>Planning Focus</label>

              <select
                name="planType"
                value={form.planType}
                onChange={handleChange}
              >
                <option>Interior</option>
                <option>Exterior</option>
                <option>Both Interior &amp; Exterior</option>
              </select>
            </div>

            <div className="field">
              <label>Number of Floors</label>

              <select
                name="floors"
                value={form.floors}
                onChange={handleChange}
              >
                <option value="1">1 — Single Storey</option>
                <option value="2">2 — Duplex</option>
                <option value="3">3 — Triplex</option>
              </select>
              {fieldErrors.floors && (
                <span className="planner-field-error">{fieldErrors.floors}</span>
              )}
            </div>

            <div className="field">
              <label>Bedrooms</label>

              <input
                type="number"
                name="bedrooms"
                placeholder="e.g. 3"
                min="0"
                value={form.bedrooms}
                onChange={handleChange}
              />
              {fieldErrors.bedrooms && (
                <span className="planner-field-error">{fieldErrors.bedrooms}</span>
              )}
            </div>

            <div className="field">
              <label>Bathrooms</label>

              <input
                type="number"
                name="bathrooms"
                placeholder="e.g. 2"
                min="0"
                value={form.bathrooms}
                onChange={handleChange}
              />
              {fieldErrors.bathrooms && (
                <span className="planner-field-error">{fieldErrors.bathrooms}</span>
              )}
            </div>

          </div>

          <div className="checkbox-row">

            <label className="checkbox-field">
              <input
                type="checkbox"
                name="parking"
                checked={form.parking}
                onChange={handleChange}
              />

              Parking Required
            </label>

            <label className="checkbox-field">
              <input
                type="checkbox"
                name="garden"
                checked={form.garden}
                onChange={handleChange}
              />

              Garden Required
            </label>

          </div>

          <button
            type="submit"
            className="btn-generate"
            disabled={submitting || authLoading}
          >
            {submitting ? "Saving Project..." : "✦ Generate AI Plan"}
          </button>
        </form>
      </div>
    </section>
  );
}

export default Planner;
