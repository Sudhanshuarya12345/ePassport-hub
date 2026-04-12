import { createContext, useContext, useEffect, useRef, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const hasHydratedRef = useRef(false);

  // Hydrate from localStorage on mount
  useEffect(() => {
    if (hasHydratedRef.current) return;
    hasHydratedRef.current = true;

    try {
      const storedToken = localStorage.getItem("token");
      const storedUser = localStorage.getItem("user");
      if (storedToken && storedUser) {
        setUser(JSON.parse(storedUser));
        // Verify with backend
        api.get('/auth/me').then(({data}) => {
           if(data.success && data.data) {
              const fullUser = { ...JSON.parse(storedUser), ...data.data };
              localStorage.setItem("user", JSON.stringify(fullUser));
              setUser(fullUser);
           }
        }).catch(e => {
            console.error("Session verification failed", e);
            if (e?.response?.status === 401) {
              logout();
            }
        });
      } else {
        setInitializing(false);
      }
    } catch {
      logout();
    } finally {
      // Small delay prevents flickering
      setTimeout(() => setInitializing(false), 200);
    }
  }, []);

  const login = async (endpoint, credentials) => {
    setLoading(true);
    try {
      const { data } = await api.post(endpoint, credentials);
      const { token, user: userData } = data.data;
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(userData));
      setUser(userData);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const register = async (endpoint, credentials) => {
    setLoading(true);
    try {
      const { data } = await api.post(endpoint, credentials);
      const { token, user: userData } = data.data;
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(userData));
      setUser(userData);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const sendOtp = async (payload) => {
    setLoading(true);
    try {
      const requestPayload =
        typeof payload === "string" ? { email: payload } : payload;
      const { data } = await api.post("/auth/send-otp", requestPayload);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  const value = {
    user,
    loading,
    initializing,
    login,
    register,
    sendOtp,
    logout,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export default AuthContext;
