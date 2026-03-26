'use client';

import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import PaginationBar from '@/components/PaginationBar';
import { usePollingJson } from '@/hooks/use-polling-json';
import { buildApiUrl, downloadText, resolveSinceHours } from '@/lib/console';
import { formatCurrency, formatDateTime, formatNumber, truncate } from '@/lib/format';
import type { AdminLogsResponse, AdminRequestsResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

type LogItem = AdminLogsResponse['items'][number];

export default function LogsAndAuditPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading logs...</div>}>
      <LogsAndAudit />
    </Suspense>
  );
}

function LogsAndAudit() {
  const searchParams = useSearchParams();
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<'runtime' | 'audit'>('runtime');
  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);
  const sinceHours = resolveSinceHours(searchParams.get('range'), searchParams.get('customHours'));
  const query = searchParams.get('q') ?? '';

  const logsUrl = useMemo(
    () =>
      buildApiUrl('/api/admin/logs', {
        page,
        page_size: 20,
        since_hours: sinceHours,
        query,
      }),
    [page, query, sinceHours]
  );
  const requestsUrl = useMemo(
    () =>
      buildApiUrl('/api/admin/requests', {
        page: 1,
        page_size: 100,
        since_hours: sinceHours,
        query,
      }),
    [query, sinceHours]
  );

  const { data, error } = usePollingJson<AdminLogsResponse>(logsUrl, 5000);
  const { data: requestsData } = usePollingJson<AdminRequestsResponse>(requestsUrl, 8000);

  const filteredItems = useMemo(() => {
    const items = data?.items ?? [];
    return items.filter((item) => (tab === 'runtime' ? isRuntimeLog(item) : !isRuntimeLog(item)));
  }, [data?.items, tab]);

  const selectedLog =
    filteredItems.find((item) => item.id === selectedLogId) ??
    filteredItems[0] ??
    null;

  const metrics = useMemo(() => {
    const requestItems = requestsData?.items ?? [];
    const totalRequests = requestItems.length;
    const avgLatency =
      requestItems.length > 0
        ? requestItems.reduce((sum, item) => sum + (item.latency_ms ?? 0), 0) / requestItems.length
        : 0;
    const errorCount = requestItems.filter((item) => (item.status_code ?? 0) >= 400).length;
    const estimatedCost = requestItems.reduce((sum, item) => {
      const usage = item.usage as { estimated_cost?: number } | null;
      return sum + Number(usage?.estimated_cost ?? 0);
    }, 0);
    return {
      totalRequests,
      avgLatency,
      errorRate: totalRequests ? (errorCount / totalRequests) * 100 : 0,
      estimatedCost,
    };
  }, [requestsData?.items]);

  return (
    <div className="mt-16 flex min-h-[calc(100vh-4rem)] flex-col gap-6 p-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-headline font-bold tracking-tight text-on-background">Activity Stream</h2>
          <p className="mt-1 text-sm font-label text-on-surface-variant">
            Real-time observability and audit trail for gateway traffic and admin actions.
          </p>
        </div>
        <div className="flex rounded-lg bg-surface-container-low p-1">
          <button
            type="button"
            onClick={() => {
              setTab('runtime');
              setSelectedLogId(null);
            }}
            className={`rounded px-6 py-2 text-xs font-label uppercase tracking-widest ${
              tab === 'runtime' ? 'bg-surface-bright text-on-surface shadow-sm' : 'text-neutral-500 hover:text-on-surface'
            }`}
          >
            Runtime Logs
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('audit');
              setSelectedLogId(null);
            }}
            className={`rounded px-6 py-2 text-xs font-label uppercase tracking-widest ${
              tab === 'audit' ? 'bg-surface-bright text-on-surface shadow-sm' : 'text-neutral-500 hover:text-on-surface'
            }`}
          >
            Audit Logs
          </button>
        </div>
      </div>

      {error ? <div className="rounded-xl border border-error/20 bg-error/10 p-5 text-sm text-error">{error}</div> : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <MetricCard label="Total Requests" value={formatNumber(metrics.totalRequests)} hint={`${formatRangeLabel(sinceHours)} traffic`} accent="text-primary" />
        <MetricCard label="Avg Latency" value={`${Math.round(metrics.avgLatency)}ms`} hint="Derived from recorded request latency" />
        <MetricCard label="Error Rate" value={`${metrics.errorRate.toFixed(2)}%`} hint="4xx + 5xx share of captured requests" accent="text-error" />
        <MetricCard label="Estimated Cost" value={formatCurrency(metrics.estimatedCost)} hint="Summed from captured request usage" accent="text-primary-fixed" />
      </div>

      <div className="flex flex-1 gap-6 overflow-hidden">
        <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-outline-variant/10 bg-surface shadow-2xl">
          <div className="grid grid-cols-[180px_100px_1fr_120px_100px] gap-4 border-b border-outline-variant/10 bg-surface-container-low px-6 py-3 text-[10px] font-label uppercase tracking-widest text-neutral-500">
            <div>Timestamp</div>
            <div>Severity</div>
            <div>Event / Message</div>
            <div>Service</div>
            <div className="text-right">Action</div>
          </div>
          <div className="flex-1 divide-y divide-outline-variant/5 overflow-y-auto">
            {filteredItems.map((item, index) => {
              const severity = getLogSeverity(item);
              const active = selectedLog?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedLogId(item.id)}
                  className={`grid w-full grid-cols-[180px_100px_1fr_120px_100px] gap-4 px-6 py-3 text-left transition-colors ${index % 2 === 1 ? 'bg-surface-container-low/30' : ''} ${active ? 'bg-surface-bright/60' : 'hover:bg-surface-bright/50'}`}
                >
                  <div className="font-mono text-[11px] text-neutral-400">{formatDateTime(item.created_at)}</div>
                  <div>
                    <SeverityPill severity={severity} />
                  </div>
                  <div className="truncate font-mono text-[12px] text-on-surface">{buildLogMessage(item)}</div>
                  <div className="text-[10px] font-label text-neutral-500">{deriveLogService(item)}</div>
                  <div className="text-right">
                    <span className={`material-symbols-outlined text-sm text-primary transition-opacity ${active ? 'opacity-100' : 'opacity-0'}`}>unfold_more</span>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="border-t border-outline-variant/10 bg-surface-container-lowest">
            <PaginationBar
              pagination={{
                page: data?.pagination.page ?? 1,
                page_size: data?.pagination.page_size ?? 20,
                total: filteredItems.length < (data?.items?.length ?? 0) ? filteredItems.length : data?.pagination.total ?? 0,
                total_pages:
                  filteredItems.length < (data?.items?.length ?? 0)
                    ? Math.max(1, Math.ceil(filteredItems.length / (data?.pagination.page_size ?? 20)))
                    : data?.pagination.total_pages ?? 0,
              }}
              onPageChange={setPage}
            />
          </div>
        </div>

        <aside className="hidden w-[460px] flex-col rounded-xl border-l border-primary/10 bg-surface-container-highest/40 shadow-2xl lg:flex">
          <div className="h-1 w-full bg-primary"></div>
          <div className="flex h-full flex-col p-6">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-headline font-semibold text-on-surface">Log Inspection</h3>
                <p className="mt-1 text-[10px] font-label uppercase tracking-[0.2em] text-primary">
                  Active Inspection: {selectedLog ? `ID_${selectedLog.id}` : '--'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLogId(null)}
                className="rounded-lg p-2 text-neutral-500 transition-colors hover:bg-surface-bright hover:text-on-surface"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {selectedLog ? (
              <>
                <div className="flex-1 space-y-6 overflow-y-auto">
                  <section>
                    <h4 className="mb-3 border-b border-outline-variant/10 pb-1 text-[11px] font-label uppercase tracking-widest text-neutral-500">
                      Primary Metadata
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                      <MetaBlock label="Request ID" value={String(selectedLog.payload?.request_id ?? selectedLog.payload?.trace_id ?? '--')} />
                      <MetaBlock label="Status Code" value={String(selectedLog.payload?.status_code ?? '--')} tone={getLogSeverity(selectedLog) === 'ERROR' ? 'text-error' : undefined} />
                      <MetaBlock label="App ID" value={String(selectedLog.payload?.app_id ?? '--')} tone="text-primary" />
                      <MetaBlock label="Total Cost" value={formatCurrency(Number((selectedLog.payload?.usage as { estimated_cost?: number } | undefined)?.estimated_cost ?? 0))} tone="text-tertiary" />
                    </div>
                  </section>

                  <section className="flex min-h-0 flex-1 flex-col">
                    <h4 className="mb-3 border-b border-outline-variant/10 pb-1 text-[11px] font-label uppercase tracking-widest text-neutral-500">
                      Raw JSON Payload
                    </h4>
                    <div className="flex-1 overflow-auto rounded-lg border border-outline-variant/10 bg-black/40 p-4 font-mono text-[12px] leading-relaxed text-blue-200">
                      <pre>{JSON.stringify(selectedLog.payload, null, 2)}</pre>
                    </div>
                  </section>
                </div>

                <div className="mt-6 flex gap-3 border-t border-outline-variant/10 pt-6">
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(String(selectedLog.payload?.trace_id ?? selectedLog.payload?.request_id ?? selectedLog.id))}
                    className="flex-1 rounded bg-primary-container py-2.5 text-xs font-label uppercase tracking-widest text-on-primary-container transition-all hover:shadow-[0px_0px_15px_rgba(180,197,255,0.3)]"
                  >
                    Copy Trace ID
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadText(`log-${selectedLog.id}.json`, JSON.stringify(selectedLog, null, 2))}
                    className="flex-1 rounded border border-outline-variant/30 py-2.5 text-xs font-label uppercase tracking-widest text-on-surface transition-all hover:bg-surface-bright"
                  >
                    Download Log
                  </button>
                </div>
              </>
            ) : (
              <div className="text-sm text-neutral-500">No log selected.</div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function isRuntimeLog(item: LogItem): boolean {
  return item.event_type.startsWith('proxy_') || item.event_type.startsWith('job_');
}

function getLogSeverity(item: LogItem): 'INFO' | 'WARN' | 'ERROR' {
  if (item.event_type.includes('failed') || Number(item.payload?.status_code ?? 0) >= 500) {
    return 'ERROR';
  }
  if (item.event_type.includes('canceled') || Number(item.payload?.status_code ?? 0) >= 400) {
    return 'WARN';
  }
  return 'INFO';
}

function buildLogMessage(item: LogItem): string {
  const payload = item.payload ?? {};
  const explicit = payload.message;
  if (typeof explicit === 'string' && explicit.trim()) {
    return explicit;
  }
  if (item.event_type.startsWith('proxy_')) {
    return `${item.event_type}: ${payload.model ?? 'unknown model'} status=${payload.status_code ?? '--'} app=${payload.app_id ?? '--'}`;
  }
  if (item.event_type.startsWith('job_')) {
    return `${item.event_type}: ${payload.job_id ?? item.job_id ?? '--'} status=${payload.status ?? '--'}`;
  }
  return `${item.event_type}: ${truncate(JSON.stringify(payload), 90)}`;
}

function deriveLogService(item: LogItem): string {
  if (item.event_type.startsWith('proxy_')) {
    return 'gateway-core';
  }
  if (item.event_type.startsWith('job_')) {
    return 'job-worker';
  }
  if (item.event_type.startsWith('admin_')) {
    return 'admin-console';
  }
  return 'system';
}

function formatRangeLabel(sinceHours: number | null): string {
  if (sinceHours === null) {
    return 'selected range';
  }
  if (sinceHours === 1) {
    return 'last 1h';
  }
  if (sinceHours === 24) {
    return 'last 24h';
  }
  if (sinceHours % 24 === 0) {
    return `last ${sinceHours / 24}d`;
  }
  return `last ${sinceHours}h`;
}

function MetricCard({ label, value, hint, accent }: { label: string; value: string; hint: string; accent?: string }) {
  return (
    <div className="rounded-xl border border-outline-variant/10 bg-surface p-4">
      <p className="mb-1 text-[10px] font-label uppercase tracking-widest text-neutral-500">{label}</p>
      <div className="flex items-baseline gap-2">
        <span className={`text-2xl font-mono font-bold ${accent ?? 'text-on-surface'}`}>{value}</span>
      </div>
      <p className="mt-2 text-[10px] font-mono text-neutral-500">{hint}</p>
    </div>
  );
}

function SeverityPill({ severity }: { severity: 'INFO' | 'WARN' | 'ERROR' }) {
  const className =
    severity === 'ERROR'
      ? 'bg-error-container/20 text-error ring-error/20'
      : severity === 'WARN'
        ? 'bg-secondary-container/30 text-secondary-fixed-dim ring-secondary/20'
        : 'bg-tertiary-container/20 text-tertiary ring-tertiary/20';
  return <span className={`inline-flex items-center rounded px-2 py-0.5 text-[9px] font-bold ring-1 ring-inset ${className}`}>{severity}</span>;
}

function MetaBlock({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <p className="mb-1 text-[10px] font-label uppercase text-neutral-500">{label}</p>
      <p className={`break-all text-xs font-mono text-on-surface ${tone ?? ''}`}>{value}</p>
    </div>
  );
}
