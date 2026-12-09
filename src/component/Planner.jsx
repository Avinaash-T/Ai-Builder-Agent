import { useState } from "react";
import "./Planner.css";
import bg1 from "../assets/bg1.jpg";

function Planner() {
  const [form, setForm] = useState({
    sqft: "",
    planType: "Interior",
    floors: "1",
    budget: "",
    bedrooms: "",
    bathrooms: "",
    parking: false,
    garden: false,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm({
      ...form,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    console.log(form);

    alert(
      "Thanks! Your requirements have been noted. Our AI will generate a plan shortly."
    );
  };

  return (
    <section
      id="planner"
      className="planner-section"
      style={{
        backgroundImage: `linear-gradient(rgba(8,10,15,.88), rgba(8,10,15,.92)), url(${bg1})`,
      }}
    >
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

        <form className="planner-form" onSubmit={handleSubmit}>
          <div className="form-grid">

            <div className="field">
              <label>Plot / Built-up Area (sq ft)</label>

              <input
                type="number"
                name="sqft"
                placeholder="e.g. 2400"
                value={form.sqft}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label>Budget (₹ in Lakhs)</label>

              <input
                type="number"
                name="budget"
                placeholder="e.g. 35"
                value={form.budget}
                onChange={handleChange}
                required
              />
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
                <option>Both Interior & Exterior</option>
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
            </div>

            <div className="field">
              <label>Bedrooms</label>

              <input
                type="number"
                name="bedrooms"
                placeholder="e.g. 3"
                value={form.bedrooms}
                onChange={handleChange}
              />
            </div>

            <div className="field">
              <label>Bathrooms</label>

              <input
                type="number"
                name="bathrooms"
                placeholder="e.g. 2"
                value={form.bathrooms}
                onChange={handleChange}
              />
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

          <button className="btn-generate">
            ✦ Generate AI Plan
          </button>
        </form>
      </div>
    </section>
  );
}

export default Planner;