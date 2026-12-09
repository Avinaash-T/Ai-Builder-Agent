import { apiRequest } from "./apiClient";

export async function requestFollowUpQuestions(payload) {
  return apiRequest("/api/ai/questions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function generateAiRecommendation(payload) {
  return apiRequest("/api/ai/recommendations/generate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchAiRecommendations(projectId) {
  const query = projectId ? `?projectId=${encodeURIComponent(projectId)}` : "";
  return apiRequest(`/api/ai/recommendations${query}`, {
    method: "GET",
  });
}

export async function fetchAiRecommendationById(recommendationId) {
  return apiRequest(`/api/ai/recommendations/${encodeURIComponent(recommendationId)}`, {
    method: "GET",
  });
}

export async function saveAiDesign(recommendationId) {
  return apiRequest(`/api/ai/recommendations/${recommendationId}/save`, {
    method: "POST",
  });
}

export async function unsaveAiDesign(recommendationId) {
  return apiRequest(`/api/ai/recommendations/${recommendationId}/save`, {
    method: "DELETE",
  });
}
