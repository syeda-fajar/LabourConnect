import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api/client";

const TOKEN_KEY = "lc_token";
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }

    apiFetch("/auth/me")
      .then((me) => setUser(me))
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
      navigate("/login", { replace: true });
    };

    window.addEventListener("lc:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("lc:unauthorized", handleUnauthorized);
    };
  }, [logout, navigate]);

  const login = async (email, password) => {
    const data = await apiFetch("/auth/login", {
      method: "POST",
      form: { username: email, password },
      auth: false,
    });
    localStorage.setItem(TOKEN_KEY, data.access_token);
    const me = await apiFetch("/auth/me");
    setUser(me);
    return me;
  };

  const register = async ({ name, email, password, role }) => {
    await apiFetch("/auth/register", {
      method: "POST",
      json: { name, email, password, role },
      auth: false,
    });
    return login(email, password);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}

