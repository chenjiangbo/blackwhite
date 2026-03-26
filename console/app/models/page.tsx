'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import PaginationBar from '@/components/PaginationBar';
import { usePollingJson } from '@/hooks/use-polling-json';
import { buildApiUrl, downloadText } from '@/lib/console';
import { truncate } from '@/lib/format';
import type { AdminModelsResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

type ManagedModelItem = AdminModelsResponse['items'][number];

export default function ProvidersAndModelsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading models...</div>}>
      <ProvidersAndModels />
    </Suspense>
  );
}

function ProvidersAndModels() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const [page, setPage] = useState(1);
  const [enabledFilter, setEnabledFilter] = useState<'enabled' | 'all' | 'disabled'>('enabled');
  const [syncing, setSyncing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);

  const url = useMemo(
    () =>
      buildApiUrl('/api/admin/models', {
        page,
        page_size: 20,
        query,
        enabled: enabledFilter === 'all' ? null : enabledFilter === 'enabled',
      }),
    [enabledFilter, page, query]
  );
  const { data, error, refetch } = usePollingJson<AdminModelsResponse>(url, 10000);

  useEffect(() => {
    if (!data?.items?.length) {
      setSelectedModelId(null);
      return;
    }
    setSelectedModelId((current) => current ?? data.items[0].id);
  }, [data?.items]);

  const allItems = useMemo(() => data?.items ?? [], [data?.items]);
  const selectedModel =
    allItems.find((item) => item.id === selectedModelId) ??
    allItems[0] ??
    null;

  const openrouterItems = useMemo(
    () => allItems.filter((item) => !isGoogleNativeModel(item)),
    [allItems]
  );
  const googleNativeItems = useMemo(
    () => allItems.filter((item) => isGoogleNativeModel(item)),
    [allItems]
  );

  async function syncCatalog() {
    setSyncing(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const response = await fetch('/api/admin/models/sync', { method: 'POST' });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error?.message ?? 'Failed to sync model catalog');
      }
      setActionMessage(`Catalog synced: ${payload.synced_count} models`);
      await refetch();
    } catch (syncError) {
      setActionError(syncError instanceof Error ? syncError.message : 'Failed to sync model catalog');
    } finally {
      setSyncing(false);
    }
  }

  async function toggleModel(modelId: string, nextEnabled: boolean) {
    setActionError(null);
    setActionMessage(null);
    const response = await fetch(`/api/admin/models/${encodeURIComponent(modelId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ is_enabled: nextEnabled }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setActionError(payload?.error?.message ?? 'Failed to update model state');
      return;
    }
    setActionMessage(`${modelId} ${nextEnabled ? 'enabled' : 'disabled'}`);
    await refetch();
  }

  return (
    <div className="p-8 max-w-[1600px] mx-auto">
      <section className="flex justify-between items-end gap-6 mb-8">
        <div>
          <span className="font-label text-xs text-primary/70 tracking-[0.2em] uppercase">Compute Ecosystem</span>
          <h2 className="text-3xl font-headline font-semibold tracking-tight mt-1">Providers & Models</h2>
          <p className="mt-2 text-sm text-neutral-500">
            在 `All Catalog` 里把模型纳入网关；启用后模型会出现在可调用目录里，停用后会从可调用集合移除。
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <select
              value={enabledFilter}
              onChange={(event) => {
                setEnabledFilter(event.target.value as typeof enabledFilter);
                setPage(1);
              }}
              className="appearance-none bg-surface-container-high px-4 py-2 pr-9 text-xs font-label uppercase tracking-widest hover:bg-surface-bright transition-all rounded border border-outline-variant/20 text-neutral-300"
            >
              <option value="enabled">Enabled Only</option>
              <option value="all">All Catalog</option>
              <option value="disabled">Disabled Only</option>
            </select>
            <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-neutral-500">
              filter_alt
            </span>
          </div>
          <button
            type="button"
            onClick={() => downloadText('managed-models.json', JSON.stringify(data ?? {}, null, 2))}
            className="bg-surface-container-high px-4 py-2 text-xs font-label uppercase tracking-widest hover:bg-surface-bright transition-all flex items-center gap-2 rounded"
          >
            <span className="material-symbols-outlined text-sm">download</span>
            Export
          </button>
          <button
            type="button"
            onClick={syncCatalog}
            disabled={syncing}
            className="bg-primary-container text-on-primary-container px-4 py-2 text-xs font-label uppercase tracking-widest hover:brightness-110 transition-all flex items-center gap-2 rounded-sm shadow-[0_0_15px_rgba(180,197,255,0.15)] disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-sm">sync</span>
            {syncing ? 'Syncing' : 'Sync OpenRouter Catalog'}
          </button>
        </div>
      </section>

      {error ? <div className="mb-6 rounded-xl border border-error/20 bg-error/10 p-5 text-sm text-error">{error}</div> : null}
      {actionError ? <div className="mb-6 rounded-xl border border-error/20 bg-error/10 p-5 text-sm text-error">{actionError}</div> : null}
      {actionMessage ? <div className="mb-6 rounded-xl border border-tertiary/20 bg-tertiary/10 p-5 text-sm text-tertiary">{actionMessage}</div> : null}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-8">
        <div className="space-y-8">
          <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.9fr)] gap-4">
            <OpenRouterCard items={openrouterItems} />
            <GoogleNativeCard items={googleNativeItems} />
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-headline font-medium">Model Availability Matrix</h3>
              <span className="bg-surface-container-lowest border border-outline-variant/20 px-3 py-1 text-[10px] font-mono text-neutral-400 rounded">
                Total: {data?.pagination.total ?? 0} models
              </span>
            </div>
            <div className="rounded-lg border border-outline-variant/10 bg-surface overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant/5">
                    <th className="px-6 py-4 font-label text-[10px] uppercase tracking-widest text-neutral-500">Model Name</th>
                    <th className="px-6 py-4 font-label text-[10px] uppercase tracking-widest text-neutral-500 text-center">Endpoints</th>
                    <th className="px-6 py-4 font-label text-[10px] uppercase tracking-widest text-neutral-500 text-center">Capabilities</th>
                    <th className="px-6 py-4 font-label text-[10px] uppercase tracking-widest text-neutral-500 text-right">Price In</th>
                    <th className="px-6 py-4 font-label text-[10px] uppercase tracking-widest text-neutral-500 text-right">Price Out</th>
                    <th className="px-6 py-4 font-label text-[10px] uppercase tracking-widest text-neutral-500 text-right">Context</th>
                    <th className="px-6 py-4 font-label text-[10px] uppercase tracking-widest text-neutral-500 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="font-mono text-xs divide-y divide-outline-variant/5">
                  {allItems.map((model, index) => {
                    const capabilities = {
                      endpoints: model.supported_endpoints ?? [],
                      badges: buildCapabilityBadges(model),
                    };
                    const active = selectedModel?.id === model.id;
                    return (
                      <tr
                        key={model.id}
                        className={`${index % 2 === 1 ? 'bg-surface-container-low/30' : ''} hover:bg-surface-bright transition-colors cursor-pointer ${active ? 'bg-surface-bright' : ''}`}
                        onClick={() => setSelectedModelId(model.id)}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <span className={`w-2 h-2 rounded-full ${model.is_enabled ? 'bg-tertiary' : 'bg-error'}`}></span>
                            <div className="min-w-0">
                              <div className="text-on-surface font-medium">{truncate(model.name ?? model.id, 28)}</div>
                              <div className="mt-1 text-[10px] text-neutral-500">{truncate(model.id, 42)}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex justify-center gap-1 flex-wrap">
                            {capabilities.endpoints.map((endpoint) => (
                              <span key={`${model.id}-${endpoint}`} className="bg-surface-container-highest px-1.5 py-0.5 rounded text-[9px] text-primary/80">
                                {endpoint}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex justify-center gap-1.5 flex-wrap">
                            {capabilities.badges.map((badge) => (
                              <CapabilityBadge key={`${model.id}-${badge.label}`} label={badge.label} tone={badge.tone} />
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right text-neutral-300">{formatPricePerMillion(model.pricing.prompt)}</td>
                        <td className="px-6 py-4 text-right text-neutral-300">{formatPricePerMillion(model.pricing.completion)}</td>
                        <td className="px-6 py-4 text-right text-neutral-400">{formatContextWindow(model.context_length)}</td>
                        <td className="px-6 py-4 text-right">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              void toggleModel(model.id, !model.is_enabled);
                            }}
                            className={`rounded border px-3 py-1 text-[10px] font-label uppercase tracking-widest transition-colors ${
                              model.is_enabled
                                ? 'border-error/20 bg-error/10 text-error hover:bg-error/20'
                                : 'border-tertiary/20 bg-tertiary/10 text-tertiary hover:bg-tertiary/20'
                            }`}
                          >
                            {model.is_enabled ? 'Remove' : 'Add'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                </table>
              </div>
              <PaginationBar pagination={data?.pagination} onPageChange={setPage} />
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <MetricCard
              title="Enabled Model Count"
              value={String(allItems.filter((item) => item.is_enabled).length)}
              subtitle={`${allItems.filter((item) => item.is_enabled).length} active in current view`}
              icon="query_stats"
              accent="text-primary"
            />
            <MetricCard
              title="Disabled Catalog Entries"
              value={String(allItems.filter((item) => !item.is_enabled).length)}
              subtitle="Automatic rerouting requires explicit enablement"
              icon="history"
              accent="text-on-surface"
            />
          </section>
        </div>

        <aside className="hidden xl:block">
          <div className="sticky top-24 bg-surface/80 kinetic-blur border border-outline-variant/10 rounded-lg overflow-hidden">
            <div className="h-0.5 bg-primary w-full"></div>
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h4 className="text-xs font-label uppercase tracking-widest text-neutral-400">Model Inspector</h4>
                <span className="material-symbols-outlined text-sm text-neutral-500">close</span>
              </div>

              {selectedModel ? (
                <div className="space-y-6">
                  <div className="bg-surface-container-lowest p-4 rounded-md border border-outline-variant/5">
                    <p className="text-[10px] font-mono text-primary mb-2">{'// SELECTED MODEL CONFIG'}</p>
                    <pre className="font-mono text-[10px] leading-relaxed text-on-surface-variant overflow-x-hidden whitespace-pre-wrap">
{JSON.stringify(
  {
    id: selectedModel.id,
    provider: normalizeProviderName(selectedModel),
    status: selectedModel.is_enabled ? 'available' : 'disabled',
    context_window: formatContextWindow(selectedModel.context_length),
    input_cost_per_1m: formatPricePerMillion(selectedModel.pricing.prompt),
    output_cost_per_1m: formatPricePerMillion(selectedModel.pricing.completion),
    supported_endpoints: selectedModel.supported_endpoints,
    supports_streaming: selectedModel.supports_streaming,
    supports_tools: selectedModel.supports_tools,
    supports_web_search: selectedModel.supports_web_search,
    synced_at: selectedModel.synced_at,
  },
  null,
  2
)}
                    </pre>
                  </div>

                  <div className="space-y-3">
                    <p className="text-[10px] font-label uppercase tracking-widest text-neutral-500">Catalog Telemetry</p>
                    <div className="space-y-2">
                      <InspectorRow label="Provider" value={normalizeProviderName(selectedModel)} accent={false} />
                      <InspectorRow label="Enabled" value={selectedModel.is_enabled ? 'YES' : 'NO'} accent={selectedModel.is_enabled} />
                      <InspectorRow label="Streaming" value={selectedModel.supports_streaming ? 'YES' : 'NO'} accent={Boolean(selectedModel.supports_streaming)} />
                      <InspectorRow label="Search / Tools" value={selectedModel.supports_tools || selectedModel.supports_web_search ? 'YES' : 'NO'} accent={Boolean(selectedModel.supports_tools || selectedModel.supports_web_search)} />
                      <InspectorRow label="Prompt / 1M" value={formatPricePerMillion(selectedModel.pricing.prompt)} accent={false} />
                      <InspectorRow label="Completion / 1M" value={formatPricePerMillion(selectedModel.pricing.completion)} accent={false} />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void toggleModel(selectedModel.id, !selectedModel.is_enabled)}
                    className={`block w-full rounded-sm border py-2 text-center text-xs font-label uppercase tracking-widest transition-all ${
                      selectedModel.is_enabled
                        ? 'border-error/20 bg-error/10 text-error hover:bg-error/20'
                        : 'border-tertiary/20 bg-tertiary/10 text-tertiary hover:bg-tertiary/20'
                    }`}
                  >
                    {selectedModel.is_enabled ? 'Remove From Gateway' : 'Add To Gateway'}
                  </button>

                  <a
                    href={`https://openrouter.ai/models/${encodeURIComponent(selectedModel.id)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="block w-full bg-surface-container-highest hover:bg-surface-bright py-2 text-center text-xs font-label uppercase tracking-widest border border-outline-variant/20 transition-all rounded-sm"
                  >
                    View Model Docs
                  </a>
                </div>
              ) : (
                <div className="text-sm text-neutral-500">No model selected.</div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function OpenRouterCard({ items }: { items: ManagedModelItem[] }) {
  const enabled = items.filter((item) => item.is_enabled).length;
  const total = items.length;
  const averagePrice = averageNonNull(
    items.flatMap((item) => [toNumber(item.pricing.prompt), toNumber(item.pricing.completion)]).filter((value): value is number => value !== null)
  );

  return (
    <div className="bg-surface/80 kinetic-blur p-6 border border-outline-variant/10 rounded-lg group hover:border-primary/30 transition-all flex flex-col justify-between">
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-white/5 rounded flex items-center justify-center border border-outline-variant/20">
            <span className="material-symbols-outlined text-white text-2xl">hub</span>
          </div>
          <div>
            <h3 className="font-headline font-semibold">OpenRouter</h3>
            <p className="text-xs text-neutral-500 font-mono">api.openrouter.ai</p>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <span className="flex items-center gap-1.5 px-2 py-1 rounded bg-tertiary-container/20 text-tertiary text-[10px] font-label uppercase tracking-wider border border-tertiary/20 shadow-[inset_0_0_8px_rgba(115,216,199,0.1)]">
            <span className="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse"></span>
            Active
          </span>
          <span className="text-[10px] text-neutral-500 mt-2 font-mono">{enabled} enabled</span>
        </div>
      </div>
      <div className="mt-8 grid grid-cols-3 gap-4">
        <SmallStat label="Models" value={String(total)} />
        <SmallStat label="Enabled" value={String(enabled)} />
        <SmallStat label="Avg Price" value={averagePrice ? formatPricePerMillion(String(averagePrice)) : '--'} accent />
      </div>
    </div>
  );
}

function GoogleNativeCard({ items }: { items: ManagedModelItem[] }) {
  const enabled = items.filter((item) => item.is_enabled).length;
  const coverage = items.length > 0 ? Math.round((enabled / items.length) * 100) : 0;
  const maxContext = items.reduce<number | null>((max, item) => {
    if (item.context_length === null || item.context_length === undefined) {
      return max;
    }
    return max === null ? item.context_length : Math.max(max, item.context_length);
  }, null);

  return (
    <div className="bg-surface p-6 border border-outline-variant/10 rounded-lg group hover:bg-surface-container transition-all">
      <div className="flex justify-between items-start">
        <div className="w-10 h-10 bg-surface-container-highest rounded-sm flex items-center justify-center">
          <span className="material-symbols-outlined text-primary/70">cloud</span>
        </div>
        <span className="px-2 py-1 rounded bg-tertiary-container/10 text-tertiary text-[10px] font-label uppercase">
          {items.length > 0 ? 'Connected' : 'Catalog'}
        </span>
      </div>
      <div className="mt-4">
        <h3 className="font-headline font-medium text-sm">Google Native</h3>
        <p className="text-[10px] text-neutral-500 font-mono mt-1">Vertex AI Gateway</p>
      </div>
      <div className="mt-6 space-y-2">
        <div className="w-full bg-surface-container-lowest h-1 rounded-full overflow-hidden">
          <div className="bg-primary h-full" style={{ width: `${coverage}%` }}></div>
        </div>
        <p className="text-[9px] font-label text-neutral-500 uppercase flex justify-between">
          <span>Quota Usage</span>
          <span>{coverage}%</span>
        </p>
        <p className="text-[9px] font-label text-neutral-500 uppercase flex justify-between">
          <span>Max Context</span>
          <span>{formatContextWindow(maxContext)}</span>
        </p>
      </div>
    </div>
  );
}

function SmallStat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="bg-surface-container-lowest/50 p-3 rounded">
      <p className="text-[10px] font-label text-neutral-500 uppercase">{label}</p>
      <p className={`text-lg font-mono font-medium ${accent ? 'text-tertiary' : ''}`}>{value}</p>
    </div>
  );
}

function CapabilityBadge({ label, tone }: { label: string; tone: 'primary' | 'tertiary' | 'neutral' }) {
  const toneClass =
    tone === 'tertiary'
      ? 'bg-tertiary/10 text-tertiary border-tertiary/20'
      : tone === 'primary'
        ? 'bg-primary/10 text-primary border-primary/20'
        : 'bg-surface-container-highest text-neutral-400 border-outline-variant/10';
  return <span className={`rounded border px-2 py-0.5 text-[9px] ${toneClass}`}>{label}</span>;
}

function MetricCard({
  title,
  value,
  subtitle,
  icon,
  accent,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: string;
  accent: string;
}) {
  return (
    <div className="bg-surface-container-low p-5 rounded-lg border border-outline-variant/10 relative overflow-hidden group">
      <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform">
        <span className="material-symbols-outlined text-8xl">{icon}</span>
      </div>
      <p className="font-label text-[10px] text-neutral-500 uppercase tracking-widest">{title}</p>
      <h4 className={`text-2xl font-mono mt-2 ${accent}`}>{value}</h4>
      <p className="text-[10px] text-neutral-500 mt-1">{subtitle}</p>
    </div>
  );
}

function InspectorRow({ label, value, accent }: { label: string; value: string; accent: boolean }) {
  return (
    <div className="flex justify-between text-[10px] font-mono">
      <span className="text-neutral-500">{label}</span>
      <span className={accent ? 'text-tertiary' : 'text-on-surface'}>{value}</span>
    </div>
  );
}

function normalizeProviderName(model: ManagedModelItem): string {
  if (isGoogleNativeModel(model)) {
    return 'Google Native';
  }
  const provider = model.provider?.trim();
  if (!provider) {
    return 'OpenRouter';
  }
  return provider;
}

function isGoogleNativeModel(model: ManagedModelItem): boolean {
  const haystack = `${model.id} ${model.name ?? ''} ${model.provider ?? ''}`.toLowerCase();
  return haystack.includes('google') || haystack.includes('gemini') || haystack.includes('vertex');
}

function buildCapabilityBadges(
  model: ManagedModelItem
): Array<{ label: string; tone: 'primary' | 'tertiary' | 'neutral' }> {
  const badges: Array<{ label: string; tone: 'primary' | 'tertiary' | 'neutral' }> = [];
  if (model.supports_streaming) {
    badges.push({ label: 'STREAM', tone: 'tertiary' });
  }
  if (model.supports_tools) {
    badges.push({ label: 'TOOLS', tone: 'primary' });
  }
  if (model.supports_web_search) {
    badges.push({ label: 'SEARCH', tone: 'primary' });
  }
  if (!badges.length) {
    badges.push({ label: 'BASIC', tone: 'neutral' });
  }
  return badges;
}

function formatPricePerMillion(price: string | null): string {
  if (!price) {
    return '--';
  }

  const parsed = Number(price);
  if (!Number.isFinite(parsed)) {
    return '--';
  }

  const perMillion = parsed * 1_000_000;
  return `$${perMillion.toFixed(perMillion >= 10 ? 2 : 4)}`;
}

function formatContextWindow(contextLength: number | null): string {
  if (!contextLength) {
    return '--';
  }
  if (contextLength >= 1_000_000) {
    return `${(contextLength / 1_000_000).toFixed(contextLength % 1_000_000 === 0 ? 1 : 1)}M`;
  }
  if (contextLength >= 1_000) {
    return `${Math.round(contextLength / 1_000)}K`;
  }
  return String(contextLength);
}

function toNumber(value: string | null): number | null {
  if (value === null) {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function averageNonNull(values: number[]): number | null {
  if (!values.length) {
    return null;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
