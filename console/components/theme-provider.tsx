'use client';

import { createContext, startTransition, useContext, useEffect, useState } from 'react';

type Theme = 'dark' | 'light';

type ThemeToggleOrigin = {
  x: number;
  y: number;
};

type ThemeContextValue = {
  theme: Theme;
  resolvedTheme: Theme;
  mounted: boolean;
  setTheme: (theme: Theme, origin?: ThemeToggleOrigin) => Promise<void>;
  toggleTheme: (origin?: ThemeToggleOrigin) => Promise<void>;
};

type ViewTransition = {
  finished: Promise<void>;
};

const THEME_STORAGE_KEY = 'bw-console-theme';

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getPreferredTheme(): Theme {
  if (typeof window === 'undefined') {
    return 'dark';
  }

  const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (storedTheme === 'light' || storedTheme === 'dark') {
    return storedTheme;
  }

  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  window.localStorage.setItem(THEME_STORAGE_KEY, theme);
}

function getMaxRadius(x: number, y: number) {
  const width = window.innerWidth;
  const height = window.innerHeight;

  return Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof document === 'undefined') {
      return 'dark';
    }

    return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const preferredTheme = getPreferredTheme();
    applyTheme(preferredTheme);
    startTransition(() => {
      setThemeState(preferredTheme);
      setMounted(true);
    });
  }, []);

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key !== THEME_STORAGE_KEY) {
        return;
      }

      const nextTheme = event.newValue === 'light' ? 'light' : 'dark';
      applyTheme(nextTheme);
      startTransition(() => {
        setThemeState(nextTheme);
      });
    }

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  async function setTheme(nextTheme: Theme, origin?: ThemeToggleOrigin) {
    const root = document.documentElement;

    if (!mounted || theme === nextTheme) {
      applyTheme(nextTheme);
      startTransition(() => {
        setThemeState(nextTheme);
      });
      return;
    }

    const themedDocument = document as Document & {
      startViewTransition?: (updateCallback: () => void | Promise<void>) => ViewTransition;
    };

    if (!origin || typeof themedDocument.startViewTransition !== 'function') {
      applyTheme(nextTheme);
      startTransition(() => {
        setThemeState(nextTheme);
      });
      return;
    }

    const radius = getMaxRadius(origin.x, origin.y);
    root.style.setProperty('--theme-transition-x', `${origin.x}px`);
    root.style.setProperty('--theme-transition-y', `${origin.y}px`);
    root.style.setProperty('--theme-transition-radius', `${radius}px`);
    root.dataset.themeTransition = nextTheme;

    const transition = themedDocument.startViewTransition(() => {
      applyTheme(nextTheme);
      startTransition(() => {
        setThemeState(nextTheme);
      });
    });

    try {
      await transition.finished;
    } finally {
      delete root.dataset.themeTransition;
    }
  }

  async function toggleTheme(origin?: ThemeToggleOrigin) {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    await setTheme(nextTheme, origin);
  }

  const value: ThemeContextValue = {
    theme,
    resolvedTheme: theme,
    mounted,
    setTheme,
    toggleTheme,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}
