import { apiRequest } from "./apiClient";

export async function createProject(payload) {
  return apiRequest("/api/projects", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchCustomerProjects() {
  return apiRequest("/api/projects", {
    method: "GET",
  });
}

export async function fetchProjectById(projectId) {
  return apiRequest(`/api/projects/${encodeURIComponent(projectId)}`, {
    method: "GET",
  });
}

export async function deleteProjectById(projectId) {
  return apiRequest(`/api/projects/${encodeURIComponent(projectId)}`, {
    method: "DELETE",
  });
}
