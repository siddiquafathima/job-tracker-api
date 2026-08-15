import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import { loginUser, registerUser } from "../api/client";

interface AuthContextType {
  token: string | null;
  email: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  const [email, setEmail] = useState<string | null>(localStorage.getItem("email"));

  async function login(email: string, password: string) {
    const data = await loginUser(email, password);
    localStorage.setItem("token", data.token);
    localStorage.setItem("email", data.user.email);
    setToken(data.token);
    setEmail(data.user.email);
  }

  async function register(email: string, password: string) {
    const data = await registerUser(email, password);
    localStorage.setItem("token", data.token);
    localStorage.setItem("email", data.user.email);
    setToken(data.token);
    setEmail(data.user.email);
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("email");
    setToken(null);
    setEmail(null);
  }

  return (
    <AuthContext.Provider value={{ token, email, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
