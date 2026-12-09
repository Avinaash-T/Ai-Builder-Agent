import { apiRequest } from "./apiClient";

export async function registerCustomer(payload) {
  return apiRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function loginCustomer(payload) {
  return apiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchCustomerProfile() {
  return apiRequest("/api/auth/profile", {
    method: "GET",
  });
}

export async function updateCustomerProfile(payload) {
  return apiRequest("/api/auth/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function logoutCustomer() {
  return apiRequest("/api/auth/logout", {
    method: "POST",
  });
}
