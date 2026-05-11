import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { setAuthToken, clearAuthToken } from '../api/client';

const AuthContext = createContext(null);

/**
 * AuthProvider
 *
 * In production this wraps AWS Amplify's Cognito auth.
 * In development (VITE_MOCK_AUTH=true) it accepts any email/password
 * and mints a fake JWT so you can develop without a Cognito pool.
 */
export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session on load
  useEffect(() => {
    const stored = sessionStorage.getItem('cs_user');
    if (stored) {
      const u = JSON.parse(stored);
      setUser(u);
      setAuthToken(u.token);
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (email, password) => {
    const isMock = import.meta.env.VITE_MOCK_AUTH === 'true' || import.meta.env.DEV;

    if (isMock) {
      // Dev mock — any credentials work, role set by email prefix
      const role = email.startsWith('manager') ? 'procurement-manager'
                 : email.startsWith('ops')      ? 'logistics-ops'
                 : 'warehouse-staff';

      const payload = { sub: 'dev-user-001', email, 'cognito:groups': [role], name: email.split('@')[0] };
      const fakeToken = `dev.${btoa(JSON.stringify(payload))}.sig`;

      const u = { email, name: payload.name, role, token: fakeToken, groups: [role] };
      setUser(u);
      setAuthToken(fakeToken);
      sessionStorage.setItem('cs_user', JSON.stringify(u));
      return u;
    }

    // Production — POST to your Cognito auth endpoint or use Amplify
    const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw new Error('Invalid credentials');
    const { token, user: serverUser } = await res.json();
    setUser(serverUser);
    setAuthToken(token);
    sessionStorage.setItem('cs_user', JSON.stringify({ ...serverUser, token }));
    return serverUser;
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    clearAuthToken();
    sessionStorage.removeItem('cs_user');
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
