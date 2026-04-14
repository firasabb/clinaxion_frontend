/**
 * Thin wrapper around fetch that:
 *  - Automatically attaches the Bearer token from localStorage
 *  - Redirects to /login and clears auth on 401
 *
 * Usage: drop-in replacement for fetch() in all API calls.
 *
 * @param {string} url
 * @param {RequestInit} [options]
 * @returns {Promise<Response>}
 */

const AUTH_KEY = import.meta.env.AUTH_KEY || "ClinAxion-auth";

function getToken() {
  try {
    const p = JSON.parse(localStorage.getItem(AUTH_KEY));
    return p?.token ?? p?.accessToken ?? null;
  } catch {
    return null;
  }
}

export async function apiFetch(url, options = {}) {
  const token = getToken();

  const headers = {
    ...(options.headers ?? {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const response = await fetch(url, {
    credentials: "include",
    ...options,
    headers,
  });

  if (response.status === 401) {
    localStorage.removeItem(AUTH_KEY);
    window.location.replace("/login");
    // Return a never-resolving promise so callers don't continue processing
    return new Promise(() => {});
  }

  return response;
}
