'use client';

import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import { usePollingJson } from '@/hooks/use-polling-json';
import { buildApiUrl, downloadText, resolveSinceHours } from '@/lib/console';
import { formatCurrency, formatDateTime, formatNumber, truncate } from '@/lib/format';
import type { AdminAppsResponse, AdminRequestsResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

type StreamItem = AdminRequestsResponse['items'][number];

export default function StreamInspectorPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading stream inspector...</div>}>
      <StreamInspector />
    </Suspense>
  );
}

function StreamInspector() {
  const searchParams = useSearchParams();
  const [appFilter, setAppFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewerTab, setViewerTab] = useState<'request' | 'response'>('response');
  const sinceHours = resolveSinceHours(searchParams.get('range'), searchParams.get('customHours'));
  const query = searchParams.get('q') ?? '';

  const url = useMemo(
    () =>
      buildApiUrl('/api/admin/requests', {
        page: 1,
        page_size: 100,
        since_hours: sinceHours,
        query,
      }),
    [query, sinceHours]
  );
  const { data, error } = usePollingJson<AdminRequestsResponse>(url, 4000);
  const appsUrl = useMemo(() => buildApiUrl('/api/admin/apps', { page: 1, page_size: 200, since_hours: 24 * 365 }), []);
  const { data: appsData } = usePollingJson<AdminAppsResponse>(appsUrl, 60000);

  const items = useMemo(
    () =>
      (data?.items ?? []).filter(
        (item) => item.type === 'proxy_stream_completed' && (appFilter === 'all' || item.app_id === appFilter)
      ),
    [appFilter, data?.items]
  );
  const effectiveSelectedId = selectedId ?? (items[0] ? items[0].id ?? items[0].created_at : null);

  const selectedItem =
    items.find((item) => (item.id ?? item.created_at) === effectiveSelectedId) ??
    items[0] ??
    null;

  const metrics = useMemo(() => {
    const avgLatency = items.length ? items.reduce((sum, item) => sum + (item.latency_ms ?? 0), 0) / items.length : 0;
    const totalTokens = items.reduce((sum, item) => sum + Number((item.usage as { total_tokens?: number } | null)?.total_tokens ?? 0), 0);
    const totalCost = items.reduce((sum, item) => sum + Number((item.usage as { estimated_cost?: number } | null)?.estimated_cost ?? 0), 0);
    const errorRate = items.length ? (items.filter((item) => (item.status_code ?? 0) >= 400).length / items.length) * 100 : 0;
    return { avgLatency, totalTokens, totalCost, errorRate };
  }, [items]);

  const sessionBars = useMemo(() => buildLatencyBars(selectedItem), [selectedItem]);
  const timeline = useMemo(() => buildStreamTimeline(selectedItem), [selectedItem]);

  return (
    <div className="mt-16 flex min-h-[calc(100vh-4rem)] flex-col bg-surface-container-lowest">
      <section className="grid grid-cols-1 gap-px bg-outline-variant/15 p-px md:grid-cols-4">
        <HeaderMetric label="Active Streams" value={formatNumber(items.length)} hint="Captured stream-completed events" accent="text-tertiary" />
        <HeaderMetric label="Avg TTFT" value={`${Math.round(metrics.avgLatency)}ms`} hint="Proxy latency baseline" />
        <HeaderMetric label="Throughput" value={formatNumber(metrics.totalTokens)} hint="Total streamed tokens in range" />
        <HeaderMetric label="Error Rate" value={`${metrics.errorRate.toFixed(2)}%`} hint="Streams with error responses" accent="text-error" />
      </section>

      {error ? <div className="m-8 rounded-xl border border-error/20 bg-error/10 p-5 text-sm text-error">{error}</div> : null}

      <div className="flex flex-1 overflow-hidden">
        <aside className="flex w-80 flex-col border-r border-outline-variant/10 bg-surface">
          <div className="flex items-center justify-between border-b border-outline-variant/10 p-4">
            <span className="font-label text-xs uppercase tracking-tighter text-neutral-400">Live Sessions</span>
            <span className="flex h-2 w-2 rounded-full bg-tertiary animate-pulse"></span>
          </div>
          <div className="border-b border-outline-variant/10 px-4 py-3">
            <select
              value={appFilter}
              onChange={(event) => setAppFilter(event.target.value)}
              className="w-full rounded border border-outline-variant/20 bg-surface-container-low px-3 py-2 text-[10px] font-label uppercase tracking-widest text-neutral-300"
            >
              <option value="all">All Apps</option>
              {(appsData?.items ?? []).map((app) => (
                <option key={app.app_id} value={app.app_id}>
                  {app.app_id}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 overflow-y-auto">
            {items.map((item) => {
              const key = item.id ?? item.created_at;
              const active = key === effectiveSelectedId;
              const usage = item.usage as { total_tokens?: number } | null;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedId(key)}
                  className={`w-full border-l-2 p-4 text-left transition-colors ${active ? 'border-primary bg-surface-bright/20' : 'border-transparent hover:bg-surface-bright/10'}`}
                >
                  <div className="mb-1 flex justify-between">
                    <span className={`font-mono text-xs ${active ? 'text-primary' : 'text-neutral-500'}`}>{truncate(String(key), 18)}</span>
                    <span className="font-label text-[10px] text-neutral-500">{relativeFromNow(item.created_at)}</span>
                  </div>
                  <p className="mb-2 truncate text-sm font-medium">{truncate(item.model, 24)}</p>
                  <div className="flex gap-3">
                    <MiniMeta icon="timer" value={item.latency_ms ? `${Math.round(item.latency_ms)}ms` : '--'} />
                    <MiniMeta icon="database" value={formatNumber(usage?.total_tokens)} />
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        <div className="flex flex-1 flex-col overflow-y-auto p-8">
          {selectedItem ? (
            <>
              <div className="mb-10 flex items-start justify-between">
                <div>
                  <div className="mb-2 flex items-center gap-3">
                    <h2 className="text-2xl font-headline font-semibold">{truncate(String(selectedItem.id ?? selectedItem.created_at), 26)}</h2>
                    <span className="rounded border border-tertiary/20 bg-tertiary/10 px-2 py-0.5 text-[10px] font-label uppercase text-tertiary">
                      Streaming Observed
                    </span>
                  </div>
                  <p className="max-w-xl text-sm text-neutral-500">
                    Stream request generated by <span className="font-mono text-on-surface">{selectedItem.model ?? '--'}</span> for app{' '}
                    <span className="font-mono text-primary">{selectedItem.app_id ?? '--'}</span>.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => downloadText(`stream-${selectedItem.id ?? 'session'}.json`, JSON.stringify(selectedItem, null, 2))}
                    className="flex items-center gap-2 rounded bg-surface-container-high px-4 py-2 text-xs font-medium transition-colors hover:bg-surface-bright"
                  >
                    <span className="material-symbols-outlined text-sm">download</span>
                    Export Logs
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewerTab((current) => (current === 'request' ? 'response' : 'request'))}
                    className="flex items-center gap-2 rounded bg-primary-container px-4 py-2 text-xs font-medium text-on-primary-container transition-colors hover:shadow-[0_0_15px_rgba(180,197,255,0.3)]"
                  >
                    <span className="material-symbols-outlined text-sm">replay</span>
                    Toggle Viewer
                  </button>
                </div>
              </div>

              <div className="mb-8 grid grid-cols-12 gap-6">
                <div className="col-span-12 rounded-lg border border-outline-variant/10 bg-surface-container p-6 lg:col-span-8">
                  <div className="mb-6 flex items-center justify-between">
                    <h3 className="font-label text-xs uppercase tracking-widest text-neutral-400">Latency Spectrum</h3>
                    <div className="flex items-center gap-4">
                      <LegendDot color="bg-primary" label="TTFT" />
                      <LegendDot color="bg-tertiary" label="Chunk Delay Proxy" />
                    </div>
                  </div>
                  <div className="flex h-40 items-end gap-1">
                    {sessionBars.map((bar, index) => (
                      <div
                        key={`${bar}-${index}`}
                        className={`${index === 0 ? 'bg-primary/20' : 'bg-tertiary/20'} flex-1 rounded-t-sm transition-colors hover:${index === 0 ? 'bg-primary/40' : 'bg-tertiary/40'}`}
                        style={{ height: `${bar}%` }}
                      ></div>
                    ))}
                  </div>
                </div>
                <div className="col-span-12 flex flex-col gap-6 lg:col-span-4">
                  <InfoCard title="Total Tokens" value={formatNumber((selectedItem.usage as { total_tokens?: number } | null)?.total_tokens)} subtitle={`Prompt ${formatNumber((selectedItem.usage as { prompt_tokens?: number } | null)?.prompt_tokens)} / Completion ${formatNumber((selectedItem.usage as { completion_tokens?: number } | null)?.completion_tokens)}`} />
                  <InfoCard title="Session Cost" value={formatCurrency(Number((selectedItem.usage as { estimated_cost?: number } | null)?.estimated_cost ?? 0))} subtitle={`Status ${selectedItem.status_code ?? '--'} · ${formatDateTime(selectedItem.created_at)}`} />
                </div>
              </div>

              <div className="grid min-h-[400px] grid-cols-12 gap-6">
                <div className="col-span-12 flex flex-col overflow-hidden rounded-lg border border-outline-variant/10 bg-surface-container lg:col-span-5">
                  <div className="flex items-center justify-between border-b border-outline-variant/10 p-4">
                    <h3 className="font-label text-xs uppercase tracking-widest text-neutral-400">Observed Timeline</h3>
                    <span className="material-symbols-outlined text-sm text-neutral-500">filter_list</span>
                  </div>
                  <div className="flex-1 overflow-y-auto p-2">
                    <div className="space-y-1">
                      {timeline.map((event, index) => (
                        <div key={`${event.title}-${index}`} className="flex items-start gap-3 rounded p-2 hover:bg-surface-bright/20">
                          <div className="mt-1 font-mono text-[10px] text-neutral-600">{event.offset}</div>
                          <div className={`mt-1.5 h-1.5 w-1.5 rounded-full ${event.color}`}></div>
                          <div>
                            <p className={`text-xs font-semibold ${event.textColor}`}>{event.title}</p>
                            <p className="text-[10px] text-neutral-500">{event.detail}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="col-span-12 flex flex-col rounded-lg border border-outline-variant/15 bg-surface-container-lowest lg:col-span-7">
                  <div className="flex items-center justify-between border-b border-outline-variant/10 bg-surface-container-low p-3">
                    <div className="flex gap-2">
                      <div className="h-2.5 w-2.5 rounded-full bg-error/40"></div>
                      <div className="h-2.5 w-2.5 rounded-full bg-warning/40"></div>
                      <div className="h-2.5 w-2.5 rounded-full bg-tertiary/40"></div>
                    </div>
                    <span className="font-label text-[10px] uppercase tracking-widest text-neutral-500">
                      {viewerTab === 'request' ? 'stream_request.json' : 'stream_response.json'}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          navigator.clipboard.writeText(
                            JSON.stringify(viewerTab === 'request' ? selectedItem.request_payload : selectedItem.response_payload, null, 2)
                          )
                        }
                        className="material-symbols-outlined text-[14px] text-neutral-500"
                      >
                        content_copy
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed text-neutral-400">
                    <pre>{JSON.stringify(viewerTab === 'request' ? selectedItem.request_payload : selectedItem.response_payload, null, 2)}</pre>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-sm text-neutral-500">No stream sessions captured yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function buildLatencyBars(item: StreamItem | null): number[] {
  const latency = Math.max(item?.latency_ms ?? 0, 1);
  return [latency, latency * 0.7, latency * 0.55, latency * 0.8, latency * 0.45, latency * 0.9, latency * 0.65, latency * 0.5].map(
    (value) => Math.max(16, Math.min(100, (value / latency) * 100))
  );
}

function buildStreamTimeline(item: StreamItem | null) {
  if (!item) {
    return [];
  }
  const usage = item.usage as { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number } | null;
  return [
    { offset: '0.0s', title: 'stream_completed', detail: `Observed completion at ${formatDateTime(item.created_at)}`, color: 'bg-primary', textColor: 'text-primary' },
    { offset: '0.1s', title: 'request_payload', detail: `Endpoint ${item.endpoint_type ?? '--'} · App ${item.app_id ?? '--'}`, color: 'bg-blue-400', textColor: 'text-blue-300' },
    { offset: '0.2s', title: 'latency_recorded', detail: `Proxy latency ${item.latency_ms ? `${Math.round(item.latency_ms)}ms` : '--'}`, color: 'bg-tertiary', textColor: 'text-tertiary' },
    { offset: '0.3s', title: 'token_usage', detail: `${formatNumber(usage?.prompt_tokens)} in / ${formatNumber(usage?.completion_tokens)} out / ${formatNumber(usage?.total_tokens)} total`, color: 'bg-neutral-500', textColor: 'text-neutral-300' },
    { offset: '0.4s', title: 'response_status', detail: `HTTP ${item.status_code ?? '--'} from upstream route`, color: (item.status_code ?? 0) >= 400 ? 'bg-error' : 'bg-tertiary', textColor: (item.status_code ?? 0) >= 400 ? 'text-error' : 'text-tertiary' },
  ];
}

function relativeFromNow(value: string) {
  const target = new Date(value).getTime();
  const diffSeconds = Math.max(0, Math.floor((Date.now() - target) / 1000));
  if (diffSeconds < 60) {
    return `${diffSeconds}s ago`;
  }
  if (diffSeconds < 3600) {
    return `${Math.floor(diffSeconds / 60)}m ago`;
  }
  return `${Math.floor(diffSeconds / 3600)}h ago`;
}

function HeaderMetric({ label, value, hint, accent }: { label: string; value: string; hint: string; accent?: string }) {
  return (
    <div className="bg-surface p-6">
      <p className="mb-1 font-label text-xs uppercase tracking-widest text-neutral-500">{label}</p>
      <div className="flex items-end gap-2">
        <span className={`text-3xl font-headline font-light tracking-tight text-on-surface ${accent ?? ''}`}>{value}</span>
      </div>
      <p className="mt-2 text-[10px] font-label text-neutral-500">{hint}</p>
    </div>
  );
}

function MiniMeta({ icon, value }: { icon: string; value: string }) {
  return (
    <div className="flex items-center gap-1">
      <span className="material-symbols-outlined text-[14px] text-neutral-500">{icon}</span>
      <span className="font-label text-[10px] text-neutral-400">{value}</span>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={`h-2 w-2 rounded-full ${color}`}></span>
      <span className="font-label text-[10px] text-neutral-500">{label}</span>
    </div>
  );
}

function InfoCard({ title, value, subtitle }: { title: string; value: string; subtitle: string }) {
  return (
    <div className="flex-1 rounded-lg border border-outline-variant/10 bg-surface-container p-6">
      <h3 className="mb-4 font-label text-xs uppercase tracking-widest text-neutral-400">{title}</h3>
      <p className="text-4xl font-headline font-light text-on-surface">{value}</p>
      <p className="mt-3 text-[10px] font-label uppercase text-neutral-500">{subtitle}</p>
    </div>
  );
}
