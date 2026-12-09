import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import bg1 from "../assets/bg1.jpg";
import { useAuth } from "../context/useAuth";
import "./AuthPages.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

function SignIn() {
  const navigate = useNavigate();
  const location = useLocation();
  const { customer, login } = useAuth();

  const [form, setForm] = useState({
    email: "",
    password: "",
    rememberMe: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotInfo, setShowForgotInfo] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [status, setStatus] = useState({ type: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = location.state?.from?.pathname || "/dashboard";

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
    const email = form.email.trim();

    if (!email || !EMAIL_REGEX.test(email)) {
      errors.email = "Please enter a valid email address.";
    }
    if (!form.password) {
      errors.password = "Please enter your password.";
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
      await login({
        email: form.email.trim(),
        password: form.password,
        rememberMe: form.rememberMe,
      });

      setStatus({
        type: "success",
        message: "Signed in successfully. Redirecting to your dashboard...",
      });
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setStatus({
        type: "error",
        message: error.message || "Unable to sign in. Please check your credentials.",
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
            backgroundImage: `linear-gradient(160deg, rgba(41, 39, 39, 0.72), rgba(112, 92, 104, 0.78)), url(${bg1})`,
          }}
        >
          <span className="auth-visual-badge">
            <span className="auth-visual-dot" />
            BUILD-KNOT Architecture
          </span>

          <div className="auth-visual-content">
            <h2>
              Continue designing your <span>dream home</span>.
            </h2>
            <p>
              Access your saved floor-plan concepts, AI cost breakdowns, and builder
              enquiries in one calm architectural workspace.
            </p>
            <ul className="auth-highlights">
              <li>
                <span className="auth-highlight-marker">✓</span>
                Revisit and compare AI home planning concepts
              </li>
              <li>
                <span className="auth-highlight-marker">✓</span>
                Track preliminary material &amp; construction estimates
              </li>
              <li>
                <span className="auth-highlight-marker">✓</span>
                Manage your shortlisted builders and enquiries
              </li>
            </ul>
          </div>
        </aside>

        <section className="auth-card" aria-label="Customer Sign In">
          <div className="auth-card-header">
            <span className="auth-eyebrow">Customer Portal</span>
            <h1>Welcome Back</h1>
            <p>Sign in with your BUILD-KNOT account to open your dashboard.</p>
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

          {showForgotInfo && (
            <div className="auth-alert auth-alert-info" role="status">
              Self-service email password reset is not yet configured. Please contact
              BUILD-KNOT support if you need help recovering access to your account.
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="auth-field">
              <label htmlFor="signin-email">Email Address</label>
              <input
                id="signin-email"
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
              <label htmlFor="signin-password">Password</label>
              <div className="auth-input-wrap">
                <input
                  id="signin-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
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

            <div className="auth-row">
              <label className="auth-checkbox-label">
                <input
                  type="checkbox"
                  name="rememberMe"
                  checked={form.rememberMe}
                  onChange={handleChange}
                />
                <span>Remember Me</span>
              </label>

              <button
                type="button"
                className="auth-link-btn"
                onClick={() => setShowForgotInfo((prev) => !prev)}
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={submitting}
            >
              {submitting && <span className="auth-spinner" aria-hidden="true" />}
              {submitting ? "Signing In..." : "Sign In"}
            </button>
          </form>

          <p className="auth-footer-text">
            New to BUILD-KNOT?
            <Link to="/signup" className="auth-footer-link">
              Create an Account
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}

export default SignIn;
