'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import ThemeToggle from '@/components/theme-toggle';

const rangeOptions = [
  { label: 'Last 1h', value: '1h' },
  { label: '24h', value: '24h' },
  { label: '7d', value: '7d' },
  { label: 'Custom', value: 'custom' },
];

export default function TopNav() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentSearchValue = searchParams.get('q') ?? '';
  const [searchValue, setSearchValue] = useState(currentSearchValue);
  const [showCustomRange, setShowCustomRange] = useState(false);
  const [customHours, setCustomHours] = useState(searchParams.get('customHours') ?? '48');
  const [showSettings, setShowSettings] = useState(false);

  const selectedRange = searchParams.get('range') ?? '24h';
  const currentQuery = searchParams.toString();

  const healthHint = useMemo(
    () => ({
      gateway: '/api/* -> gateway proxy',
      consoleAppId: 'configured server-side',
    }),
    []
  );

  useEffect(() => {
    if (searchValue === currentSearchValue) {
      return;
    }
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (searchValue.trim()) {
        params.set('q', searchValue.trim());
      } else {
        params.delete('q');
      }
      const nextQuery = params.toString();
      const nextUrl = nextQuery ? `${pathname}?${nextQuery}` : pathname;
      const currentUrl = currentQuery ? `${pathname}?${currentQuery}` : pathname;
      if (nextUrl !== currentUrl) {
        router.replace(nextUrl, { scroll: false });
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
    };
  }, [currentQuery, currentSearchValue, pathname, router, searchParams, searchValue]);

  function updateParams(updater: (params: URLSearchParams) => void) {
    const params = new URLSearchParams(currentQuery);
    updater(params);
    const nextQuery = params.toString();
    router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
  }

  function setRange(value: string) {
    if (value === 'custom') {
      setShowCustomRange((current) => !current);
      updateParams((params) => {
        params.set('range', 'custom');
        params.set('customHours', customHours);
      });
      return;
    }
    setShowCustomRange(false);
    updateParams((params) => {
      params.set('range', value);
      params.delete('customHours');
    });
  }

  function refreshNow() {
    router.refresh();
    window.dispatchEvent(new CustomEvent('bw:refresh'));
  }

  return (
    <>
      <header className="fixed top-0 right-0 left-64 h-16 z-30 bg-chrome/88 border-b border-outline-variant/15 backdrop-blur-xl flex justify-between items-center px-8 transition-colors duration-300">
        <div className="flex items-center gap-4 flex-1">
          <div className="relative w-full max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-theme-subtle text-sm">search</span>
            <input
              type="text"
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="SEARCH ENDPOINTS..."
              className="w-full bg-surface-container-lowest border border-outline-variant/15 text-[10px] font-label tracking-widest pl-10 pr-4 py-2 rounded focus:ring-1 focus:ring-primary text-on-surface placeholder:text-theme-faint transition-colors duration-300"
            />
          </div>
          {showCustomRange ? (
            <div className="flex items-center gap-2 rounded-lg border border-outline-variant/20 bg-surface-container-low px-3 py-2 transition-colors duration-300">
              <label className="text-[10px] font-label uppercase tracking-widest text-theme-subtle">Hours</label>
              <input
                type="number"
                min={1}
                max={24 * 365}
                value={customHours}
                onChange={(event) => setCustomHours(event.target.value)}
                className="w-20 rounded bg-surface-container-lowest border border-outline-variant/15 px-2 py-1 text-xs font-mono text-on-surface transition-colors duration-300"
              />
              <button
                type="button"
                onClick={() =>
                  updateParams((params) => {
                    params.set('range', 'custom');
                    params.set('customHours', customHours);
                  })
                }
                className="rounded bg-primary-container px-3 py-1 text-[10px] font-label uppercase tracking-widest text-on-primary-container"
              >
                Apply
              </button>
            </div>
          ) : null}
        </div>

        <nav className="flex items-center gap-8 px-8">
          {rangeOptions.map((option) => {
            const isActive = selectedRange === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setRange(option.value)}
                className={`font-mono text-xs uppercase tracking-widest transition-colors ${
                  isActive
                    ? 'text-primary border-b-2 border-primary py-5'
                    : 'text-theme-subtle hover:text-primary'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-4">
          <ThemeToggle />
          <button
            type="button"
            onClick={refreshNow}
            className="material-symbols-outlined text-theme-muted hover:text-primary transition-colors cursor-pointer active:opacity-70"
            title="Refresh current view"
          >
            refresh
          </button>
          <button
            type="button"
            onClick={() => router.push('/stream')}
            className="material-symbols-outlined text-theme-muted hover:text-primary transition-colors cursor-pointer active:opacity-70"
            title="Open Stream Inspector"
          >
            sensors
          </button>
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="material-symbols-outlined text-theme-muted hover:text-primary transition-colors cursor-pointer active:opacity-70"
            title="Open console settings"
          >
            settings
          </button>
        </div>
      </header>

      {showSettings ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/60 backdrop-blur-sm p-6">
          <div className="w-full max-w-xl rounded-2xl border border-outline-variant/20 bg-surface shadow-2xl overflow-hidden transition-colors duration-300">
            <div className="flex items-center justify-between border-b border-outline-variant/15 px-6 py-4">
              <h3 className="text-sm font-semibold tracking-tight">Console Settings</h3>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="material-symbols-outlined text-theme-subtle hover:text-on-surface"
              >
                close
              </button>
            </div>
            <div className="space-y-4 px-6 py-5 text-sm text-theme-muted">
              <div className="rounded-xl border border-outline-variant/15 bg-surface-container-low p-4 transition-colors duration-300">
                <div className="text-[10px] font-label uppercase tracking-widest text-theme-subtle">Gateway Base URL</div>
                <div className="mt-2 font-mono text-xs text-primary break-all">{healthHint.gateway}</div>
              </div>
              <div className="rounded-xl border border-outline-variant/15 bg-surface-container-low p-4 transition-colors duration-300">
                <div className="text-[10px] font-label uppercase tracking-widest text-theme-subtle">Console App ID</div>
                <div className="mt-2 font-mono text-xs text-primary break-all">{healthHint.consoleAppId}</div>
              </div>
              <div className="rounded-xl border border-outline-variant/15 bg-surface-container-low p-4 text-xs leading-relaxed text-theme-muted transition-colors duration-300">
                Global search filters the current page. Time range updates backend queries. Refresh triggers an immediate
                refetch for the current console view.
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
