import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

const ThemeContext = createContext();
const THEME_STORAGE_KEY = 'motafawweq_theme';
const THEME_USER_SET_KEY = 'motafawweq_theme_user_set';

const getInitialTheme = () => {
  try {
    const userSet = localStorage.getItem(THEME_USER_SET_KEY) === '1';
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (userSet && (saved === 'light' || saved === 'dark')) return saved;
  } catch {
    // ignore storage errors
  }
  return 'dark';
};

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const setTheme = useCallback((next) => {
    setThemeState((prev) => {
      const resolved = typeof next === 'function' ? next(prev) : next;
      const valid = resolved === 'light' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_STORAGE_KEY, valid);
        localStorage.setItem(THEME_USER_SET_KEY, '1');
      } catch {
        // ignore storage errors
      }
      return valid;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, [setTheme]);

  const value = useMemo(
    () => ({ theme, isDark: theme === 'dark', toggleTheme, setTheme }),
    [theme, toggleTheme, setTheme]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
