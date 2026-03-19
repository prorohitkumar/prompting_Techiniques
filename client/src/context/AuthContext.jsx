import { createContext, useContext, useState, useEffect } from 'react';
import api, { getAccessToken } from '../services/api';
import { apiEndpoints } from '../apiEndpoints';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(!!getAccessToken());
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    const handleTokenChange = () => {
      const hasToken = !!getAccessToken();
      setIsLoggedIn(hasToken);
    };

    handleTokenChange();

    const token = getAccessToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    // fetch current user
    (async () => {
      try {
        const res = await api.get(apiEndpoints.USER);
        if (res.data?.user) {
          setUser(res.data.user);
          localStorage.setItem('user', JSON.stringify(res.data.user));
        } else {
          setUser(null);
          localStorage.removeItem('user');
        }
      } catch (err) {
        console.error('AuthContext: Failed to fetch user', err);
        setUser(null);
        localStorage.removeItem('user');
        setAuthError(true);
      } finally {
        setLoading(false);
      }
    })();

    // No cleanup needed for token change
  }, [isLoggedIn]);

  return (
    <AuthContext.Provider value={{ isLoggedIn, setIsLoggedIn, user, setUser, loading, authError }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
