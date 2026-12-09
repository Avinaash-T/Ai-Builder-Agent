import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import bg from "../assets/bg.png";
import { useAuth } from "../context/useAuth";
import "./AuthPages.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;

function PasswordVisibilityIcon({ visible }) {
  if (visible) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }

  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function SignUp() {
  const navigate = useNavigate();
  const { customer, register } = useAuth();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    acceptedTerms: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [status, setStatus] = useState({ type: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (customer) {
      navigate("/dashboard", { replace: true });
    }
  }, [customer, navigate]);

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
      setStatus({ type: "", message: "" });
    }
  };

  const validate = () => {
    const errors = {};
    const fullName = form.fullName.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();

    if (!fullName || fullName.length < 2 || fullName.length > 120) {
      errors.fullName = "Full name must be between 2 and 120 characters.";
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      errors.email = "Please enter a valid email address.";
    }
    if (phone && !PHONE_REGEX.test(phone)) {
      errors.phone = "Phone number must be 7 to 20 valid characters.";
    }
    if (!form.password || form.password.length < 8 || form.password.length > 72) {
      errors.password = "Password must be between 8 and 72 characters.";
    }
    if (!form.confirmPassword) {
      errors.confirmPassword = "Please confirm your password.";
    } else if (form.password !== form.confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }
    if (!form.acceptedTerms) {
      errors.acceptedTerms = "Please accept the Terms and Conditions to continue.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", message: "" });

    if (!validate()) {
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        password: form.password,
        confirmPassword: form.confirmPassword,
      });

      setStatus({
        type: "success",
        message: "Account created successfully! Taking you to your dashboard...",
      });
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setStatus({
        type: "error",
        message: error.message || "Unable to create account. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-shell">
        <aside
          className="auth-visual"
          style={{
            backgroundImage: `linear-gradient(160deg, rgba(41, 39, 39, 0.74), rgba(112, 92, 104, 0.80)), url(${bg})`,
          }}
        >
          <span className="auth-visual-badge">
            <span className="auth-visual-dot" />
            BUILD-KNOT Studio
          </span>

          <div className="auth-visual-content">
            <h2>
              Plan thoughtfully. Build with <span>clarity</span>.
            </h2>
            <p>
              Create your BUILD-KNOT customer account to save home-planning projects,
              compare AI design concepts, and organize cost estimates.
            </p>
            <ul className="auth-highlights">
              <li>
                <span className="auth-highlight-marker">✓</span>
                Store multiple plots, floor plans, and requirements
              </li>
              <li>
                <span className="auth-highlight-marker">✓</span>
                Generate &amp; save AI interior and exterior guidance
              </li>
              <li>
                <span className="auth-highlight-marker">✓</span>
                Keep your planning data private to your account
              </li>
            </ul>
          </div>
        </aside>

        <section className="auth-card" aria-label="Customer Registration">
          <div className="auth-card-header">
            <span className="auth-eyebrow">Create Account</span>
            <h1>Join BUILD-KNOT</h1>
            <p>Set up your account to start planning your home with AI.</p>
          </div>

          {status.message && (
            <div
              className={`auth-alert ${
                status.type === "success" ? "auth-alert-success" : "auth-alert-error"
              }`}
              role="alert"
            >
              {status.message}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="auth-field">
              <label htmlFor="signup-fullname">Full Name</label>
              <input
                id="signup-fullname"
                type="text"
                name="fullName"
                autoComplete="name"
                placeholder="e.g. Priya Menon"
                value={form.fullName}
                onChange={handleChange}
                className={`auth-input ${fieldErrors.fullName ? "has-error" : ""}`}
                required
              />
              {fieldErrors.fullName && (
                <span className="auth-field-error">{fieldErrors.fullName}</span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="signup-email">Email Address</label>
              <input
                id="signup-email"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                className={`auth-input ${fieldErrors.email ? "has-error" : ""}`}
                required
              />
              {fieldErrors.email && (
                <span className="auth-field-error">{fieldErrors.email}</span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="signup-phone">
                Phone Number <span className="auth-optional">(Optional)</span>
              </label>
              <input
                id="signup-phone"
                type="tel"
                name="phone"
                autoComplete="tel"
                placeholder="e.g. +91 98765 43210"
                value={form.phone}
                onChange={handleChange}
                className={`auth-input ${fieldErrors.phone ? "has-error" : ""}`}
              />
              {fieldErrors.phone && (
                <span className="auth-field-error">{fieldErrors.phone}</span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="signup-password">Password</label>
              <div className="auth-input-wrap">
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={form.password}
                  onChange={handleChange}
                  className={`auth-input auth-input-password ${
                    fieldErrors.password ? "has-error" : ""
                  }`}
                  required
                />
                <button
                  type="button"
                  className="auth-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  <PasswordVisibilityIcon visible={showPassword} />
                </button>
              </div>
              {fieldErrors.password && (
                <span className="auth-field-error">{fieldErrors.password}</span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="signup-confirm-password">Confirm Password</label>
              <div className="auth-input-wrap">
                <input
                  id="signup-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  className={`auth-input auth-input-password ${
                    fieldErrors.confirmPassword ? "has-error" : ""
                  }`}
                  required
                />
                <button
                  type="button"
                  className="auth-toggle-btn"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword ? "Hide confirm password" : "Show confirm password"
                  }
                >
                  <PasswordVisibilityIcon visible={showConfirmPassword} />
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <span className="auth-field-error">{fieldErrors.confirmPassword}</span>
              )}
            </div>

            <div className="auth-field">
              <label className="auth-checkbox-label">
                <input
                  type="checkbox"
                  name="acceptedTerms"
                  checked={form.acceptedTerms}
                  onChange={handleChange}
                />
                <span>
                  I agree to the BUILD-KNOT Terms and Conditions and understand AI
                  plans provide preliminary guidance only.
                </span>
              </label>
              {fieldErrors.acceptedTerms && (
                <span className="auth-field-error">{fieldErrors.acceptedTerms}</span>
              )}
            </div>

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={submitting}
            >
              {submitting && <span className="auth-spinner" aria-hidden="true" />}
              {submitting ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          <p className="auth-footer-text">
            Already have an account?
            <Link to="/signin" className="auth-footer-link">
              Sign In
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}

export default SignUp;
