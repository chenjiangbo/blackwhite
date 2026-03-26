'use client';

import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import PaginationBar from '@/components/PaginationBar';
import { usePollingJson } from '@/hooks/use-polling-json';
import { buildApiUrl, downloadText, resolveSinceHours } from '@/lib/console';
import { formatCurrency, formatDateTime, formatNumber, truncate } from '@/lib/format';
import type { AdminAppsResponse, AdminUsageResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default function UsageAndCostPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading usage...</div>}>
      <UsageAndCost />
    </Suspense>
  );
}

function UsageAndCost() {
  const searchParams = useSearchParams();
  const [endpointFilter, setEndpointFilter] = useState<'all' | 'chat_completions' | 'responses'>('all');
  const [page, setPage] = useState(1);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [breakdownView, setBreakdownView] = useState<'app' | 'model' | 'endpoint'>('app');
  const sinceHours = resolveSinceHours(searchParams.get('range'), searchParams.get('customHours'));
  const query = searchParams.get('q') ?? '';
  const url = useMemo(
    () =>
      buildApiUrl('/api/admin/usage', {
        page,
        page_size: 20,
        since_hours: sinceHours,
        app_id: selectedAppId,
        query,
        endpoint_type: endpointFilter === 'all' ? null : endpointFilter,
      }),
    [endpointFilter, page, query, selectedAppId, sinceHours]
  );
  const { data, error } = usePollingJson<AdminUsageResponse>(url, 10000);
  const appsUrl = useMemo(
    () => buildApiUrl('/api/admin/apps', { page: 1, page_size: 200, since_hours: 24 * 365 }),
    []
  );
  const { data: appsData } = usePollingJson<AdminAppsResponse>(appsUrl, 60000);
  const summary = data?.summary;
  const averageCostPer1k = summary?.total_tokens ? (summary.estimated_cost / summary.total_tokens) * 1000 : 0;
  const forecastedSpend = projectMonthlySpend(summary?.estimated_cost ?? 0, sinceHours);
  const efficiencyLeader = useMemo(() => findEfficiencyLeader(data?.items ?? []), [data?.items]);
  const costComparison = useMemo(() => buildCostComparison(summary?.prompt_tokens ?? 0, summary?.completion_tokens ?? 0), [summary?.completion_tokens, summary?.prompt_tokens]);
  const breakdownRows = useMemo(() => buildBreakdownRows(data?.items ?? [], breakdownView), [breakdownView, data?.items]);

  return (
    <div className="p-8 max-w-[1500px] mx-auto space-y-8">
      <section className="flex justify-between items-end">
        <div>
          <span className="font-label text-xs text-primary/70 tracking-[0.2em] uppercase">Financial & Token Analytics</span>
          <h2 className="text-3xl font-headline font-semibold tracking-tight mt-1">Usage & Cost</h2>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={endpointFilter}
            onChange={(event) => {
              setEndpointFilter(event.target.value as typeof endpointFilter);
              setPage(1);
            }}
            className="rounded-lg border border-outline-variant/20 bg-surface px-3 py-2 text-[10px] font-label uppercase tracking-widest text-neutral-300"
          >
            <option value="all">All Endpoints</option>
            <option value="chat_completions">Chat</option>
            <option value="responses">Responses</option>
          </select>
          <select
            value={selectedAppId ?? 'all'}
            onChange={(event) => {
              setSelectedAppId(event.target.value === 'all' ? null : event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-outline-variant/20 bg-surface px-3 py-2 text-[10px] font-label uppercase tracking-widest text-neutral-300"
          >
            <option value="all">All Apps</option>
            {(appsData?.items ?? []).map((app) => (
              <option key={app.app_id} value={app.app_id}>
                {app.app_id}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => downloadText(`usage-${sinceHours}h.json`, JSON.stringify(data ?? {}, null, 2))}
            className="bg-primary-container text-on-primary-container px-4 py-2 text-xs font-label uppercase tracking-widest hover:brightness-110 transition-all flex items-center gap-2 rounded-sm shadow-[0_0_15px_rgba(180,197,255,0.15)]"
          >
            <span className="material-symbols-outlined text-sm">download</span>
            Export Invoice
          </button>
        </div>
      </section>

      {error ? <div className="rounded-xl border border-error/20 bg-error/10 p-5 text-sm text-error">{error}</div> : null}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard label={`Total Cost (${formatRangeLabel(sinceHours)})`} value={formatCurrency(summary?.estimated_cost)} hint={`Currency: ${summary?.currency ?? 'USD'}`} />
        <MetricCard label="Forecasted Spend" value={formatCurrency(forecastedSpend)} hint="Projected monthly run rate from selected range" />
        <MetricCard
          label="Efficiency Leader"
          value={efficiencyLeader?.label ?? '--'}
          hint={efficiencyLeader ? `${formatCurrency(efficiencyLeader.avgCostPer1k)} avg / 1K tokens` : 'Waiting for usage data'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-8 bg-surface p-6 rounded-xl border border-outline-variant/10">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-sm font-label uppercase tracking-widest text-on-surface-variant flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary-container"></span>
              Cost Composition
            </h3>
            <div className="flex gap-2">
              <LegendPill color="bg-primary" label="INPUT TOKENS" />
              <LegendPill color="bg-tertiary" label="OUTPUT TOKENS" />
            </div>
          </div>
          <div className="h-64 flex items-end justify-between gap-3 px-2">
            {costComparison.map((item) => (
              <div key={item.label} className="flex flex-1 flex-col items-center gap-2">
                <div className="relative w-full rounded-t-sm bg-surface-container-high" style={{ height: `${item.totalHeight}px` }}>
                  <div className="absolute inset-x-0 bottom-0 rounded-t-sm bg-primary/60" style={{ height: `${item.inputHeight}px` }}></div>
                  <div className="absolute inset-x-0 bottom-0 rounded-t-sm bg-tertiary/70" style={{ height: `${item.outputHeight}px` }}></div>
                </div>
                <span className="text-[9px] font-label text-neutral-600">{item.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-5 flex items-center justify-between text-[10px] font-label uppercase tracking-widest text-neutral-500">
            <span>Total Tokens {formatNumber(summary?.total_tokens)}</span>
            <span>Avg / 1K {formatCurrency(averageCostPer1k)}</span>
          </div>
        </section>

        <section className="lg:col-span-4 bg-surface p-6 rounded-xl border border-outline-variant/10 flex flex-col">
          <h3 className="text-sm font-label uppercase tracking-widest text-on-surface-variant mb-6">Token Flow Analysis</h3>
          <div className="flex-1 flex flex-col justify-center">
            <div className="space-y-6">
              <AnalysisBar
                label="Input Tokens"
                value={`${formatNumber(summary?.prompt_tokens)} tokens`}
                ratio={summary?.total_tokens ? (summary.prompt_tokens / summary.total_tokens) * 100 : 0}
                accent="bg-primary"
                accentText="text-primary"
              />
              <AnalysisBar
                label="Output Tokens"
                value={`${formatNumber(summary?.completion_tokens)} tokens`}
                ratio={summary?.total_tokens ? (summary.completion_tokens / summary.total_tokens) * 100 : 0}
                accent="bg-tertiary"
                accentText="text-tertiary"
              />
              <div className="rounded border border-tertiary/10 bg-tertiary/5 p-4">
                <p className="text-[11px] leading-relaxed text-tertiary-fixed-dim">
                  Current range contains <span className="font-bold underline">{formatNumber(summary?.request_count)}</span> billable usage records.
                  Output token share is <span className="font-bold underline">{summary?.total_tokens ? `${Math.round((summary.completion_tokens / summary.total_tokens) * 100)}%` : '0%'}</span>.
                </p>
              </div>
            </div>
          </div>
          <button className="mt-6 w-full rounded bg-surface-container-highest py-2 text-[10px] font-label uppercase tracking-widest transition-colors hover:bg-surface-bright">
            Export Monthly Report
          </button>
        </section>
      </div>

      <section className="bg-surface rounded-xl border border-outline-variant/10 overflow-hidden">
        <div className="px-6 py-4 border-b border-outline-variant/15 flex items-center justify-between">
          <div className="flex gap-8">
            <BreakdownTab label="By App" active={breakdownView === 'app'} onClick={() => setBreakdownView('app')} />
            <BreakdownTab label="By Model" active={breakdownView === 'model'} onClick={() => setBreakdownView('model')} />
            <BreakdownTab label="By Endpoint" active={breakdownView === 'endpoint'} onClick={() => setBreakdownView('endpoint')} />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => downloadText(`usage-breakdown-${breakdownView}.json`, JSON.stringify(breakdownRows, null, 2))}
              className="material-symbols-outlined rounded p-1.5 text-sm text-neutral-500 transition-colors hover:bg-surface-container-high"
            >
              download
            </button>
            {selectedAppId ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedAppId(null);
                  setPage(1);
                }}
                className="rounded border border-outline-variant/20 px-3 py-1 text-[10px] font-label uppercase tracking-widest text-neutral-400"
              >
                Clear App Filter
              </button>
            ) : null}
          </div>
        </div>
        <div className="overflow-x-auto p-6">
          <table className="w-full min-w-[820px] text-left border-collapse">
            <thead>
              <tr className="text-[10px] font-label text-neutral-500 uppercase tracking-[0.2em]">
                <th className="pb-4 font-medium">{breakdownView === 'app' ? 'Application Name' : breakdownView === 'model' ? 'Model' : 'Endpoint'}</th>
                <th className="pb-4 font-medium">Requests</th>
                <th className="pb-4 font-medium">Tokens (In/Out)</th>
                <th className="pb-4 font-medium">Spend Share</th>
                <th className="pb-4 font-medium text-right">Cost</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {breakdownRows.map((row, index) => (
                <tr
                  key={`${breakdownView}-${row.label}`}
                  className={`border-t border-outline-variant/10 transition-colors ${index % 2 === 0 ? 'hover:bg-surface-bright' : 'bg-surface-container-low/20 hover:bg-surface-bright'} ${row.isClickable ? 'cursor-pointer' : ''}`}
                  onClick={
                    row.isClickable
                      ? () => {
                          setSelectedAppId(row.label);
                          setPage(1);
                        }
                      : undefined
                  }
                >
                  <td className="py-4">
                    <div className="flex items-center gap-3">
                      <div className={`h-2 w-2 rounded-full ${row.dotTone}`}></div>
                      <span className="font-medium">{truncate(row.label, 28)}</span>
                    </div>
                  </td>
                  <td className="py-4 font-mono text-xs">{formatNumber(row.requestCount)}</td>
                  <td className="py-4 font-mono text-xs text-neutral-400">
                    {formatNumber(row.promptTokens)} / {formatNumber(row.completionTokens)}
                  </td>
                  <td className="py-4">
                    <span className={`rounded px-2 py-0.5 text-[10px] font-label ${row.shareTone}`}>
                      {row.shareLabel}
                    </span>
                  </td>
                  <td className="py-4 text-right font-mono">{formatCurrency(row.estimatedCost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-surface-container-low rounded-xl border border-outline-variant/10 overflow-hidden">
        <div className="px-6 py-3 bg-surface-container-high/50 flex items-center justify-between">
          <h3 className="text-[10px] font-label uppercase tracking-widest text-neutral-400">
            Atomic Usage Stream {selectedAppId ? `· ${selectedAppId}` : ''}
          </h3>
          <span className="text-[9px] font-mono text-primary animate-pulse">LIVE FEED ACTIVATED</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left">
            <thead>
              <tr className="border-b border-outline-variant/10 text-[9px] font-label uppercase tracking-widest text-neutral-600">
                <th className="px-6 py-3">Timestamp</th>
                <th className="px-6 py-3">Usage ID</th>
                <th className="px-6 py-3">App</th>
                <th className="px-6 py-3">Model</th>
                <th className="px-6 py-3">Tokens</th>
                <th className="px-6 py-3 text-right">Cost (USD)</th>
              </tr>
            </thead>
            <tbody className="text-[11px] font-mono text-neutral-400">
              {(data?.items ?? []).map((record) => (
                <tr key={record.id} className="border-b border-outline-variant/5 transition-colors hover:bg-surface-bright">
                  <td className="whitespace-nowrap px-6 py-2">{formatDateTime(record.created_at)}</td>
                  <td className="px-6 py-2 text-primary-fixed-dim">usage_{String(record.id).padStart(6, '0')}</td>
                  <td className="px-6 py-2">{record.app_id}</td>
                  <td className="px-6 py-2">{truncate(record.model, 28)}</td>
                  <td className="px-6 py-2 text-tertiary">{formatNumber(record.total_tokens)}</td>
                  <td className="px-6 py-2 text-right text-on-surface">{formatCurrency(record.estimated_cost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <PaginationBar pagination={data?.pagination} onPageChange={setPage} />
      </section>
    </div>
  );
}

function MetricCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="bg-surface p-6 rounded-xl border border-outline-variant/10 shadow-sm flex flex-col justify-between">
      <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500 mb-2">{label}</p>
      <div className="flex items-baseline gap-2">
        <h3 className="text-3xl font-mono font-bold">{value}</h3>
      </div>
      <p className="text-[10px] font-label text-neutral-500 uppercase mt-4">{hint}</p>
    </div>
  );
}

function LegendPill({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-full bg-surface-container-low px-3 py-1">
      <span className={`h-2 w-2 rounded-full ${color}`}></span>
      <span className="text-[10px] font-label text-neutral-400">{label}</span>
    </div>
  );
}

function AnalysisBar({
  label,
  value,
  ratio,
  accent,
  accentText,
}: {
  label: string;
  value: string;
  ratio: number;
  accent: string;
  accentText: string;
}) {
  return (
    <div>
      <div className="mb-2 flex justify-between text-[10px] font-label">
        <span className="text-neutral-500 uppercase">{label}</span>
        <span className={accentText}>{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
        <div className={`h-full ${accent}`} style={{ width: `${Math.max(6, Math.min(ratio, 100))}%` }}></div>
      </div>
    </div>
  );
}

function BreakdownTab({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border-b-2 pb-4 text-xs font-label uppercase tracking-widest ${active ? 'border-primary text-primary' : 'border-transparent text-neutral-500 transition-colors hover:text-neutral-300'}`}
    >
      {label}
    </button>
  );
}

function projectMonthlySpend(cost: number, sinceHours: number | null): number {
  if (!cost || !sinceHours) {
    return cost;
  }
  const days = sinceHours / 24;
  if (!days) {
    return cost;
  }
  return (cost / days) * 30;
}

function formatRangeLabel(sinceHours: number | null): string {
  if (sinceHours === null) {
    return 'Selected Range';
  }
  if (sinceHours === 1) {
    return 'Last 1h';
  }
  if (sinceHours === 24) {
    return 'Last 24h';
  }
  if (sinceHours % 24 === 0) {
    return `Last ${sinceHours / 24}d`;
  }
  return `Last ${sinceHours}h`;
}

function buildCostComparison(promptTokens: number, completionTokens: number) {
  const total = Math.max(promptTokens + completionTokens, 1);
  const buckets = [
    { label: 'INPUT', value: promptTokens, color: 'input' },
    { label: 'OUTPUT', value: completionTokens, color: 'output' },
    { label: 'TOTAL', value: total, color: 'total' },
    { label: 'REQS', value: Math.round(total / 1000), color: 'requests' },
  ];
  const max = Math.max(...buckets.map((item) => item.value), 1);
  return buckets.map((item) => {
    const totalHeight = 64 + (item.value / max) * 160;
    if (item.label === 'INPUT') {
      return { label: item.label, totalHeight, inputHeight: totalHeight, outputHeight: 0 };
    }
    if (item.label === 'OUTPUT') {
      return { label: item.label, totalHeight, inputHeight: 0, outputHeight: totalHeight };
    }
    return {
      label: item.label,
      totalHeight,
      inputHeight: totalHeight * (promptTokens / total),
      outputHeight: totalHeight * (completionTokens / total),
    };
  });
}

function findEfficiencyLeader(items: AdminUsageResponse['items']) {
  const buckets = new Map<string, { cost: number; tokens: number }>();
  for (const item of items) {
    const model = item.model ?? 'unknown';
    const current = buckets.get(model) ?? { cost: 0, tokens: 0 };
    current.cost += item.estimated_cost;
    current.tokens += item.total_tokens;
    buckets.set(model, current);
  }
  let winner: { label: string; avgCostPer1k: number } | null = null;
  for (const [label, value] of buckets.entries()) {
    if (!value.tokens) {
      continue;
    }
    const avgCostPer1k = (value.cost / value.tokens) * 1000;
    if (!winner || avgCostPer1k < winner.avgCostPer1k) {
      winner = { label, avgCostPer1k };
    }
  }
  return winner;
}

function buildBreakdownRows(items: AdminUsageResponse['items'], view: 'app' | 'model' | 'endpoint') {
  const buckets = new Map<
    string,
    {
      label: string;
      requestCount: number;
      promptTokens: number;
      completionTokens: number;
      estimatedCost: number;
    }
  >();
  for (const item of items) {
    const label =
      view === 'app' ? item.app_id : view === 'model' ? item.model ?? 'unknown' : item.endpoint_type;
    const current = buckets.get(label) ?? {
      label,
      requestCount: 0,
      promptTokens: 0,
      completionTokens: 0,
      estimatedCost: 0,
    };
    current.requestCount += 1;
    current.promptTokens += item.prompt_tokens;
    current.completionTokens += item.completion_tokens;
    current.estimatedCost += item.estimated_cost;
    buckets.set(label, current);
  }

  const totalCost = Array.from(buckets.values()).reduce((sum, row) => sum + row.estimatedCost, 0) || 1;
  return Array.from(buckets.values())
    .sort((left, right) => right.estimatedCost - left.estimatedCost)
    .map((row, index) => {
      const share = (row.estimatedCost / totalCost) * 100;
      return {
        ...row,
        shareLabel: `${share.toFixed(1)}%`,
        shareTone:
          share >= 40
            ? 'bg-primary/10 text-primary'
            : share >= 15
              ? 'bg-tertiary/10 text-tertiary'
              : 'bg-surface-container-high text-neutral-400',
        dotTone:
          index % 3 === 0 ? 'bg-primary-container' : index % 3 === 1 ? 'bg-secondary' : 'bg-error/50',
        isClickable: view === 'app',
      };
    });
}
