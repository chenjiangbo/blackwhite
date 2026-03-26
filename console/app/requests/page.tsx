'use client';

import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import PaginationBar from '@/components/PaginationBar';
import { usePollingJson } from '@/hooks/use-polling-json';
import { buildApiUrl, downloadText, resolveSinceHours } from '@/lib/console';
import { formatDateTime, truncate } from '@/lib/format';
import type { AdminAppsResponse, AdminModelsResponse, AdminRequestsResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default function RequestsExplorerPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading requests...</div>}>
      <RequestsExplorer />
    </Suspense>
  );
}

function RequestsExplorer() {
  const searchParams = useSearchParams();
  const [endpointFilter, setEndpointFilter] = useState<'all' | 'chat_completions' | 'responses'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | '2xx' | '4xx' | '5xx'>('all');
  const [appFilter, setAppFilter] = useState('all');
  const [modelFilter, setModelFilter] = useState('all');
  const [page, setPage] = useState(1);
  const sinceHours = resolveSinceHours(searchParams.get('range'), searchParams.get('customHours'));
  const query = searchParams.get('q') ?? '';
  const url = useMemo(
    () =>
      buildApiUrl('/api/admin/requests', {
        page,
        page_size: 20,
        since_hours: sinceHours,
        app_id: appFilter === 'all' ? null : appFilter,
        model: modelFilter === 'all' ? null : modelFilter,
        query,
        endpoint_type: endpointFilter === 'all' ? null : endpointFilter,
        status_family: statusFilter === 'all' ? null : statusFilter,
      }),
    [appFilter, endpointFilter, modelFilter, page, query, sinceHours, statusFilter]
  );
  const { data, error } = usePollingJson<AdminRequestsResponse>(url, 5000);
  const appsUrl = useMemo(
    () => buildApiUrl('/api/admin/apps', { page: 1, page_size: 200, since_hours: 24 * 365 }),
    []
  );
  const { data: appsData } = usePollingJson<AdminAppsResponse>(appsUrl, 60000);
  const modelsUrl = useMemo(
    () => buildApiUrl('/api/admin/models', { page: 1, page_size: 200, enabled: null }),
    []
  );
  const { data: modelsData } = usePollingJson<AdminModelsResponse>(modelsUrl, 60000);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const effectiveSelectedId = selectedId ?? data?.items[0]?.id ?? null;
  const selected = useMemo(
    () => data?.items.find((item) => item.id === effectiveSelectedId) ?? data?.items[0] ?? null,
    [data?.items, effectiveSelectedId]
  );

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-6 flex flex-col h-[calc(100vh-4rem)]">
      <section className="mb-2 flex flex-wrap items-end gap-4 shrink-0">
        <div>
          <span className="font-label text-xs text-primary/70 tracking-[0.2em] uppercase">Historical API Logs</span>
          <h2 className="text-3xl font-headline font-semibold tracking-tight mt-1">Requests Explorer</h2>
        </div>
        <div className="flex-1 min-w-[200px] space-y-2">
          <label className="block font-label text-[10px] text-neutral-500 tracking-widest uppercase">Application</label>
          <div className="relative">
            <select
              value={appFilter}
              onChange={(event) => {
                setAppFilter(event.target.value);
                setPage(1);
              }}
              className="w-full bg-surface-container-high border-none rounded py-2 px-3 text-sm font-medium appearance-none focus:ring-1 focus:ring-primary/20"
            >
              <option value="all">All Applications</option>
              {(appsData?.items ?? []).map((app) => (
                <option key={app.app_id} value={app.app_id}>
                  {app.app_id}
                </option>
              ))}
            </select>
            <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none">expand_more</span>
          </div>
        </div>
        <div className="flex-1 min-w-[200px] space-y-2">
          <label className="block font-label text-[10px] text-neutral-500 tracking-widest uppercase">Provider / Model</label>
          <div className="relative">
            <select
              value={modelFilter}
              onChange={(event) => {
                setModelFilter(event.target.value);
                setPage(1);
              }}
              className="w-full bg-surface-container-high border-none rounded py-2 px-3 text-sm font-medium appearance-none focus:ring-1 focus:ring-primary/20"
            >
              <option value="all">All Models</option>
              {(modelsData?.items ?? []).map((model) => (
                <option key={model.id} value={model.id}>
                  {model.id}
                </option>
              ))}
            </select>
            <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none">expand_more</span>
          </div>
        </div>
        <div className="flex-1 min-w-[240px] space-y-2">
          <label className="block font-label text-[10px] text-neutral-500 tracking-widest uppercase">Endpoint Status</label>
          <div className="flex gap-2">
            <StatusFilterButton label="200 OK" active={statusFilter === '2xx'} onClick={() => { setStatusFilter('2xx'); setPage(1); }} tone="ok" />
            <StatusFilterButton label="4XX ERR" active={statusFilter === '4xx'} onClick={() => { setStatusFilter('4xx'); setPage(1); }} tone="error" />
            <StatusFilterButton label="5XX ERR" active={statusFilter === '5xx'} onClick={() => { setStatusFilter('5xx'); setPage(1); }} tone="error" />
            <StatusFilterButton label="ALL" active={statusFilter === 'all'} onClick={() => { setStatusFilter('all'); setPage(1); }} tone="neutral" />
          </div>
        </div>
        <button
          type="button"
          onClick={() => downloadText(`requests-${sinceHours}h.json`, JSON.stringify(data ?? {}, null, 2))}
          className="bg-primary-container text-on-primary-container px-6 py-2 rounded text-sm font-semibold flex items-center gap-2 hover:shadow-[0_0_15px_rgba(180,197,255,0.3)] transition-all"
        >
          <span className="material-symbols-outlined text-sm">filter_list</span>
          Apply Filters
        </button>
      </section>

      {error ? <div className="rounded-xl border border-error/20 bg-error/10 p-5 text-sm text-error">{error}</div> : null}

      <section className="flex-1 flex gap-6 min-h-0">
        <div className="flex-1 bg-surface-container-low rounded-xl overflow-hidden shadow-2xl flex flex-col">
          <div className="overflow-y-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-high/50 font-label text-[10px] tracking-widest text-neutral-500 uppercase">
                  <th className="px-6 py-4">Request ID</th>
                  <th className="px-6 py-4">Application</th>
                  <th className="px-6 py-4">Model &amp; Path</th>
                  <th className="px-6 py-4">Latency</th>
                  <th className="px-6 py-4 text-center">Status</th>
                  <th className="px-6 py-4 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="font-mono text-[11px] divide-y divide-outline-variant/5">
                {(data?.items ?? []).map((item) => (
                  <tr
                    key={item.id ?? `${item.created_at}-${item.type}`}
                    className={`group hover:bg-surface-bright cursor-pointer transition-colors ${effectiveSelectedId === item.id ? 'bg-surface' : ''}`}
                    onClick={() => setSelectedId(item.id)}
                  >
                    <td className="px-6 py-4 text-primary font-medium">{truncate(item.id, 20)}</td>
                    <td className="px-6 py-4 text-neutral-300">{truncate(item.app_id, 22)}</td>
                    <td className="px-6 py-4">
                      <span className="block text-on-surface">{truncate(item.model, 30)}</span>
                      <span className="text-[9px] text-neutral-500">{endpointLabel(item.endpoint_type)}</span>
                    </td>
                    <td className="px-6 py-4 text-neutral-400">{formatLatency(item.latency_ms)}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold border ${statusPillClass(item.status_code)}`}>
                        {formatStatusLabel(item.status_code)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right text-neutral-500">{formatDateTime(item.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar pagination={data?.pagination} onPageChange={setPage} />
        </div>

        <div className="w-[400px] bg-surface-container border border-outline-variant/10 rounded-xl flex flex-col overflow-hidden shrink-0">
          <div className="p-4 border-b border-outline-variant/10 flex justify-between items-center bg-surface-container-low">
            <h3 className="text-xs font-label uppercase tracking-widest font-bold">Payload Inspector</h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  selected
                    ? navigator.clipboard.writeText(
                        JSON.stringify(
                          {
                            request_payload: selected.request_payload,
                            response_payload: selected.response_payload ?? selected.usage,
                          },
                          null,
                          2
                        )
                      )
                    : undefined
                }
                className="material-symbols-outlined text-sm text-neutral-500 hover:text-primary transition-colors"
              >
                content_copy
              </button>
              <button type="button" className="material-symbols-outlined text-sm text-neutral-500 hover:text-primary transition-colors">open_in_full</button>
            </div>
          </div>
          {selected ? (
            <>
              <div className="p-4 border-b border-outline-variant/10 space-y-3 bg-surface">
                <div className="flex justify-between text-xs">
                  <span className="text-neutral-500 font-label uppercase tracking-widest text-[10px]">Request ID</span>
                  <span className="font-mono text-primary">{truncate(selected.id, 18)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-neutral-500 font-label uppercase tracking-widest text-[10px]">Model</span>
                  <span className="font-mono">{truncate(selected.model, 24)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-neutral-500 font-label uppercase tracking-widest text-[10px]">Cost</span>
                  <span className="font-mono text-tertiary">
                    {String(((selected.response_payload as { usage?: { cost?: number } } | null)?.usage?.cost) ?? ((selected.usage as { estimated_cost?: number } | null)?.estimated_cost ?? '--'))}
                  </span>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 bg-[#0d0d0d] font-mono text-[11px] leading-relaxed text-neutral-300">
                <div className="mb-4">
                  <span className="text-neutral-500">{'// Request Payload'}</span>
                  <pre className="mt-2 text-blue-300 whitespace-pre-wrap">{JSON.stringify(selected.request_payload, null, 2)}</pre>
                </div>
                <div>
                  <span className="text-neutral-500">{'// Response Payload'}</span>
                  <pre className="mt-2 text-tertiary whitespace-pre-wrap">{JSON.stringify(selected.response_payload ?? selected.usage, null, 2)}</pre>
                </div>
              </div>
            </>
          ) : (
            <div className="p-6 text-sm text-neutral-500">No request selected.</div>
          )}
        </div>
      </section>
    </div>
  );
}

function endpointLabel(endpointType: string | null): string {
  if (endpointType === 'chat_completions') {
    return 'v1/chat/completions';
  }
  if (endpointType === 'responses') {
    return 'v1/responses';
  }
  return endpointType ?? '--';
}

function formatLatency(latencyMs: number | null): string {
  if (latencyMs === null || latencyMs === undefined) {
    return '--';
  }
  if (latencyMs >= 1000) {
    return `${(latencyMs / 1000).toFixed(1)}s`;
  }
  return `${latencyMs}ms`;
}

function formatStatusLabel(statusCode: number | null): string {
  if (statusCode === null || statusCode === undefined) {
    return '--';
  }
  if (statusCode >= 200 && statusCode < 300) {
    return `${statusCode} OK`;
  }
  return `${statusCode} ERR`;
}

function statusPillClass(statusCode: number | null): string {
  if (statusCode !== null && statusCode >= 200 && statusCode < 300) {
    return 'bg-tertiary/10 text-tertiary border-tertiary/20';
  }
  return 'bg-error/10 text-error border-error/20';
}

function StatusFilterButton({
  label,
  active,
  onClick,
  tone,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  tone: 'ok' | 'error' | 'neutral';
}) {
  const toneClass =
    tone === 'ok'
      ? active ? 'text-tertiary bg-tertiary/10' : 'text-tertiary/60'
      : tone === 'error'
        ? active ? 'text-error bg-error/10' : 'text-error/60'
        : active ? 'text-on-surface bg-surface-bright' : 'text-neutral-400';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`bg-surface-container-high px-4 py-2 rounded text-xs font-semibold transition-colors ${toneClass}`}
    >
      {label}
    </button>
  );
}
