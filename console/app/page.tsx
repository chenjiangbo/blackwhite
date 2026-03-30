'use client';

import { Suspense, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';

import { usePollingJson } from '@/hooks/use-polling-json';
import { buildApiUrl, downloadText, resolveSinceHours } from '@/lib/console';
import { formatCurrency, formatNumber, truncate } from '@/lib/format';
import type { AdminRequestsResponse, DashboardData } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-theme-subtle">Loading dashboard...</div>}>
      <Dashboard />
    </Suspense>
  );
}

function Dashboard() {
  const searchParams = useSearchParams();
  const sinceHours = resolveSinceHours(searchParams.get('range'), searchParams.get('customHours'));
  const query = searchParams.get('q') ?? '';

  const summaryUrl = useMemo(
    () => buildApiUrl('/api/admin/dashboard', { since_hours: sinceHours, query }),
    [query, sinceHours]
  );
  const requestsUrl = useMemo(
    () => buildApiUrl('/api/admin/requests', { page: 1, page_size: 8, since_hours: sinceHours, query }),
    [query, sinceHours]
  );

  const { data, error, loading } = usePollingJson<DashboardData>(summaryUrl, 10000);
  const { data: requestsData } = usePollingJson<AdminRequestsResponse>(requestsUrl, 8000);

  const successRate = useMemo(() => {
    const items = requestsData?.items ?? [];
    if (!items.length) {
      return 100;
    }
    const success = items.filter((item) => (item.status_code ?? 0) < 400).length;
    return (success / items.length) * 100;
  }, [requestsData?.items]);

  const errRate = Math.max(0, 100 - successRate);
  const recentRequests = requestsData?.items ?? [];
  const estimatedMonthlyCost = projectMonthlySpend(data?.estimated_cost ?? 0, sinceHours);
  const rangeLabel = formatRangeLabel(sinceHours);

  return (
    <div className="mx-auto max-w-[1600px] p-8">
      <div className="mb-10 flex justify-between items-end">
        <div>
          <h2 className="mb-1 text-3xl font-headline font-semibold tracking-tight text-on-surface">Dashboard</h2>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-tertiary animate-pulse shadow-[0_0_8px_rgba(115,216,199,0.5)]"></span>
            <span className="font-label text-xs uppercase tracking-wider text-tertiary">
              {loading ? 'Loading System State' : error ? 'System Needs Attention' : 'System Operational'}
            </span>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => downloadText(`dashboard-${sinceHours ?? 'range'}h.json`, JSON.stringify({ summary: data, requests: recentRequests }, null, 2))}
            className="rounded-lg border border-outline-variant/20 bg-surface-container px-4 py-2 text-xs font-label uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-bright"
          >
            Export Report
          </button>
          <button
            type="button"
            onClick={() => {
              window.location.href = '/chat';
            }}
            className="flex items-center gap-2 rounded-lg bg-primary-container px-4 py-2 text-xs font-label font-bold uppercase tracking-widest text-on-primary-container transition-all hover:shadow-[0_0_15px_rgba(180,197,255,0.3)]"
          >
            <span className="material-symbols-outlined text-sm">add</span>
            New Request
          </button>
        </div>
      </div>

      {error ? (
        <div className="mb-8 rounded-xl border border-error/20 bg-error/10 p-5 text-sm text-error">{error}</div>
      ) : null}

      <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard label={`Requests (${rangeLabel})`} value={formatNumber(data?.request_count)} meta={`+ ${formatNumber(recentRequests.length)} active samples`} variant="spark" />
        <MetricCard label="Total Jobs" value={formatNumber(data?.total_jobs)} meta={`Running: ${formatNumber(data?.running_jobs)}`} variant="jobs" />
        <MetricCard label="Success Rate" value={`${successRate.toFixed(2)}%`} meta={`${errRate.toFixed(2)}% err rate`} variant="success" />
        <CostOverviewCard
          todayCost={data?.estimated_cost_today ?? 0}
          totalCost={data?.estimated_cost_all_time ?? 0}
          estimatedMonthlyCost={estimatedMonthlyCost}
          dailyCosts={data?.daily_costs ?? []}
        />
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="overflow-hidden rounded-xl border border-outline-variant/10 bg-surface">
          <div className="flex items-center justify-between border-b border-outline-variant/5 bg-surface-container-low p-4">
            <h4 className="text-xs font-label font-bold uppercase tracking-widest">Top Applications</h4>
            <span className="material-symbols-outlined text-sm text-neutral-500">more_horiz</span>
          </div>
          <div className="p-2">
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-outline-variant/5">
                {(data?.top_apps ?? []).map((app) => (
                  <tr key={app.app_id} className="transition-colors hover:bg-surface-bright">
                    <td className="px-2 py-3 font-medium">{app.app_id}</td>
                    <td className="px-2 py-3 text-right font-mono">{formatCurrency(app.estimated_cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-outline-variant/10 bg-surface">
          <div className="flex items-center justify-between border-b border-outline-variant/5 bg-surface-container-low p-4">
            <h4 className="text-xs font-label font-bold uppercase tracking-widest">Top Models</h4>
            <span className="material-symbols-outlined text-sm text-neutral-500">memory</span>
          </div>
          <div className="p-2">
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-outline-variant/5">
                {(data?.top_models ?? []).map((model, index) => (
                  <tr key={model.model ?? `unknown-${index}`} className="transition-colors hover:bg-surface-bright">
                    <td className="flex items-center gap-2 px-2 py-3">
                      <span className={`h-1.5 w-1.5 rounded-full ${index === 0 ? 'bg-primary' : index === 1 ? 'bg-blue-400' : index === 2 ? 'bg-amber-400' : 'bg-purple-400'}`}></span>
                      {truncate(model.model, 28)}
                    </td>
                    <td className="px-2 py-3 text-right font-mono">{formatCurrency(model.estimated_cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-outline-variant/10 bg-surface">
          <div className="flex items-center justify-between border-b border-outline-variant/5 bg-surface-container-low p-4">
            <h4 className="text-xs font-label font-bold uppercase tracking-widest">Recent Errors</h4>
            <span className="rounded bg-error/10 px-2 py-0.5 text-[9px] font-label text-error">CRITICAL</span>
          </div>
          <div className="space-y-4 p-4">
            <ErrorRow
              icon="error"
              tone="text-error"
              title={recentRequests.some((item) => (item.status_code ?? 0) >= 500) ? '5xx provider failures observed' : 'No 5xx provider failures in sample'}
              meta={`${recentRequests.filter((item) => (item.status_code ?? 0) >= 500).length} instances in recent request feed`}
            />
            <ErrorRow
              icon="warning"
              tone="text-amber-400"
              title="Running jobs still need attention"
              meta={`${formatNumber(data?.running_jobs)} jobs still in progress`}
            />
            <ErrorRow
              icon="monitoring"
              tone="text-tertiary"
              title={`Estimated cost snapshot (${rangeLabel})`}
              meta={`${formatCurrency(data?.estimated_cost)} in range · ${formatCurrency(data?.estimated_cost_all_time)} all-time`}
            />
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-outline-variant/10 bg-surface">
        <div className="flex items-center justify-between border-b border-outline-variant/5 bg-surface-container p-4">
          <div className="flex items-center gap-4">
            <h4 className="text-xs font-label font-bold uppercase tracking-widest">Recent Active Requests</h4>
            <span className="rounded-full bg-neutral-800 px-2 py-0.5 text-[10px] font-label uppercase tracking-tighter text-neutral-500">Live Stream</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-tertiary"></div>
            <span className="text-[10px] font-label uppercase tracking-widest text-neutral-500">Polling...</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-surface-container-low text-[10px] font-label uppercase tracking-widest text-neutral-500">
              <tr>
                <th className="px-6 py-3 font-medium">Request ID</th>
                <th className="px-6 py-3 font-medium">Application</th>
                <th className="px-6 py-3 font-medium">Model</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium">Latency</th>
                <th className="px-6 py-3 font-medium">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/5">
              {recentRequests.map((item) => (
                <tr key={`${item.id ?? item.created_at}`} className="group cursor-pointer transition-colors hover:bg-surface-bright">
                  <td className="px-6 py-4 font-mono text-xs text-primary">{truncate(item.id, 18)}</td>
                  <td className="px-6 py-4 text-xs font-medium text-on-surface">{item.app_id ?? '--'}</td>
                  <td className="px-6 py-4">
                    <span className="rounded bg-surface-container-highest px-2 py-1 text-[10px] font-label text-on-surface-variant">
                      {truncate(item.model, 18)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <RequestStatusPill item={item} />
                  </td>
                  <td className="px-6 py-4 font-mono text-xs text-neutral-400">{item.latency_ms ? `${Math.round(item.latency_ms)}ms` : '--'}</td>
                  <td className="px-6 py-4 text-[10px] font-label uppercase text-neutral-500">{relativeFromNow(item.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="bg-surface-container-low p-3 text-center">
          <button type="button" onClick={() => (window.location.href = '/requests')} className="text-[10px] font-label uppercase tracking-[0.2em] text-neutral-500 transition-colors hover:text-primary">
            View All Request History
          </button>
        </div>
      </div>
    </div>
  );
}

function projectMonthlySpend(cost: number, sinceHours: number | null): number {
  if (!cost || !sinceHours) {
    return cost;
  }
  const days = sinceHours / 24;
  return days > 0 ? (cost / days) * 30 : cost;
}

function formatRangeLabel(sinceHours: number | null): string {
  if (!sinceHours) {
    return 'All Time';
  }
  if (sinceHours < 24) {
    return `${sinceHours}h`;
  }
  if (sinceHours % (24 * 7) === 0) {
    return `${sinceHours / (24 * 7)}w`;
  }
  if (sinceHours % 24 === 0) {
    return `${sinceHours / 24}d`;
  }
  return `${sinceHours}h`;
}

function relativeFromNow(value: string) {
  const target = new Date(value).getTime();
  const diffSeconds = Math.max(0, Math.floor((Date.now() - target) / 1000));
  if (diffSeconds < 10) return 'Just now';
  if (diffSeconds < 60) return `${diffSeconds}s ago`;
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
  return `${Math.floor(diffSeconds / 3600)}h ago`;
}

function MetricCard({
  label,
  value,
  meta,
  variant,
}: {
  label: string;
  value: string;
  meta: string;
  variant: 'spark' | 'stream' | 'jobs' | 'success' | 'accent';
}) {
  if (variant === 'spark') {
    return (
      <div className="group relative overflow-hidden rounded-xl border border-outline-variant/10 bg-surface p-5 shadow-sm transition-colors hover:border-primary/30">
        <p className="mb-2 text-[10px] font-label uppercase tracking-widest text-neutral-500">{label}</p>
        <div className="flex items-baseline gap-2">
          <h3 className="text-2xl font-mono font-bold">{value}</h3>
        </div>
        <p className="mt-2 text-[10px] font-label uppercase tracking-widest text-neutral-400">{meta}</p>
        <div className="mt-4 flex h-12 items-end gap-0.5">
          {[40, 60, 30, 80, 50, 90, 100].map((height, index) => (
            <div key={index} className={`w-full rounded-t-sm ${index === 6 ? 'bg-primary' : 'bg-primary/20'}`} style={{ height: `${height}%` }}></div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'jobs') {
    return (
      <div className="rounded-xl border border-outline-variant/10 bg-surface p-5 shadow-sm transition-colors hover:border-primary/30">
        <p className="mb-2 text-[10px] font-label uppercase tracking-widest text-neutral-500">{label}</p>
        <h3 className="text-2xl font-mono font-bold">{value}</h3>
        <div className="mt-4 space-y-1">
          <div className="flex justify-between text-[10px] font-label uppercase tracking-tighter">
            <span className="text-neutral-500">Active</span>
            <span className="text-primary">{meta.replace('Running: ', '')}</span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-surface-container-high">
            <div className="h-full w-[12%] bg-primary"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col justify-between rounded-xl border border-outline-variant/10 bg-surface p-5 shadow-sm transition-colors hover:border-primary/30">
      <div>
        <p className="mb-2 text-[10px] font-label uppercase tracking-widest text-neutral-500">{label}</p>
        <h3 className="text-2xl font-mono font-bold text-tertiary">{value}</h3>
      </div>
      <div className="mt-2 text-[10px] font-label uppercase tracking-widest text-error">{meta}</div>
    </div>
  );
}

function CostOverviewCard({
  todayCost,
  totalCost,
  estimatedMonthlyCost,
  dailyCosts,
}: {
  todayCost: number;
  totalCost: number;
  estimatedMonthlyCost: number;
  dailyCosts: Array<{ date: string; estimated_cost: number }>;
}) {
  const chart = buildCostChart(dailyCosts);

  return (
    <div className="col-span-1 rounded-xl border border-primary/20 bg-surface-container-high p-5 shadow-[0_0_20px_rgba(180,197,255,0.05)]">
      <div className="flex items-start justify-between gap-4">
        <p className="text-[10px] font-label uppercase tracking-widest text-primary">Usage & Cost</p>
        <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[9px] font-label text-primary">LIVE</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4">
        <div>
          <p className="text-[10px] font-label uppercase tracking-widest text-neutral-400">Today</p>
          <h3 className="mt-1 text-2xl font-mono font-bold text-on-surface">{formatCurrency(todayCost)}</h3>
        </div>
        <div>
          <p className="text-[10px] font-label uppercase tracking-widest text-neutral-400">All Time</p>
          <h3 className="mt-1 text-2xl font-mono font-bold text-tertiary">{formatCurrency(totalCost)}</h3>
        </div>
      </div>

      <div className="mt-3 text-[10px] font-label uppercase tracking-widest text-neutral-400">
        Est. Monthly: {formatCurrency(estimatedMonthlyCost)}
      </div>

      <div className="mt-4 rounded-lg border border-outline-variant/10 bg-surface/50 p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[10px] font-label uppercase tracking-widest text-neutral-400">Daily Cost Trend</p>
          <p className="text-[10px] font-mono text-neutral-500">Last 14d</p>
        </div>
        <svg viewBox="0 0 260 72" className="h-[72px] w-full overflow-visible">
          <path d={chart.areaPath} fill="url(#cost-area-gradient)" opacity="0.2" />
          <path d={chart.linePath} fill="none" stroke="currentColor" strokeWidth="2" className="text-primary" />
          {chart.points.map((point, index) => (
            <circle key={`${point.x}-${point.y}-${index}`} cx={point.x} cy={point.y} r="2.2" className="fill-primary" />
          ))}
          <defs>
            <linearGradient id="cost-area-gradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.6" className="text-primary" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" className="text-primary" />
            </linearGradient>
          </defs>
        </svg>
        <div className="mt-2 flex items-center justify-between text-[9px] font-label uppercase tracking-widest text-neutral-500">
          <span>{chart.startLabel}</span>
          <span>{chart.endLabel}</span>
        </div>
      </div>
    </div>
  );
}

function buildCostChart(items: Array<{ date: string; estimated_cost: number }>) {
  const points = items.length ? items : [{ date: '', estimated_cost: 0 }];
  const width = 260;
  const height = 72;
  const paddingX = 6;
  const paddingY = 8;
  const max = Math.max(...points.map((item) => item.estimated_cost), 0.0001);
  const stepX = points.length > 1 ? (width - paddingX * 2) / (points.length - 1) : 0;

  const normalizedPoints = points.map((item, index) => {
    const x = paddingX + stepX * index;
    const y = height - paddingY - (item.estimated_cost / max) * (height - paddingY * 2);
    return { x, y, estimated_cost: item.estimated_cost };
  });

  const linePath = normalizedPoints.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  const areaPath = normalizedPoints.length
    ? `${linePath} L ${normalizedPoints[normalizedPoints.length - 1].x} ${height - paddingY} L ${normalizedPoints[0].x} ${height - paddingY} Z`
    : '';

  return {
    points: normalizedPoints,
    linePath,
    areaPath,
    startLabel: shortDayLabel(points[0]?.date),
    endLabel: shortDayLabel(points[points.length - 1]?.date),
  };
}

function shortDayLabel(value: string | undefined) {
  if (!value) {
    return '--';
  }
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function ErrorRow({ icon, tone, title, meta }: { icon: string; tone: string; title: string; meta: string }) {
  return (
    <div className="flex gap-3">
      <div className={`mt-1 ${tone}`}>
        <span className="material-symbols-outlined text-base">{icon}</span>
      </div>
      <div>
        <p className="text-xs font-medium text-neutral-200">{title}</p>
        <p className="text-[10px] font-label uppercase tracking-tighter text-neutral-500">{meta}</p>
      </div>
    </div>
  );
}

function RequestStatusPill({ item }: { item: AdminRequestsResponse['items'][number] }) {
  if ((item.status_code ?? 0) >= 400) {
    return (
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full border border-error bg-error/40"></span>
        <span className="text-[10px] font-label uppercase tracking-widest text-error">Failed</span>
      </div>
    );
  }
  if (item.type === 'proxy_stream_completed') {
    return (
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-primary animate-pulse shadow-[0_0_8px_rgba(180,197,255,0.4)]"></span>
        <span className="text-[10px] font-label uppercase tracking-widest text-primary">Streaming</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <span className="h-2 w-2 rounded-full border border-tertiary bg-tertiary/40"></span>
      <span className="text-[10px] font-label uppercase tracking-widest text-tertiary">Completed</span>
    </div>
  );
}
