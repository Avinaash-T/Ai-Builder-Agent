import { apiRequest } from "./apiClient";

export async function fetchDashboardOverview() {
  return apiRequest("/api/dashboard/overview", { method: "GET" });
}

export async function fetchDashboardProjects() {
  return apiRequest("/api/dashboard/projects", { method: "GET" });
}

export async function fetchDashboardRecommendations() {
  return apiRequest("/api/dashboard/recommendations", { method: "GET" });
}

export async function fetchDashboardSavedDesigns() {
  return apiRequest("/api/dashboard/saved-designs", { method: "GET" });
}

export async function fetchDashboardCostEstimates(projectId) {
  const query = projectId ? `?projectId=${encodeURIComponent(projectId)}` : "";
  return apiRequest(`/api/dashboard/cost-estimates${query}`, { method: "GET" });
}

export async function fetchDashboardChatHistory() {
  return apiRequest("/api/dashboard/chat-history", { method: "GET" });
}

export async function fetchDashboardBuilders() {
  return apiRequest("/api/dashboard/builders", { method: "GET" });
}
