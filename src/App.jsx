import { Routes, Route, Link } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import Navbar from "./component/Navbar";
import Planner from "./component/Planner";
import SignIn from "./component/SignIn";
import SignUp from "./component/SignUp";
import Dashboard from "./component/Dashboard";
import AiAssistant from "./component/AiAssistant";
import ProjectsPage from "./component/ProjectsPage";
import ProjectDetailPage from "./component/ProjectDetailPage";
import RecommendationsPage from "./component/RecommendationsPage";
import RecommendationDetailPage from "./component/RecommendationDetailPage";
import CostEstimatesPage from "./component/CostEstimatesPage";
import ProtectedRoute from "./component/ProtectedRoute";

import "./App.css";


function Home() {

  return (

    <div className="home-page">
      {/* HERO SECTION */}

      <section id="home" className="hero">

        <div className="hero-content">

          <span className="hero-tag">
            AI POWERED HOME BUILDING
          </span>

          <h1>
            Build Your <br />
            Dream Home <br />
            <span>with AI</span>
          </h1>

          <p>
            Plan, visualize, estimate costs, and connect
            with trusted builders — all in one place.
          </p>

          <div className="hero-actions">

            <Link to="/planner" className="primary-btn">
              Start Planning →
            </Link>

            <a href="#services" className="secondary-btn">
              Explore Services
            </a>

          </div>

        </div>

      </section>


      <section id="services" className="services-section">

        <div className="section-heading">

          <span>WHAT WE OFFER</span>

          <h2>Our Services</h2>

          <p>
            Everything you need to make your dream home a reality.
          </p>

        </div>


        <div className="services-grid">

          <Link to="/planner" className="service-card">

            <div className="service-icon">⌂</div>

            <h3>AI Home Planner</h3>

            <p>
              Generate personalized home plans
              based on your requirements.
            </p>

            <span>Explore →</span>

          </Link>


          <a href="#contact" className="service-card">

            <div className="service-icon">₹</div>

            <h3>Cost Estimator</h3>

            <p>
              Estimate construction expenses
              and manage your budget.
            </p>

            <span>Coming Soon →</span>

          </a>


          <a href="#builders" className="service-card">

            <div className="service-icon">♧</div>

            <h3>Find Builders</h3>

            <p>
              Discover trusted builders
              for your construction project.
            </p>

            <span>Explore →</span>

          </a>


          <a href="#contact" className="service-card">

            <div className="service-icon">✧</div>

            <h3>AI Assistant</h3>

            <p>
              Get expert guidance on
              architecture and construction.
            </p>

            <span>Coming Soon →</span>

          </a>

        </div>

      </section>


      {/* HOW IT WORKS */}

      <section id="how-it-works" className="how-section">

        <div className="section-heading">

          <span>SIMPLE PROCESS</span>

          <h2>How It Works</h2>

          <p>
            Build your dream home in four simple steps.
          </p>

        </div>


        <div className="steps-grid">

          <div className="step-card">

            <div className="step-number">01</div>

            <h3>Tell Us Your Needs</h3>

            <p>
              Share your plot size, budget
              and home requirements.
            </p>

          </div>


          <div className="step-card">

            <div className="step-number">02</div>

            <h3>Get an AI Plan</h3>

            <p>
              Let AI suggest a suitable
              house plan for you.
            </p>

          </div>


          <div className="step-card">

            <div className="step-number">03</div>

            <h3>Estimate Cost</h3>

            <p>
              Understand your expected
              construction expenses.
            </p>

          </div>


          <div className="step-card">

            <div className="step-number">04</div>

            <h3>Find Your Builder</h3>

            <p>
              Connect with trusted
              construction professionals.
            </p>

          </div>

        </div>

      </section>


      {/* FEATURED BUILDERS */}

      <section id="builders" className="builders-section">

        <div className="section-heading">

          <span>OUR PARTNERS</span>

          <h2>Featured Builders</h2>

          <p>
            Discover professionals who can bring
            your dream home to life.
          </p>

        </div>


        <div className="builder-grid">

          <div className="builder-card">

            <div className="builder-image builder-img-one"></div>

            <div className="builder-info">

              <h3>UrbanBuild Constructions</h3>

              <p>Chennai, Tamil Nadu</p>

              <span>⭐ 4.8 Rating</span>

            </div>

          </div>


          <div className="builder-card">

            <div className="builder-image builder-img-two"></div>

            <div className="builder-info">

              <h3>EcoSpace Builders</h3>

              <p>Coimbatore, Tamil Nadu</p>

              <span>⭐ 4.6 Rating</span>

            </div>

          </div>


          <div className="builder-card">

            <div className="builder-image builder-img-three"></div>

            <div className="builder-info">

              <h3>Vistara Homes</h3>

              <p>Madurai, Tamil Nadu</p>

              <span>⭐ 4.7 Rating</span>

            </div>

          </div>

        </div>

      </section>


      {/* TESTIMONIALS */}

      <section id="testimonials" className="testimonial-section">

        <div className="section-heading">

          <span>CLIENT EXPERIENCES</span>

          <h2>What People Say</h2>

        </div>


        <div className="testimonial-card">

          <div className="quote-mark">“</div>

          <p>
            BUILD-KNOT made planning our dream home
            much easier. The planning process and
            cost estimation helped us understand
            our requirements clearly.
          </p>

          <h3>Priya M.</h3>

          <span>Homeowner</span>

        </div>

      </section>


      {/* CONTACT */}

      <section id="contact" className="contact-section">

        <div className="contact-content">

          <span>LET'S BUILD TOGETHER</span>

          <h2>
            Ready to Build Your Dream Home?
          </h2>

          <p>
            Start planning your future home
            with BUILD-KNOT today.
          </p>

          <Link to="/planner" className="primary-btn">
            Start Planning →
          </Link>

        </div>

      </section>


      {/* FOOTER */}

      <footer className="footer">

        <div className="footer-brand">

          <h2>BUILD-KNOT</h2>

          <p>
            An AI-powered home construction
            planning platform.
          </p>

        </div>


        <div className="footer-links">

          <h3>Quick Links</h3>

          <a href="#home">Home</a>
          <a href="#services">Services</a>
          <a href="#builders">Builders</a>
          <Link to="/planner">AI Planner</Link>

        </div>


        <div className="footer-links">

          <h3>Support</h3>

          <a href="#contact">Contact</a>
          <a href="#contact">Help Center</a>
          <a href="#contact">FAQs</a>

        </div>


        <div className="footer-bottom">

          © 2026 BUILD-KNOT. All Rights Reserved.

        </div>

      </footer>

    </div>

  );

}


function App() {

  return (

    <AuthProvider>

      <Navbar />

      <Routes>

        <Route path="/" element={<Home />} />

        <Route path="/planner" element={<Planner />} />

        <Route path="/signin" element={<SignIn />} />

        <Route path="/signup" element={<SignUp />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/ai-assistant"
          element={
            <ProtectedRoute>
              <AiAssistant />
            </ProtectedRoute>
          }
        />

        <Route
          path="/projects"
          element={
            <ProtectedRoute>
              <ProjectsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/projects/:projectId"
          element={
            <ProtectedRoute>
              <ProjectDetailPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/recommendations"
          element={
            <ProtectedRoute>
              <RecommendationsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/recommendations/:recommendationId"
          element={
            <ProtectedRoute>
              <RecommendationDetailPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/cost-estimates"
          element={
            <ProtectedRoute>
              <CostEstimatesPage />
            </ProtectedRoute>
          }
        />

      </Routes>

    </AuthProvider>

  );

}


export default App;