import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';

export interface User {
  id: number;
  email: string;
  name: string | null;
  preferences?: string | null;
  githubLinked?: boolean;
  jiraWebhook?: string | null;
  slackWebhook?: string | null;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem('token');
    } catch {
      return null;
    }
  });

  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [isLoading] = useState<boolean>(false);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('last_view');
      localStorage.removeItem('rg_cached_repos');
      localStorage.removeItem('rg_cached_scans');
      localStorage.removeItem('rg_cached_analytics');
    } catch (e) {}
  }, []);

  const refreshUser = useCallback(async () => {
    const currentToken = localStorage.getItem('token');
    if (!currentToken) return;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const res = await fetch('/api/me', {
        headers: { 'Authorization': `Bearer ${currentToken}` },
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const freshUser = await res.json();
        setUser(freshUser);
        localStorage.setItem('user', JSON.stringify(freshUser));
      } else if (res.status === 401) {
        logout();
      }
    } catch {
      // Backend cold start / offline: preserve cached session
    }
  }, [logout]);

  useEffect(() => {
    const currentToken = localStorage.getItem('token');
    if (!currentToken) return;

    try {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        if (parsed.preferences) {
          const prefs = JSON.parse(parsed.preferences);
          if (prefs.theme) {
            if (prefs.theme === 'default') {
              document.body.removeAttribute('data-theme');
            } else {
              document.body.setAttribute('data-theme', prefs.theme);
            }
          }
        }
      }
    } catch (e) {}

    refreshUser();
  }, [refreshUser]);

  const login = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    try {
      localStorage.setItem('token', newToken);
      localStorage.setItem('user', JSON.stringify(newUser));
      localStorage.setItem('last_view', 'dashboard');
    } catch (e) {}
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, refreshUser, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
