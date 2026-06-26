import React, { createContext, useContext, useState, useCallback } from 'react';
import { loginUser as apiLoginUser } from '@/lib/api';
import { DEMO_USERS, ROLES, PERMISSIONS } from '@/lib/constants';

const AuthContext = createContext(null);

const STORAGE_KEY = 'crazinos_wms_auth';

function loadStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => loadStoredAuth());
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);

  const login = useCallback(async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      // Try API first, fall back to demo users
      let userData = null;
      try {
        const res = await apiLoginUser(email, password);
        userData = res.user;
      } catch {
        // Fallback to demo users
        const demo = DEMO_USERS.find(
          u => u.Email.toLowerCase() === email.toLowerCase() && u.Password === password
        );
        if (demo) userData = demo;
      }

      if (!userData) throw new Error('Invalid email or password');

      const authData = {
        id:    userData.UserID,
        name:  userData.Name,
        email: userData.Email,
        role:  userData.Role,
        loginAt: new Date().toISOString(),
      };
      setUser(authData);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(authData));
      return authData;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const can = useCallback((permission) => {
    if (!user) return false;
    return PERMISSIONS[user.role]?.[permission] ?? false;
  }, [user]);

  const isRole = useCallback((...roles) => {
    return user && roles.includes(user.role);
  }, [user]);

  return (
    <AuthContext.Provider value={{
      user, loading, error, login, logout, can, isRole,
      isSuperAdmin:       user?.role === ROLES.SUPER_ADMIN,
      isManager:          user?.role === ROLES.WAREHOUSE_MANAGER,
      isOperator:         user?.role === ROLES.WAREHOUSE_OPERATOR,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
