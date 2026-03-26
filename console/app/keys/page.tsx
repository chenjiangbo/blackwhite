'use client';

import { FormEvent, Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import PaginationBar from '@/components/PaginationBar';
import { usePollingJson } from '@/hooks/use-polling-json';
import { buildApiUrl, downloadText, resolveSinceHours } from '@/lib/console';
import { formatCurrency, formatDateTime, formatNumber, truncate } from '@/lib/format';
import type { AdminAppsResponse } from '@/lib/types';

type CreateState = {
  app_id: string;
  app_name: string;
  tenant_id: string;
};

const emptyCreateState: CreateState = {
  app_id: '',
  app_name: '',
  tenant_id: '',
};

export const dynamic = 'force-dynamic';

export default function AppsAndKeysPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-theme-subtle">Loading apps...</div>}>
      <AppsAndKeys />
    </Suspense>
  );
}

function AppsAndKeys() {
  const searchParams = useSearchParams();
  const [enabledFilter, setEnabledFilter] = useState<'all' | 'enabled' | 'disabled'>('all');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [expandedAppId, setExpandedAppId] = useState<string | null>(null);
  const [createState, setCreateState] = useState<CreateState>(emptyCreateState);
  const [actionError, setActionError] = useState<string | null>(null);
  const [createdSecret, setCreatedSecret] = useState<{ appId: string; apiKey: string } | null>(null);
  const sinceHours = resolveSinceHours(searchParams.get('range'), searchParams.get('customHours'), 24 * 365);
  const query = searchParams.get('q') ?? '';
  const url = useMemo(
    () =>
      buildApiUrl('/api/admin/apps', {
        page,
        page_size: 20,
        since_hours: sinceHours,
        query,
        enabled: enabledFilter === 'all' ? null : enabledFilter === 'enabled',
      }),
    [enabledFilter, page, query, sinceHours]
  );
  const { data, error, refetch } = usePollingJson<AdminAppsResponse>(url, 10000);

  async function handleCreateApp(event: FormEvent) {
    event.preventDefault();
    setActionError(null);
    setCreatedSecret(null);
    const response = await fetch('/api/admin/apps', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...createState,
        tenant_id: createState.tenant_id || null,
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setActionError(payload?.error?.message ?? 'Failed to create app');
      return;
    }
    setCreatedSecret({ appId: payload.app_id, apiKey: payload.api_key });
    setCreateState(emptyCreateState);
    setShowCreate(false);
    setExpandedAppId(payload.app_id);
    await refetch();
  }

  async function toggleApp(appId: string, nextEnabled: boolean) {
    setActionError(null);
    const response = await fetch(`/api/admin/apps/${appId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ is_enabled: nextEnabled }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setActionError(payload?.error?.message ?? 'Failed to update app state');
      return;
    }
    await refetch();
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <section className="flex justify-between items-end">
        <div>
          <span className="font-label text-xs text-primary/70 tracking-[0.2em] uppercase">Access Management</span>
          <h2 className="text-3xl font-headline font-semibold tracking-tight mt-1">Apps & API Keys</h2>
          <p className="text-on-surface-variant font-body max-w-xl mt-2">
            Provision and manage secure access environments. Each application context isolates traffic, rate limits,
            and audit trails for your LLM deployments.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={enabledFilter}
            onChange={(event) => {
              setEnabledFilter(event.target.value as typeof enabledFilter);
              setPage(1);
            }}
            className="rounded-lg border border-outline-variant/20 bg-surface px-3 py-2 text-[10px] font-label uppercase tracking-widest text-neutral-300"
          >
            <option value="all">All Apps</option>
            <option value="enabled">Enabled</option>
            <option value="disabled">Disabled</option>
          </select>
          <button
            type="button"
            onClick={() => downloadText(`apps-${sinceHours}h.json`, JSON.stringify(data ?? {}, null, 2))}
            className="bg-surface-container-high px-4 py-2 text-xs font-label uppercase tracking-widest hover:bg-surface-bright transition-all flex items-center gap-2 rounded border border-outline-variant/20"
          >
            <span className="material-symbols-outlined text-sm">download</span>
            Export
          </button>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="bg-primary-container text-on-primary-container px-4 py-2 text-xs font-label uppercase tracking-widest hover:brightness-110 transition-all flex items-center gap-2 rounded-sm shadow-[0_0_15px_rgba(180,197,255,0.15)]"
          >
            <span className="material-symbols-outlined text-sm">add</span>
            New Application
          </button>
        </div>
      </section>

      {error ? <div className="rounded-xl border border-error/20 bg-error/10 p-5 text-sm text-error">{error}</div> : null}
      {actionError ? <div className="rounded-xl border border-error/20 bg-error/10 p-5 text-sm text-error">{actionError}</div> : null}
      {createdSecret ? (
        <div className="rounded-xl border border-tertiary/20 bg-tertiary/10 p-5 text-sm text-tertiary">
          Created <span className="font-mono">{createdSecret.appId}</span>. Save this API key now:
          <div className="mt-2 font-mono text-xs break-all text-on-surface">{createdSecret.apiKey}</div>
        </div>
      ) : null}

      <section className="space-y-4">
        {(data?.items ?? []).map((item) => {
          const isExpanded = expandedAppId === item.app_id;
          const createdKey = createdSecret?.appId === item.app_id ? createdSecret.apiKey : null;

          return (
            <div key={item.app_id} className="group bg-surface rounded-xl overflow-hidden transition-all duration-300 hover:bg-surface-container-low">
              <div
                className="flex items-center justify-between p-6 cursor-pointer"
                onClick={() => setExpandedAppId((current) => (current === item.app_id ? null : item.app_id))}
              >
                <div className="flex items-center gap-6">
                  <div className="w-12 h-12 flex items-center justify-center bg-surface-container-high rounded-lg text-primary">
                    <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>terminal</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="text-lg font-semibold text-on-surface">{item.app_name}</h3>
                      <span className={`px-2 py-0.5 text-[10px] font-label font-bold tracking-widest rounded border flex items-center gap-1.5 uppercase ${
                        item.is_enabled
                          ? 'bg-tertiary-container/20 text-tertiary border-tertiary/20'
                          : 'bg-error/10 text-error border-error/20'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${item.is_enabled ? 'bg-tertiary shadow-[0_0_5px_rgba(115,216,199,0.8)]' : 'bg-error'}`}></span>
                        {item.is_enabled ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                    <div className="flex gap-4 font-mono text-[11px] text-neutral-500 uppercase tracking-tighter flex-wrap">
                      <span>ID: <span className="text-on-surface-variant">{truncate(item.app_id, 18)}</span></span>
                      <span>Created: <span className="text-on-surface-variant">{formatDateTime(item.created_at)}</span></span>
                      <span>Last Activity: <span className="text-on-surface-variant">{formatDateTime(item.last_used_at)}</span></span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right mr-6">
                    <p className="text-[10px] font-label text-neutral-500 uppercase tracking-widest mb-1">Total Requests</p>
                    <p className="font-mono text-sm text-primary">{formatNumber(item.request_count)}</p>
                  </div>
                  <span className={`material-symbols-outlined text-neutral-600 group-hover:text-on-surface transition-colors ${isExpanded ? 'rotate-180' : ''}`}>
                    expand_more
                  </span>
                </div>
              </div>

              {isExpanded ? (
                <div className="border-t border-outline-variant/10 bg-surface-container-lowest/50 p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h4 className="text-xs font-label uppercase tracking-[0.2em] text-neutral-400">Security Credentials</h4>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => toggleApp(item.app_id, !item.is_enabled)}
                        className="text-[10px] font-label uppercase text-primary border border-primary/30 px-3 py-1 rounded hover:bg-primary/10 transition-colors"
                      >
                        {item.is_enabled ? 'Disable App' : 'Enable App'}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between bg-surface-container-low p-3 rounded border border-outline-variant/10">
                      <div className="flex-1">
                        <p className="text-[10px] font-label text-neutral-500 uppercase mb-1">Primary API Credential</p>
                        {createdKey ? (
                          <div className="flex items-center gap-3">
                            <code className="font-mono text-sm text-on-surface break-all">{createdKey}</code>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3">
                            <code className="font-mono text-sm text-on-surface">Stored as hash only. Existing key cannot be revealed.</code>
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2">
                        {createdKey ? (
                          <button
                            type="button"
                            onClick={() => navigator.clipboard.writeText(createdKey)}
                            className="p-2 hover:bg-surface-bright rounded transition-colors"
                            title="Copy Key"
                          >
                            <span className="material-symbols-outlined text-sm text-neutral-400">content_copy</span>
                          </button>
                        ) : null}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <InfoTile label="Tenant" value={item.tenant_id ?? 'Default'} />
                      <InfoTile label="Estimated Cost" value={formatCurrency(item.estimated_cost)} />
                      <InfoTile label="Total Tokens" value={formatNumber(item.total_tokens)} />
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
        <PaginationBar pagination={data?.pagination} onPageChange={setPage} />
      </section>

      <section className="bg-surface rounded-xl border border-outline-variant/10 p-6">
        <h3 className="text-sm font-headline font-semibold mb-4">Rate Limits & Quotas</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Quota label="Requests / Minute" value={`${formatNumber((data?.items ?? []).reduce((sum, item) => sum + item.request_count, 0))} / 5,000`} />
          <Quota label="Tokens / Minute" value={`${formatNumber((data?.items ?? []).reduce((sum, item) => sum + item.total_tokens, 0))} / 2M`} />
          <Quota label="Estimated Cost" value={formatCurrency((data?.items ?? []).reduce((sum, item) => sum + item.estimated_cost, 0))} />
        </div>
      </section>

      {showCreate ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/60 p-6 backdrop-blur-sm">
          <form onSubmit={handleCreateApp} className="w-full max-w-xl rounded-2xl border border-outline-variant/20 bg-surface p-6 space-y-4 transition-colors duration-300">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Create Application</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="material-symbols-outlined text-theme-subtle hover:text-on-surface">close</button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="App ID" value={createState.app_id} onChange={(value) => setCreateState((current) => ({ ...current, app_id: value }))} />
              <Field label="App Name" value={createState.app_name} onChange={(value) => setCreateState((current) => ({ ...current, app_name: value }))} />
              <Field label="Tenant ID" value={createState.tenant_id} onChange={(value) => setCreateState((current) => ({ ...current, tenant_id: value }))} />
            </div>
            <div className="rounded-lg border border-outline-variant/20 bg-surface-container-low px-4 py-3 text-sm text-theme-muted">
              API key will be generated automatically and shown once after the application is created.
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setShowCreate(false)} className="rounded-lg border border-outline-variant/20 px-4 py-2 text-xs text-theme-muted transition-colors">
                Cancel
              </button>
              <button type="submit" className="rounded-lg bg-primary-container px-4 py-2 text-xs font-label uppercase tracking-widest text-on-primary-container">
                Create
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function Quota({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-xs font-label uppercase tracking-widest text-theme-subtle">
        <span>{label}</span>
        <span className="text-primary">{value}</span>
      </div>
      <div className="w-full bg-surface-container-highest h-1.5 rounded-full overflow-hidden">
        <div className="bg-primary h-full w-[100%]"></div>
      </div>
    </div>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface-container-low p-3 rounded border border-outline-variant/10">
      <p className="text-[10px] font-label text-neutral-500 uppercase mb-1">{label}</p>
      <p className="font-mono text-sm text-on-surface">{value}</p>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="space-y-2 text-sm">
      <span className="text-[10px] font-label uppercase tracking-widest text-theme-subtle">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-low px-3 py-2 text-sm text-on-surface transition-colors duration-300"
      />
    </label>
  );
}
