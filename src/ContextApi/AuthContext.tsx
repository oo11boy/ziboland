"use client";
import Cookies from "js-cookie";
import { createContext, useContext, useState, useEffect } from "react";
import { usePathname } from "next/navigation";

interface AuthUser {
  id: number;
  phone: string;
  role: "admin" | "customer" | "user" | string;
}

interface AuthContextType {
  isLoggedIn: boolean;
  isAdminDashboard: boolean;
  ismyaccount: boolean;
  user: AuthUser | null;
  login: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// تابع کمکی برای decode کردن payload توکن JWT
function decodeToken(token: string): AuthUser | null {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return {
      id: payload.userId,
      phone: payload.phone,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  const pathname = usePathname();
  const isAdminDashboard = pathname.startsWith("/admindashboard");
  const ismyaccount = pathname.startsWith("/myaccount");

  // همگام‌سازی وضعیت لاگین و user از کوکی/sessionStorage
  const syncAuthState = () => {
    if (typeof window === "undefined") return;

    const loggedIn = sessionStorage.getItem("islogin") === "true";
    setIsLoggedIn(loggedIn);

    const token = Cookies.get("authToken");
    if (token) {
      setUser(decodeToken(token));
    } else {
      setUser(null);
    }
  };

  useEffect(() => {
    syncAuthState();

    const handleStorageChange = () => syncAuthState();
    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = () => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("islogin", "true");
    }
    setIsLoggedIn(true);
    syncAuthState(); // بعد از لاگین، user را از کوکی بخوان
  };

  const logout = () => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("islogin", "false");
      Cookies.remove("authToken");
      window.location.href = "/myaccount";
    }
    setIsLoggedIn(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        isLoggedIn,
        isAdminDashboard,
        ismyaccount,
        user,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}