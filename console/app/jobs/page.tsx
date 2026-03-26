'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import PaginationBar from '@/components/PaginationBar';
import { usePollingJson } from '@/hooks/use-polling-json';
import { buildApiUrl, downloadText, resolveSinceHours } from '@/lib/console';
import { formatCurrency, formatDateTime, formatNumber, truncate } from '@/lib/format';
import type { AdminAppsResponse, AdminJobsResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

type JobItem = AdminJobsResponse['items'][number];

export default function JobsCenterPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading jobs...</div>}>
      <JobsCenter />
    </Suspense>
  );
}

function JobsCenter() {
  const searchParams = useSearchParams();
  const [statusFilter, setStatusFilter] = useState<'all' | 'queued' | 'running' | 'succeeded' | 'failed' | 'canceled'>('all');
  const [appFilter, setAppFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [payloadTab, setPayloadTab] = useState<'request' | 'response'>('request');
  const [jobResultState, setJobResultState] = useState<{ jobId: string; payload: Record<string, unknown> | null } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const sinceHours = resolveSinceHours(searchParams.get('range'), searchParams.get('customHours'));
  const query = searchParams.get('q') ?? '';

  const url = useMemo(
    () =>
      buildApiUrl('/api/admin/jobs', {
        page,
        page_size: 20,
        since_hours: sinceHours,
        query,
        app_id: appFilter === 'all' ? null : appFilter,
        status: statusFilter === 'all' ? null : statusFilter,
      }),
    [appFilter, page, query, sinceHours, statusFilter]
  );
  const { data, error, loading } = usePollingJson<AdminJobsResponse>(url, 5000);
  const appsUrl = useMemo(() => buildApiUrl('/api/admin/apps', { page: 1, page_size: 200, since_hours: 24 * 365 }), []);
  const { data: appsData } = usePollingJson<AdminAppsResponse>(appsUrl, 60000);
  const effectiveSelectedJobId = selectedJobId ?? data?.items[0]?.job_id ?? null;

  const selectedJob =
    data?.items.find((job) => job.job_id === effectiveSelectedJobId) ??
    data?.items[0] ??
    null;

  useEffect(() => {
    if (!selectedJob || selectedJob.status !== 'succeeded') {
      return;
    }
    fetch(`/api/gateway/jobs/${selectedJob.job_id}/result`, { cache: 'no-store' })
      .then((response) => response.json())
      .then((payload) => setJobResultState({ jobId: selectedJob.job_id, payload }))
      .catch(() => setJobResultState({ jobId: selectedJob.job_id, payload: null }));
  }, [selectedJob]);
  const jobResult =
    jobResultState && selectedJob && jobResultState.jobId === selectedJob.job_id
      ? jobResultState.payload
      : null;

  const stats = useMemo(() => {
    const items = data?.items ?? [];
    return {
      active: items.filter((job) => job.status === 'running').length,
      completed: items.filter((job) => job.status === 'succeeded').length,
      failed: items.filter((job) => job.status === 'failed').length,
    };
  }, [data?.items]);

  async function cancelJob(jobId: string) {
    setActionError(null);
    const response = await fetch(`/api/gateway/jobs/${jobId}/cancel`, { method: 'POST' });
    const payload = await response.json();
    if (!response.ok) {
      setActionError(payload?.error?.message ?? 'Failed to cancel job');
      return;
    }
    setJobResultState({ jobId, payload });
  }

  return (
    <div className="p-8">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-on-surface">Jobs Center</h2>
          <p className="text-sm font-medium text-on-surface-variant">
            Monitoring <span className="text-primary">{formatNumber(data?.pagination.total)}</span> asynchronous processing tasks
          </p>
        </div>
        <div className="flex gap-3">
          <div className="flex items-center gap-3 rounded bg-surface-container-low px-3 py-1.5">
            <span className="text-[10px] font-label uppercase text-neutral-500">Filter:</span>
            <select
              value={appFilter}
              onChange={(event) => {
                setAppFilter(event.target.value);
                setPage(1);
              }}
              className="cursor-pointer border-none bg-transparent p-0 text-[10px] font-label uppercase tracking-widest text-neutral-300 focus:ring-0"
            >
              <option value="all">All Apps</option>
              {(appsData?.items ?? []).map((app) => (
                <option key={app.app_id} value={app.app_id}>
                  {app.app_id}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3 rounded bg-surface-container-low px-3 py-1.5">
            <span className="text-[10px] font-label uppercase text-neutral-500">Status:</span>
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as typeof statusFilter);
                setPage(1);
              }}
              className="cursor-pointer border-none bg-transparent p-0 text-[10px] font-label uppercase tracking-widest text-neutral-300 focus:ring-0"
            >
              <option value="all">Any Status</option>
              <option value="running">Running</option>
              <option value="failed">Failed</option>
              <option value="queued">Queued</option>
              <option value="succeeded">Succeeded</option>
              <option value="canceled">Canceled</option>
            </select>
          </div>
        </div>
      </div>

      {error ? <div className="mb-6 rounded-xl border border-error/20 bg-error/10 p-5 text-sm text-error">{error}</div> : null}
      {actionError ? <div className="mb-6 rounded-xl border border-error/20 bg-error/10 p-5 text-sm text-error">{actionError}</div> : null}

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard label="Active Jobs" value={String(stats.active)} tone="tertiary" />
        <StatCard label="Completed (Visible)" value={String(stats.completed)} />
        <StatCard label="Failed (Visible)" value={String(stats.failed)} tone="error" />
      </div>

      <div className="flex gap-6 overflow-hidden">
        <div className="flex flex-1 flex-col overflow-hidden rounded-xl bg-surface-container">
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 text-left">
              <thead className="sticky top-0 z-10 bg-surface-container-high/50">
                <tr>
                  <th className="px-6 py-4 text-[10px] font-label uppercase tracking-[0.2em] text-neutral-500">Job ID</th>
                  <th className="px-6 py-4 text-[10px] font-label uppercase tracking-[0.2em] text-neutral-500">App / Model</th>
                  <th className="px-6 py-4 text-[10px] font-label uppercase tracking-[0.2em] text-neutral-500">Endpoint</th>
                  <th className="px-6 py-4 text-[10px] font-label uppercase tracking-[0.2em] text-neutral-500">Status</th>
                  <th className="px-6 py-4 text-right text-[10px] font-label uppercase tracking-[0.2em] text-neutral-500">Created</th>
                  <th className="px-6 py-4 text-right text-[10px] font-label uppercase tracking-[0.2em] text-neutral-500">Elapsed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                {(data?.items ?? []).map((job, index) => {
                  const active = selectedJob?.job_id === job.job_id;
                  return (
                    <tr
                      key={job.job_id}
                      onClick={() => setSelectedJobId(job.job_id)}
                      className={`cursor-pointer transition-colors ${active ? 'border-l-2 border-primary bg-surface-bright/20' : index % 2 === 1 ? 'bg-surface-container-low/30 hover:bg-surface-bright' : 'hover:bg-surface-bright'}`}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className={`font-mono text-xs ${active ? 'text-primary' : 'text-neutral-400'}`}>#{truncate(job.job_id, 24)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold">{job.app_id}</span>
                          <span className="text-[10px] font-mono uppercase text-neutral-500">{truncate(extractJobModel(job), 28)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="rounded bg-surface-container-highest px-2 py-0.5 text-[10px] font-mono text-secondary">
                          {job.endpoint_type}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <StatusPill status={job.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-[10px] font-mono text-neutral-400">{formatDateTime(job.created_at)}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className={`text-[10px] font-mono ${job.status === 'running' ? 'text-primary' : 'text-neutral-500'}`}>{formatElapsed(job)}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-auto border-t border-outline-variant/10 bg-surface-container-high/20">
            <PaginationBar pagination={data?.pagination} onPageChange={setPage} />
          </div>
        </div>

        <aside className="hidden w-[440px] overflow-hidden rounded-xl border-l border-primary/10 bg-surface-container-highest/40 shadow-2xl lg:flex lg:flex-col">
          <div className="h-1 w-full bg-primary shadow-[0_-4px_10px_rgba(180,197,255,0.5)]"></div>
          {selectedJob ? (
            <>
              <div className="border-b border-outline-variant/10 px-6 py-6">
                <div className="mb-4 flex items-start justify-between">
                  <div>
                    <span className="mb-1 block text-[10px] font-label uppercase tracking-widest text-primary">Active Inspection</span>
                    <h3 className="headline-sm font-semibold tracking-tight">{selectedJob.job_id}</h3>
                  </div>
                  <button type="button" onClick={() => setSelectedJobId(null)} className="material-symbols-outlined text-neutral-500 hover:text-on-surface">
                    close
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <SummaryBox label="Duration" value={formatElapsed(selectedJob)} />
                  <SummaryBox label="Cost" value={formatCurrency(selectedJob.cost_estimate ?? 0)} />
                </div>
              </div>

              <div className="flex-1 space-y-8 overflow-y-auto px-6 py-4">
                <section>
                  <h4 className="mb-6 text-[10px] font-label uppercase tracking-[0.2em] text-neutral-500">Job Timeline</h4>
                  <div className="relative space-y-6 before:absolute before:bottom-2 before:left-[11px] before:top-2 before:w-[1px] before:bg-outline-variant/20">
                    {buildJobTimeline(selectedJob).map((event, index) => (
                      <div key={`${event.title}-${index}`} className="relative pl-8">
                        <div className={`absolute left-0 top-1.5 h-[22px] w-[22px] rounded-full border-4 border-surface ring-1 ${event.nodeClass}`}></div>
                        <div className="mb-1 flex justify-between items-baseline">
                          <span className={`text-xs ${event.titleClass}`}>{event.title}</span>
                          <span className="text-[10px] font-mono text-neutral-500">{event.time}</span>
                        </div>
                        <p className="text-[11px] text-on-surface-variant">{event.detail}</p>
                        {event.progress !== null ? (
                          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface-container-highest">
                            <div className="h-full bg-tertiary" style={{ width: `${event.progress}%` }}></div>
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-[10px] font-label uppercase tracking-[0.2em] text-neutral-500">Raw Payload</h4>
                    <div className="flex rounded bg-surface-container-highest p-0.5">
                      <button
                        type="button"
                        onClick={() => setPayloadTab('request')}
                        className={`px-2 py-1 text-[9px] font-label uppercase tracking-widest ${payloadTab === 'request' ? 'rounded bg-surface-bright shadow-sm' : 'text-neutral-500'}`}
                      >
                        Request
                      </button>
                      <button
                        type="button"
                        onClick={() => setPayloadTab('response')}
                        className={`px-2 py-1 text-[9px] font-label uppercase tracking-widest ${payloadTab === 'response' ? 'rounded bg-surface-bright shadow-sm' : 'text-neutral-500'}`}
                      >
                        Response
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto rounded-lg border border-outline-variant/10 bg-surface-container-lowest p-4 font-mono text-[11px] leading-relaxed text-on-surface-variant">
                    <pre>{JSON.stringify(payloadTab === 'request' ? selectedJob.request_payload : jobResult ?? selectedJob.response_payload ?? selectedJob.error_payload, null, 2)}</pre>
                  </div>
                </section>
              </div>

              <div className="border-t border-outline-variant/10 bg-surface-container-high/30 p-6">
                {selectedJob.status === 'queued' || selectedJob.status === 'running' ? (
                  <button
                    type="button"
                    onClick={() => cancelJob(selectedJob.job_id)}
                    className="w-full rounded border border-error/20 bg-error/10 py-2.5 text-[10px] font-label uppercase tracking-widest text-error transition-all active:scale-[0.98] hover:bg-error/20"
                  >
                    Terminate Process
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => downloadText(`job-${selectedJob.job_id}.json`, JSON.stringify(selectedJob, null, 2))}
                    className="w-full rounded border border-outline-variant/20 bg-surface-container-low py-2.5 text-[10px] font-label uppercase tracking-widest text-on-surface"
                  >
                    Export Detail
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="p-6 text-sm text-neutral-500">{loading ? 'Loading jobs...' : 'No jobs yet.'}</div>
          )}
        </aside>
      </div>
    </div>
  );
}

function extractJobModel(job: JobItem): string {
  const payload = job.request_payload as { model?: string; input?: { model?: string } } | null;
  return payload?.model ?? payload?.input?.model ?? 'unknown';
}

function formatElapsed(job: JobItem): string {
  const createdAt = job.created_at ? new Date(job.created_at).getTime() : null;
  const startedAt = job.started_at ? new Date(job.started_at).getTime() : createdAt;
  const finishedAt = job.finished_at ? new Date(job.finished_at).getTime() : job.status === 'running' && startedAt ? Date.now() : null;
  if (!startedAt || !finishedAt) {
    return '--';
  }
  const diff = Math.max(0, Math.floor((finishedAt - startedAt) / 1000));
  const minutes = Math.floor(diff / 60);
  const seconds = diff % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

function buildJobTimeline(job: JobItem) {
  return [
    {
      title: job.status === 'running' ? 'Processing Active' : job.status === 'succeeded' ? 'Processing Complete' : job.status === 'failed' ? 'Processing Failed' : 'Processing Pending',
      detail: `Status is currently ${job.status}. Estimated cost ${formatCurrency(job.cost_estimate ?? 0)}.`,
      time: formatDateTime(job.finished_at ?? job.started_at ?? job.created_at),
      nodeClass: job.status === 'failed' ? 'bg-error ring-error/30' : 'bg-tertiary ring-tertiary/30',
      titleClass: 'font-semibold',
      progress: job.status === 'running' ? 33 : job.status === 'succeeded' ? 100 : job.status === 'queued' ? 10 : null,
    },
    {
      title: 'Handshake Complete',
      detail: `Endpoint ${job.endpoint_type} accepted for app ${job.app_id}.`,
      time: formatDateTime(job.started_at ?? job.created_at),
      nodeClass: 'left-[5px] top-[10px] h-3 w-3 bg-surface-container-highest border border-outline-variant/20',
      titleClass: 'font-medium text-neutral-300',
      progress: null,
    },
    {
      title: 'Request Queued',
      detail: `Job ${truncate(job.job_id, 24)} received by the gateway queue.`,
      time: formatDateTime(job.created_at),
      nodeClass: 'left-[5px] top-[10px] h-3 w-3 bg-surface-container-highest border border-outline-variant/20',
      titleClass: 'font-medium text-neutral-300',
      progress: null,
    },
  ];
}

function StatusPill({ status }: { status: string }) {
  const className =
    status === 'running'
      ? 'bg-tertiary/10 border-tertiary/20 text-tertiary'
      : status === 'failed'
        ? 'bg-error/10 border-error/20 text-error'
        : status === 'queued'
          ? 'bg-secondary-container/50 border-outline-variant/20 text-secondary-fixed-dim'
          : 'bg-neutral-800 border-neutral-700 text-neutral-300';
  return (
    <div className={`inline-flex items-center gap-2 rounded border px-2 py-1 ${className}`}>
      <div className={`h-1.5 w-1.5 rounded-full ${status === 'running' ? 'bg-tertiary animate-pulse' : status === 'failed' ? 'bg-error' : status === 'queued' ? 'bg-secondary-fixed-dim' : 'bg-neutral-400'}`}></div>
      <span className="text-[10px] font-label uppercase tracking-widest">{status}</span>
    </div>
  );
}

function StatCard({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'tertiary' | 'error' }) {
  const toneClass = tone === 'tertiary' ? 'text-tertiary' : tone === 'error' ? 'text-error' : '';
  return (
    <div className="rounded-xl border border-outline-variant/10 bg-surface p-5 shadow-sm">
      <p className="mb-2 text-[10px] font-label uppercase tracking-widest text-neutral-500">{label}</p>
      <h3 className={`text-2xl font-mono font-bold ${toneClass}`}>{value}</h3>
    </div>
  );
}

function SummaryBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-outline-variant/5 bg-surface-container-lowest p-3">
      <p className="mb-1 text-[10px] font-label uppercase text-neutral-500">{label}</p>
      <p className="text-xs font-mono">{value}</p>
    </div>
  );
}
