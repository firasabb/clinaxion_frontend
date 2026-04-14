import { useEffect, useRef, useState } from "react";
import { apiFetch } from "../lib/apiFetch";

const AUTH_KEY = import.meta.env.AUTH_KEY || "ClinAxion-auth";
const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

function getToken() {
  try {
    const p = JSON.parse(localStorage.getItem(AUTH_KEY));
    return p?.token ?? p?.accessToken ?? null;
  } catch {
    return null;
  }
}

/**
 * Authenticates by calling GET /api/users/me with the stored token.
 * Nothing except the token is read from localStorage.
 *
 * @returns {{ user: object|null, token: string|null, loading: boolean }}
 */
export function useAuth() {
  const [token, setToken] = useState(getToken);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());
  const fetchedFor = useRef(null);

  useEffect(() => {
    const backend = BACKEND();
    if (!token || !backend) {
      setUser(null);
      setLoading(false);
      return;
    }

    // Avoid re-fetching for the same token
    if (fetchedFor.current === token) return;
    fetchedFor.current = token;

    setLoading(true);
    apiFetch(`${backend}/api/users/me`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        setUser({
          _id:       data._id      ?? data.id       ?? null,
          name:      data.name     ?? null,
          email:     data.email    ?? null,
          username:  data.username ?? null,
          role:      data.role     ?? null,
          specialty: data.specialty ?? null,
        });
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  // React to logout / login in another tab
  useEffect(() => {
    const handler = () => {
      const newToken = getToken();
      if (newToken !== token) {
        setToken(newToken);
        fetchedFor.current = null;
        if (!newToken) setUser(null);
      }
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, [token]);

  return { user, token, loading };
}
