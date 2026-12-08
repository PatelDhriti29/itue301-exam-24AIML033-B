import { createContext, useContext, useState } from 'react';

const STORAGE_KEY = 'swiftparcel_auth';

const AuthContext = createContext(null);

const readInitialAuth = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { customer: null, token: null, role: null };
    const parsed = JSON.parse(raw);
    return {
      customer: parsed.customer || null,
      token: parsed.token || null,
      role: parsed.role || null,
    };
  } catch {
    return { customer: null, token: null, role: null };
  }
};

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readInitialAuth);

  const login = ({ customer, token, role }) => {
    const resolvedRole = role || customer?.role || null;
    const nextAuth = {
      customer: customer || null,
      token: token || null,
      role: resolvedRole,
    };
    setAuth(nextAuth);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAuth));
  };

  const logout = () => {
    const emptyAuth = { customer: null, token: null, role: null };
    setAuth(emptyAuth);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        customer: auth.customer,
        token: auth.token,
        role: auth.role,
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
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
