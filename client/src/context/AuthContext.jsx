import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { api, setStoredToken, getStoredToken } from '../services/api.js';

const AuthContext = createContext(null);

function authReducer(state, action) {
  switch (action.type) {
    case 'loaded':
      return { user: action.user, loading: false };
    case 'authenticated':
      return { user: action.user, loading: false };
    case 'loggedOut':
      return { user: null, loading: false };
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [{ user, loading }, dispatch] = useReducer(authReducer, {
    user: null,
    loading: true,
  });

  useEffect(() => {
    async function loadUser() {
      const token = getStoredToken();
      if (!token) {
        dispatch({ type: 'loaded', user: null });
        return;
      }
      try {
        const res = await api.auth.getMe();
        dispatch({ type: 'loaded', user: res.user });
      } catch (err) {
        console.warn('Session expired or invalid, logging out', err);
        setStoredToken(null);
        dispatch({ type: 'loaded', user: null });
      }
    }
    loadUser();
  }, []);

  const login = async (credentials) => {
    const res = await api.auth.login(credentials);
    setStoredToken(res.token);
    dispatch({ type: 'authenticated', user: res.user });
    return res;
  };

  const register = async (userData) => {
    const res = await api.auth.register(userData);
    setStoredToken(res.token);
    dispatch({ type: 'authenticated', user: res.user });
    return res;
  };

  const logout = () => {
    setStoredToken(null);
    dispatch({ type: 'loggedOut' });
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
