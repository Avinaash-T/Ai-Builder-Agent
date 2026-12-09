import "./SignIn.css";

function SignIn() {
  return (
    <div className="signin-page">

      <div className="overlay">

        <div className="signin-box">

          <h1>Welcome Back</h1>

          <p>Sign in to continue planning your dream home.</p>

          <form>

            <div className="input-group">
              <label>Email</label>
              <input
                type="email"
                placeholder="Enter your email"
              />
            </div>

            <div className="input-group">
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter password"
              />
            </div>

            <div className="signin-options">

              <label>
                <input type="checkbox" />
                Remember Me
              </label>

              <a href="#">Forgot Password?</a>

            </div>

            <button className="signin-btn">
              Sign In
            </button>

          </form>

          <div className="divider">
            OR
          </div>

          <button className="google-btn">
            Continue with Google
          </button>

          <p className="signup-link">
            Don't have an account?
            <span> Sign Up</span>
          </p>

        </div>

      </div>

    </div>
  );
}

export default SignIn;