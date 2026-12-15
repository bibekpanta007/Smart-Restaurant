import { createContext, useContext, useState, useEffect } from "react";
import { apiRequest, getToken, setToken } from "../api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  // keep the user while the page reloads, but only if there is a token
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("currentUser");
    return saved && getToken() ? JSON.parse(saved) : null;
  });

  // list of all users, only loaded for admins
  const [users, setUsers] = useState([]);

  useEffect(() => {
    if (user) {
      localStorage.setItem("currentUser", JSON.stringify(user));
    } else {
      localStorage.removeItem("currentUser");
    }
  }, [user]);

  // when the app starts, check the token is still valid
  useEffect(() => {
    if (!getToken()) return;

    apiRequest("/auth/me")
      .then((data) => setUser(data.user))
      .catch(() => {
        // token expired or invalid: log out
        setToken(null);
        setUser(null);
      });
  }, []);

  // admins get the list of users from the API (customers can't, the API returns 403)
  useEffect(() => {
    if (user?.role !== "admin") {
      setUsers([]);
      return;
    }

    apiRequest("/users")
      .then((data) => setUsers(data.users))
      .catch(() => setUsers([]));
  }, [user?.id, user?.role]);

  async function login(email, password) {
    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: { email, password },
      });
      setToken(data.token);
      setUser(data.user);
      return { success: true, user: data.user };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }

  async function register(name, email, password) {
    try {
      const data = await apiRequest("/auth/register", {
        method: "POST",
        body: { name, email, password },
      });
      setToken(data.token);
      setUser(data.user);
      return { success: true, user: data.user };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  const isAdmin = user?.role === "admin";

  return (
    <AuthContext.Provider
      value={{ user, users, isAdmin, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
