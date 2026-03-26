'use client';

import { MouseEvent, useSyncExternalStore } from 'react';

import { useTheme } from '@/components/theme-provider';

export default function ThemeToggle() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const ready = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const isDark = resolvedTheme === 'dark';

  async function handleToggle(event: MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const origin = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };

    await toggleTheme(origin);
  }

  return (
    <button
      type="button"
      onClick={ready ? handleToggle : undefined}
      className="material-symbols-outlined text-theme-muted hover:text-primary transition-colors cursor-pointer active:opacity-70"
      title={!ready ? 'Toggle theme' : isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      aria-label={!ready ? 'Toggle theme' : isDark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      {!ready ? 'contrast' : isDark ? 'light_mode' : 'dark_mode'}
    </button>
  );
}
