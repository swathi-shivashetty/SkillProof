import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

function readStoredUser() {
  const token = localStorage.getItem('sp_token') || sessionStorage.getItem('sp_token');
  const raw = localStorage.getItem('sp_user') || sessionStorage.getItem('sp_user');
  if (!token || !raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [authChecking, setAuthChecking] = useState(() => Boolean(localStorage.getItem('sp_token') || sessionStorage.getItem('sp_token')));

  const clearAuthStorage = () => {
    localStorage.removeItem('sp_token');
    localStorage.removeItem('sp_user');
    sessionStorage.removeItem('sp_token');
    sessionStorage.removeItem('sp_user');
    setUser(null);
  };

  const persistAuth = (token, userData, rememberMe = false) => {
    const primary = rememberMe ? localStorage : sessionStorage;
    const secondary = rememberMe ? sessionStorage : localStorage;
    secondary.removeItem('sp_token');
    secondary.removeItem('sp_user');
    primary.setItem('sp_token', token);
    primary.setItem('sp_user', JSON.stringify(userData));
    setUser(userData);
  };

  // Validate stored token & refresh authoritative user role/status from database
  useEffect(() => {
    const token = localStorage.getItem('sp_token') || sessionStorage.getItem('sp_token');
    if (!token) {
      setAuthChecking(false);
      return;
    }
    api.get('/api/auth/me')
      .then((res) => {
        const freshUser = res.data?.user;
        if (freshUser) {
          setUser(freshUser);
          if (localStorage.getItem('sp_token')) {
            localStorage.setItem('sp_user', JSON.stringify(freshUser));
          } else if (sessionStorage.getItem('sp_token')) {
            sessionStorage.setItem('sp_user', JSON.stringify(freshUser));
          }
        }
      })
      .catch((err) => {
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          clearAuthStorage();
        }
      })
      .finally(() => setAuthChecking(false));
  }, []);

  const login = async (email, password, rememberMe, expectedRole = null) => {
    const res = await api.post('/api/auth/login', {
      email: email.trim(),
      password,
      rememberMe,
      expectedRole,
    });
    persistAuth(res.data.token, res.data.user, rememberMe);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await api.post('/api/auth/register', payload);
    persistAuth(res.data.token, res.data.user, false);
    return res.data.user;
  };

  const updateUserSession = (partial) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...partial };
      if (localStorage.getItem('sp_token')) {
        localStorage.setItem('sp_user', JSON.stringify(updated));
      } else if (sessionStorage.getItem('sp_token')) {
        sessionStorage.setItem('sp_user', JSON.stringify(updated));
      }
      return updated;
    });
  };

  const logout = async () => {
    try {
      await api.post('/api/auth/logout');
    } catch {
      // Ignore network errors on logout
    }
    clearAuthStorage();
  };

  return (
    <AuthContext.Provider value={{ user, authChecking, login, register, logout, updateUserSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
