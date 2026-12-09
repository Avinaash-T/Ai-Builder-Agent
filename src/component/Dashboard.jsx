import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import {
  fetchDashboardBuilders,
  fetchDashboardChatHistory,
  fetchDashboardCostEstimates,
  fetchDashboardOverview,
  fetchDashboardProjects,
  fetchDashboardRecommendations,
  fetchDashboardSavedDesigns,
} from "../services/dashboardService";
import {
  BuildersSection,
  ChatHistorySection,
  CostEstimatesSection,
  OverviewSection,
  ProfileSection,
  ProjectsSection,
  RecommendationsSection,
  SavedDesignsSection,
} from "./DashboardSections";
import "./Dashboard.css";

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: "◈" },
  { id: "projects", label: "My Projects", icon: "⌂" },
  { id: "recommendations", label: "AI Recommendations", icon: "✦" },
  { id: "saved-designs", label: "Saved Designs", icon: "♡" },
  { id: "cost-estimates", label: "Cost Estimates", icon: "₹" },
  { id: "chat-history", label: "AI Chat History", icon: "💬" },
  { id: "builders", label: "Find Builders", icon: "♧" },
  { id: "profile", label: "My Profile", icon: "◎" },
];

const SECTION_META = {
  overview: {
    eyebrow: "Dashboard Overview",
    subtitle: "Summary of your home-planning projects, AI recommendations, and recent activity.",
  },
  projects: {
    eyebrow: "Project Workspace",
    subtitle: "Manage your home construction plots, budgets, and architectural requirements.",
  },
  recommendations: {
    eyebrow: "AI Concepts",
    subtitle: "Review and compare AI-generated floor plans, styles, and material guidance.",
  },
  "saved-designs": {
    eyebrow: "Shortlisted Concepts",
    subtitle: "AI recommendations you bookmarked for quick comparison.",
  },
  "cost-estimates": {
    eyebrow: "Budget Breakdown",
    subtitle: "Preliminary cost breakdowns saved across your projects.",
  },
  "chat-history": {
    eyebrow: "Assistant Log",
    subtitle: "Previous questions and answers from your BUILD-KNOT AI sessions.",
  },
  builders: {
    eyebrow: "Construction Partners",
    subtitle: "Browse builders in the directory and track your project enquiries.",
  },
  profile: {
    eyebrow: "Account Settings",
    subtitle: "Keep your contact and location details up to date.",
  },
};

function Dashboard() {
  const navigate = useNavigate();
  const { customer, updateProfile, logout } = useAuth();

  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sectionData, setSectionData] = useState({});
  const [reloadTick, setReloadTick] = useState(0);

  const fetchTabByName = useCallback(async (tab) => {
    if (tab === "overview") return fetchDashboardOverview();
    if (tab === "projects") return fetchDashboardProjects();
    if (tab === "recommendations") return fetchDashboardRecommendations();
    if (tab === "saved-designs") return fetchDashboardSavedDesigns();
    if (tab === "cost-estimates") return fetchDashboardCostEstimates();
    if (tab === "chat-history") return fetchDashboardChatHistory();
    if (tab === "builders") return fetchDashboardBuilders();
    return null;
  }, []);

  useEffect(() => {
    if (activeTab === "profile") {
      return undefined;
    }

    let active = true;

    async function load() {
      try {
        const result = await fetchTabByName(activeTab);
        if (active) {
          setSectionData((prev) => ({ ...prev, [activeTab]: result }));
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Failed to load dashboard data.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [activeTab, reloadTick, fetchTabByName]);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setSidebarOpen(false);
    setError("");
    setLoading(tabId !== "profile");
  };

  const handleRetry = () => {
    setError("");
    setLoading(true);
    setReloadTick((prev) => prev + 1);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/signin", { replace: true });
  };

  const activeNav = NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];
  const meta = SECTION_META[activeTab] || SECTION_META.overview;
  const initials = (customer?.full_name || "B")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  const renderSection = () => {
    if (loading) {
      return (
        <div className="dash-state-box">
          <div className="dash-spinner" aria-hidden="true" />
          <h3>Loading {activeNav.label}...</h3>
          <p>Fetching your latest records from the BUILD-KNOT database.</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="dash-alert dash-alert-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="dash-secondary-btn"
            onClick={handleRetry}
          >
            Retry
          </button>
        </div>
      );
    }

    const current = sectionData[activeTab];

    switch (activeTab) {
      case "overview":
        return <OverviewSection data={current} onNavigate={handleSelectTab} />;
      case "projects":
        return <ProjectsSection projects={current?.projects} />;
      case "recommendations":
        return <RecommendationsSection recommendations={current?.recommendations} />;
      case "saved-designs":
        return <SavedDesignsSection savedDesigns={current?.savedDesigns} />;
      case "cost-estimates":
        return <CostEstimatesSection costEstimates={current?.costEstimates} />;
      case "chat-history":
        return <ChatHistorySection chats={current?.chats} />;
      case "builders":
        return (
          <BuildersSection
            builders={current?.builders || []}
            enquiries={current?.enquiries || []}
          />
        );
      case "profile":
        return (
          <ProfileSection
            customer={customer}
            onUpdateProfile={updateProfile}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="dash-shell">
      <div
        className={`dash-overlay ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside
        className={`dash-sidebar ${sidebarOpen ? "open" : ""}`}
        aria-label="Dashboard Navigation"
      >
        <div>
          <div className="dash-customer-badge">
            <div className="dash-avatar" aria-hidden="true">
              {initials}
            </div>
            <div className="dash-customer-meta">
              <div className="dash-customer-name">{customer?.full_name}</div>
              <div className="dash-customer-email">{customer?.email}</div>
            </div>
          </div>

          <nav className="dash-nav">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`dash-nav-btn ${activeTab === item.id ? "active" : ""}`}
                onClick={() => handleSelectTab(item.id)}
              >
                <span className="dash-nav-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="dash-sidebar-footer">
          <button
            type="button"
            className="dash-logout-btn"
            onClick={handleLogout}
          >
            <span className="dash-nav-icon" aria-hidden="true">
              ↪
            </span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="dash-main">
        <div className="dash-mobile-bar">
          <strong>{activeNav.label}</strong>
          <button
            type="button"
            className="dash-menu-toggle"
            onClick={() => setSidebarOpen((prev) => !prev)}
          >
            {sidebarOpen ? "Close Menu" : "Dashboard Menu"}
          </button>
        </div>

        <header className="dash-topbar">
          <div>
            <span className="dash-eyebrow">{meta.eyebrow}</span>
            <h1>
              {activeTab === "overview"
                ? `Welcome, ${customer?.full_name}`
                : activeNav.label}
            </h1>
            <p className="dash-subtitle">{meta.subtitle}</p>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <Link to="/ai-assistant" className="dash-secondary-btn">
              ✦ AI Design Assistant
            </Link>
            <Link to="/planner" className="dash-primary-btn">
              + Create New Project
            </Link>
          </div>
        </header>

        {renderSection()}
      </main>
    </div>
  );
}

export default Dashboard;
