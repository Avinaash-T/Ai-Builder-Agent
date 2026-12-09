import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import FloorPlanSvg from "./FloorPlanSvg";
import { fetchCustomerProjects } from "../services/projectService";
import {
  fetchAiRecommendations,
  generateAiRecommendation,
  requestFollowUpQuestions,
  saveAiDesign,
  unsaveAiDesign,
} from "../services/aiAssistantService";
import "./AiAssistant.css";

const DESIGN_CATEGORIES = [
  "Complete house planning",
  "Architectural design",
  "Interior design",
  "Exterior design",
  "Individual room design",
  "Kitchen design",
  "Living room design",
  "Bedroom design",
  "Bathroom design",
  "Other custom requirements",
];

function formatInr(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "—";
  return `₹${num.toLocaleString("en-IN")}`;
}

function AiAssistant() {
  const location = useLocation();
  const initialProjectId = location.state?.projectId ? String(location.state.projectId) : "";

  const [projects, setProjects] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [projectMode, setProjectMode] = useState("existing");
  const [selectedProjectId, setSelectedProjectId] = useState(initialProjectId);
  const [newProject, setNewProject] = useState({
    projectName: "",
    sqft: "",
    budget: "",
    planType: "Both",
    floors: "1",
    bedrooms: "",
    bathrooms: "",
    location: "",
  });

  const [category, setCategory] = useState("Complete house planning");
  const [customFocus, setCustomFocus] = useState("");

  const [stage, setStage] = useState(1);
  const [round, setRound] = useState(1);
  const [questionPromptSummary, setQuestionPromptSummary] = useState("");
  const [questions, setQuestions] = useState([]);
  const [currentAnswers, setCurrentAnswers] = useState({});
  const [collectedAnswers, setCollectedAnswers] = useState([]);
  const [readyToGenerate, setReadyToGenerate] = useState(false);

  const [activeRec, setActiveRec] = useState(null);
  const [busyMessage, setBusyMessage] = useState("");
  const [error, setError] = useState("");
  const [savingDesign, setSavingDesign] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadInitial() {
      try {
        const [projRes, recRes] = await Promise.all([
          fetchCustomerProjects(),
          fetchAiRecommendations(),
        ]);

        if (!active) return;
        const projList = projRes.projects || [];
        const recList = recRes.recommendations || [];
        setProjects(projList);
        setRecommendations(recList);

        if (initialProjectId && projList.some((p) => String(p.project_id) === initialProjectId)) {
          setProjectMode("existing");
          setSelectedProjectId(initialProjectId);
        } else if (projList.length > 0) {
          setProjectMode("existing");
          setSelectedProjectId(String(projList[0].project_id));
        } else {
          setProjectMode("new");
        }

        if (recList.length > 0) {
          setActiveRec(recList[0]);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load your projects and AI recommendations.");
        }
      } finally {
        if (active) setLoadingInit(false);
      }
    }

    loadInitial();
    return () => {
      active = false;
    };
  }, [initialProjectId]);

  const buildProjectPayload = () => {
    if (projectMode === "existing" && selectedProjectId) {
      return { projectId: Number(selectedProjectId) };
    }
    return {
      newProject: {
        projectName: newProject.projectName.trim(),
        sqft: Number(newProject.sqft),
        budget: Number(newProject.budget),
        planType: newProject.planType,
        floors: Number(newProject.floors),
        bedrooms: newProject.bedrooms === "" ? null : Number(newProject.bedrooms),
        bathrooms: newProject.bathrooms === "" ? null : Number(newProject.bathrooms),
        location: newProject.location.trim(),
      },
    };
  };

  const validateProjectSelection = () => {
    if (projectMode === "existing") {
      if (!selectedProjectId) {
        setError("Please select one of your saved projects or switch to New Project Details.");
        return false;
      }
      return true;
    }

    if (!newProject.sqft || Number(newProject.sqft) <= 0) {
      setError("Please enter a valid plot or area in sq ft.");
      return false;
    }
    if (!newProject.budget || Number(newProject.budget) <= 0) {
      setError("Please enter a valid budget in ₹ Lakhs.");
      return false;
    }
    return true;
  };

  const handleStartConsultation = async (e) => {
    e.preventDefault();
    setError("");
    if (!validateProjectSelection()) return;

    setBusyMessage("Preparing category-specific questions...");
    try {
      const payload = {
        ...buildProjectPayload(),
        category,
        customFocus: customFocus.trim(),
        answers: [],
        round: 1,
      };
      const res = await requestFollowUpQuestions(payload);
      setCollectedAnswers([]);
      setCurrentAnswers({});
      setRound(1);
      setQuestionPromptSummary(res.summary || "");
      setQuestions(res.questions || []);
      setReadyToGenerate(Boolean(res.readyToGenerate));
      setStage(2);
    } catch (err) {
      setError(err.message || "Unable to start AI consultation.");
    } finally {
      setBusyMessage("");
    }
  };

  const mergeCurrentRoundAnswers = () => {
    const roundEntries = questions
      .filter((q) => {
        const val = currentAnswers[q.id];
        return val !== undefined && val !== null && String(val).trim() !== "";
      })
      .map((q) => ({
        id: q.id,
        question: q.question,
        answer: String(currentAnswers[q.id]).trim(),
      }));

    return [...collectedAnswers, ...roundEntries];
  };

  const handleNextQuestions = async () => {
    setError("");
    const missingReq = questions.find(
      (q) => q.required && !String(currentAnswers[q.id] || "").trim()
    );
    if (missingReq) {
      setError(`Please answer: "${missingReq.question}"`);
      return;
    }

    const updatedAnswers = mergeCurrentRoundAnswers();
    const nextRound = round + 1;

    setBusyMessage("Checking if any additional details are needed...");
    try {
      const res = await requestFollowUpQuestions({
        ...buildProjectPayload(),
        category,
        customFocus: customFocus.trim(),
        answers: updatedAnswers,
        round: nextRound,
      });

      setCollectedAnswers(updatedAnswers);
      setCurrentAnswers({});
      setRound(nextRound);
      setQuestionPromptSummary(res.summary || "");
      setQuestions(res.questions || []);
      setReadyToGenerate(Boolean(res.readyToGenerate));
    } catch (err) {
      setError(err.message || "Unable to load follow-up questions.");
    } finally {
      setBusyMessage("");
    }
  };

  const handleGenerateDesign = async () => {
    setError("");
    if (!validateProjectSelection()) return;

    const finalAnswers = stage === 2 ? mergeCurrentRoundAnswers() : collectedAnswers;
    setBusyMessage("Generating your architectural guidance and 2D conceptual outline...");

    try {
      const res = await generateAiRecommendation({
        ...buildProjectPayload(),
        category,
        customFocus: customFocus.trim(),
        answers: finalAnswers,
      });

      const createdRec = res.recommendation;
      setCollectedAnswers(finalAnswers);
      setActiveRec(createdRec);
      setRecommendations((prev) => [createdRec, ...prev]);

      const projRes = await fetchCustomerProjects();
      setProjects(projRes.projects || []);
      if (createdRec?.project_id) {
        setProjectMode("existing");
        setSelectedProjectId(String(createdRec.project_id));
      }
      setStage(3);
    } catch (err) {
      setError(err.message || "Unable to generate AI design recommendations.");
    } finally {
      setBusyMessage("");
    }
  };

  const handleToggleSave = async () => {
    if (!activeRec || savingDesign) return;
    setSavingDesign(true);
    setError("");

    try {
      const isCurrentlySaved = Boolean(activeRec.is_saved);
      if (isCurrentlySaved) {
        await unsaveAiDesign(activeRec.recommendation_id);
      } else {
        await saveAiDesign(activeRec.recommendation_id);
      }

      const nextSaved = isCurrentlySaved ? 0 : 1;
      setActiveRec((prev) => (prev ? { ...prev, is_saved: nextSaved } : prev));
      setRecommendations((prev) =>
        prev.map((item) =>
          item.recommendation_id === activeRec.recommendation_id
            ? { ...item, is_saved: nextSaved }
            : item
        )
      );
    } catch (err) {
      setError(err.message || "Unable to update saved design status.");
    } finally {
      setSavingDesign(false);
    }
  };

  const aiData = activeRec?.ai_response || {};
  const cost = aiData.cost_breakdown || {};

  return (
    <main className="ai-page">
      <div className="ai-container">
        <header className="ai-hero-header">
          <div>
            <span className="ai-eyebrow">BUILD-KNOT AI Home Design Assistant</span>
            <h1>Interactive Architectural &amp; Interior Studio</h1>
            <p>
              Select your project and design focus, answer tailored follow-up
              questions, and receive structured architectural guidance with a
              conceptual 2D SVG layout.
            </p>
          </div>
          <Link to="/dashboard" className="ai-secondary-btn">
            ← Back to Dashboard
          </Link>
        </header>

        <div className="ai-stepper" aria-label="Consultation progress">
          <div className={`ai-step-pill ${stage === 1 ? "active" : stage > 1 ? "done" : ""}`}>
            <span className="ai-step-num">1</span>
            <span>Project &amp; Category</span>
          </div>
          <div className={`ai-step-pill ${stage === 2 ? "active" : stage > 2 ? "done" : ""}`}>
            <span className="ai-step-num">2</span>
            <span>Tailored Questionnaire</span>
          </div>
          <div className={`ai-step-pill ${stage === 3 ? "active" : ""}`}>
            <span className="ai-step-num">3</span>
            <span>2D Plan &amp; Recommendations</span>
          </div>
        </div>

        {error && (
          <div className="ai-alert ai-alert-error" role="alert">
            {error}
          </div>
        )}

        {busyMessage && (
          <div className="ai-alert ai-alert-sage" role="status">
            {busyMessage}
          </div>
        )}

        {/* STAGE 1 */}
        {stage === 1 && (
          <form className="ai-card" onSubmit={handleStartConsultation}>
            <h2>1. Choose Project &amp; Design Category</h2>
            <p className="ai-muted">
              Reuse a saved project from your account or enter quick project dimensions.
            </p>

            <div className="ai-mode-switch">
              <button
                type="button"
                className={`ai-mode-btn ${projectMode === "existing" ? "active" : ""}`}
                onClick={() => setProjectMode("existing")}
                disabled={projects.length === 0}
              >
                Use Saved Project ({projects.length})
              </button>
              <button
                type="button"
                className={`ai-mode-btn ${projectMode === "new" ? "active" : ""}`}
                onClick={() => setProjectMode("new")}
              >
                Enter New Project Details
              </button>
            </div>

            {loadingInit ? (
              <p className="ai-muted">Loading your saved projects...</p>
            ) : projectMode === "existing" ? (
              <div className="ai-field">
                <label htmlFor="ai-project-select">Saved Project</label>
                <select
                  id="ai-project-select"
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                >
                  {projects.map((p) => (
                    <option key={p.project_id} value={String(p.project_id)}>
                      {p.project_name} — {p.plot_area} sq ft · Budget ₹{p.budget}L · {p.floors} floor(s)
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="ai-form-grid">
                <div className="ai-field">
                  <label htmlFor="ai-new-name">Project Name (Optional)</label>
                  <input
                    id="ai-new-name"
                    type="text"
                    placeholder="e.g. Courtyard Residence"
                    value={newProject.projectName}
                    onChange={(e) =>
                      setNewProject((prev) => ({ ...prev, projectName: e.target.value }))
                    }
                  />
                </div>
                <div className="ai-field">
                  <label htmlFor="ai-new-sqft">Plot / Area (sq ft)</label>
                  <input
                    id="ai-new-sqft"
                    type="number"
                    min="1"
                    placeholder="e.g. 1800"
                    value={newProject.sqft}
                    onChange={(e) =>
                      setNewProject((prev) => ({ ...prev, sqft: e.target.value }))
                    }
                  />
                </div>
                <div className="ai-field">
                  <label htmlFor="ai-new-budget">Budget (₹ in Lakhs)</label>
                  <input
                    id="ai-new-budget"
                    type="number"
                    min="1"
                    placeholder="e.g. 30"
                    value={newProject.budget}
                    onChange={(e) =>
                      setNewProject((prev) => ({ ...prev, budget: e.target.value }))
                    }
                  />
                </div>
                <div className="ai-field">
                  <label htmlFor="ai-new-floors">Floors</label>
                  <select
                    id="ai-new-floors"
                    value={newProject.floors}
                    onChange={(e) =>
                      setNewProject((prev) => ({ ...prev, floors: e.target.value }))
                    }
                  >
                    <option value="1">1 — Single Storey</option>
                    <option value="2">2 — Duplex</option>
                    <option value="3">3 — Triplex</option>
                  </select>
                </div>
                <div className="ai-field">
                  <label htmlFor="ai-new-location">Location / City (Optional)</label>
                  <input
                    id="ai-new-location"
                    type="text"
                    placeholder="e.g. Chennai, Tamil Nadu"
                    value={newProject.location}
                    onChange={(e) =>
                      setNewProject((prev) => ({ ...prev, location: e.target.value }))
                    }
                  />
                </div>
                <div className="ai-field">
                  <label htmlFor="ai-new-focus">Scope</label>
                  <select
                    id="ai-new-focus"
                    value={newProject.planType}
                    onChange={(e) =>
                      setNewProject((prev) => ({ ...prev, planType: e.target.value }))
                    }
                  >
                    <option value="Both">Both Interior &amp; Exterior</option>
                    <option value="Interior">Interior</option>
                    <option value="Exterior">Exterior</option>
                  </select>
                </div>
              </div>
            )}

            <div className="ai-field" style={{ marginTop: "22px" }}>
              <label>Design Category</label>
              <div className="ai-category-grid">
                {DESIGN_CATEGORIES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`ai-category-btn ${category === item ? "active" : ""}`}
                    onClick={() => setCategory(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="ai-field" style={{ marginTop: "18px" }}>
              <label htmlFor="ai-custom-notes">
                Initial Notes or Specific Requirements (Optional)
              </label>
              <textarea
                id="ai-custom-notes"
                rows={3}
                placeholder="Share room dimensions, family needs, preferred style, colours, lighting, or constraints..."
                value={customFocus}
                onChange={(e) => setCustomFocus(e.target.value)}
              />
            </div>

            <div className="ai-actions-row">
              <span className="ai-muted">
                The assistant adapts follow-up questions strictly to your selected category.
              </span>
              <button
                type="submit"
                className="ai-primary-btn"
                disabled={Boolean(busyMessage)}
              >
                Ask AI for Tailored Questions →
              </button>
            </div>
          </form>
        )}

        {/* STAGE 2 */}
        {stage === 2 && (
          <section className="ai-card">
            <h2>2. Dynamic AI Questionnaire — {category}</h2>
            <p className="ai-muted" style={{ marginBottom: "18px" }}>
              {questionPromptSummary}
            </p>

            {collectedAnswers.length > 0 && (
              <div className="ai-alert ai-alert-sage" style={{ marginBottom: "18px" }}>
                <strong>Collected so far ({collectedAnswers.length}):</strong>{" "}
                {collectedAnswers.map((a) => `${a.question}: ${a.answer}`).join(" · ")}
              </div>
            )}

            {questions.length > 0 ? (
              <div className="ai-table-list">
                {questions.map((q) => (
                  <div key={q.id} className="ai-question-card">
                    <label htmlFor={`q-${q.id}`}>
                      {q.question} {q.required ? "*" : ""}
                    </label>
                    {q.reason && <span className="ai-question-reason">{q.reason}</span>}

                    {q.inputType === "select" && Array.isArray(q.options) && q.options.length > 0 ? (
                      <select
                        id={`q-${q.id}`}
                        value={currentAnswers[q.id] || ""}
                        onChange={(e) =>
                          setCurrentAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                      >
                        <option value="">Select an option...</option>
                        {q.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={`q-${q.id}`}
                        type={q.inputType === "number" ? "number" : "text"}
                        placeholder={q.placeholder || "Type your preference..."}
                        value={currentAnswers[q.id] || ""}
                        onChange={(e) =>
                          setCurrentAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                      />
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="ai-alert ai-alert-sage">
                Sufficient details have been collected to generate your conceptual design plan.
              </div>
            )}

            <div className="ai-actions-row">
              <button
                type="button"
                className="ai-secondary-btn"
                onClick={() => setStage(1)}
                disabled={Boolean(busyMessage)}
              >
                ← Change Project / Category
              </button>

              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                {!readyToGenerate && questions.length > 0 && (
                  <button
                    type="button"
                    className="ai-secondary-btn"
                    onClick={handleNextQuestions}
                    disabled={Boolean(busyMessage)}
                  >
                    Save Answers &amp; Continue Questions
                  </button>
                )}

                <button
                  type="button"
                  className="ai-primary-btn"
                  onClick={handleGenerateDesign}
                  disabled={Boolean(busyMessage)}
                >
                  ✦ Generate Design &amp; 2D Plan
                </button>
              </div>
            </div>
          </section>
        )}

        {/* STAGE 3 */}
        {stage === 3 && activeRec && (
          <>
            <section className="ai-card">
              <div className="ai-actions-row" style={{ marginTop: 0, marginBottom: "18px" }}>
                <div>
                  <span className="ai-eyebrow">
                    {aiData.category || "AI Concept"} · {activeRec.project_name}
                  </span>
                  <h2>{activeRec.design_style}</h2>
                </div>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className={`ai-save-btn ${activeRec.is_saved ? "saved" : ""}`}
                    onClick={handleToggleSave}
                    disabled={savingDesign}
                  >
                    {activeRec.is_saved ? "✓ Saved to Account" : "♡ Save Design"}
                  </button>
                  <button
                    type="button"
                    className="ai-secondary-btn"
                    onClick={() => setStage(1)}
                  >
                    New Consultation / Regenerate
                  </button>
                </div>
              </div>

              <div className="ai-alert ai-alert-sage" style={{ marginBottom: "18px" }}>
                Preliminary Guidance Notice: Floor plans, room dimensions, and cost
                breakdowns generated here are conceptual planning aids, not certified
                architectural drawings or verified contractor quotations.
              </div>

              <p className="ai-muted" style={{ color: "#292727", marginBottom: "14px" }}>
                {aiData.overview || activeRec.floor_plan}
              </p>

              {aiData.floor_plan_description && (
                <p className="ai-muted">{aiData.floor_plan_description}</p>
              )}
            </section>

            <section className="ai-card">
              <FloorPlanSvg outline={aiData.floor_plan_outline} />
            </section>

            <div className="ai-results-grid">
              <section className="ai-card">
                <h2>Architectural Suggestions</h2>
                <ul className="ai-bullets" style={{ marginTop: "12px" }}>
                  {(aiData.architectural_suggestions || []).map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </section>

              <section className="ai-card">
                <h2>Room Arrangements</h2>
                <div className="ai-table-list" style={{ marginTop: "12px" }}>
                  {(aiData.room_arrangements || []).map((room, idx) => (
                    <div key={idx} className="ai-mini-row">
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

              {Array.isArray(aiData.interior_suggestions) &&
                aiData.interior_suggestions.length > 0 && (
                  <section className="ai-card">
                    <h2>Interior Suggestions</h2>
                    <ul className="ai-bullets" style={{ marginTop: "12px" }}>
                      {aiData.interior_suggestions.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </section>
                )}

              {Array.isArray(aiData.exterior_suggestions) &&
                aiData.exterior_suggestions.length > 0 && (
                  <section className="ai-card">
                    <h2>Exterior Suggestions</h2>
                    <ul className="ai-bullets" style={{ marginTop: "12px" }}>
                      {aiData.exterior_suggestions.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </section>
                )}
            </div>

            <section className="ai-card">
              <h2>Material Recommendations</h2>
              <div className="ai-table-list" style={{ marginTop: "12px" }}>
                {(aiData.material_recommendations || []).map((mat, idx) => (
                  <div key={idx} className="ai-mini-row">
                    <strong>
                      {mat.element}: {mat.material}
                    </strong>
                    <span>{mat.rationale}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="ai-card">
              <h2>Preliminary Cost Breakdown</h2>
              <p className="ai-muted">
                {cost.budget_guidance ||
                  "Approximate preliminary planning estimates aligned with your inputs."}
              </p>

              <div className="ai-cost-grid">
                <div className="ai-cost-tile">
                  <small>Materials</small>
                  <strong>{formatInr(cost.material_cost)}</strong>
                </div>
                <div className="ai-cost-tile">
                  <small>Labour</small>
                  <strong>{formatInr(cost.labour_cost)}</strong>
                </div>
                <div className="ai-cost-tile">
                  <small>Interior</small>
                  <strong>{formatInr(cost.interior_cost)}</strong>
                </div>
                <div className="ai-cost-tile">
                  <small>Electrical</small>
                  <strong>{formatInr(cost.electrical_cost)}</strong>
                </div>
                <div className="ai-cost-tile">
                  <small>Plumbing</small>
                  <strong>{formatInr(cost.plumbing_cost)}</strong>
                </div>
                <div className="ai-cost-tile total">
                  <small>Preliminary Total</small>
                  <strong>{formatInr(cost.total_cost || activeRec.estimated_cost)}</strong>
                </div>
              </div>
            </section>

            <section className="ai-card">
              <h2>Design Assumptions &amp; Limitations</h2>
              <ul className="ai-bullets" style={{ marginTop: "12px" }}>
                {(aiData.assumptions_and_limitations || []).map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </section>
          </>
        )}

        {/* Saved / Previous Recommendations Switcher */}
        {recommendations.length > 0 && (
          <section className="ai-card">
            <div className="ai-actions-row" style={{ marginTop: 0 }}>
              <div>
                <h2>Previous AI Recommendations ({recommendations.length})</h2>
                <p className="ai-muted">
                  Click any saved recommendation to inspect its 2D outline and breakdown.
                </p>
              </div>
            </div>

            <div className="ai-history-grid">
              {recommendations.map((rec) => (
                <button
                  key={rec.recommendation_id}
                  type="button"
                  className={`ai-history-card ${
                    activeRec?.recommendation_id === rec.recommendation_id ? "active" : ""
                  }`}
                  onClick={() => {
                    setActiveRec(rec);
                    setStage(3);
                  }}
                >
                  <strong>{rec.design_style}</strong>
                  <span className="ai-muted">{rec.project_name}</span>
                  <span className="ai-muted">
                    Est. {formatInr(rec.estimated_cost)} {rec.is_saved ? "· Saved" : ""}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

export default AiAssistant;
