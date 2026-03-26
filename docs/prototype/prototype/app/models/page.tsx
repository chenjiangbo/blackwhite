export default function ProvidersAndModels() {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Page Header */}
      <section className="flex justify-between items-end">
        <div>
          <span className="font-label text-xs text-primary/70 tracking-[0.2em] uppercase">Compute Ecosystem</span>
          <h2 className="text-3xl font-headline font-semibold tracking-tight mt-1">Providers & Models</h2>
        </div>
        <div className="flex gap-3">
          <button className="bg-surface-container-high px-4 py-2 text-xs font-label uppercase tracking-widest hover:bg-surface-bright transition-all flex items-center gap-2 rounded">
            <span className="material-symbols-outlined text-sm">filter_alt</span> Filter
          </button>
          <button className="bg-primary-container text-on-primary-container px-4 py-2 text-xs font-label uppercase tracking-widest hover:brightness-110 transition-all flex items-center gap-2 rounded-sm shadow-[0_0_15px_rgba(180,197,255,0.15)]">
            <span className="material-symbols-outlined text-sm">add</span> Connect Provider
          </button>
        </div>
      </section>

      {/* Providers Bento Grid */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Provider Card 1: OpenRouter (Primary) */}
        <div className="md:col-span-2 bg-surface/80 kinetic-blur p-6 border border-outline-variant/10 rounded-lg group hover:border-primary/30 transition-all flex flex-col justify-between">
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
                <span className="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse"></span> Active
              </span>
              <span className="text-[10px] text-neutral-500 mt-2 font-mono">14ms latency</span>
            </div>
          </div>
          <div className="mt-8 grid grid-cols-3 gap-4">
            <div className="bg-surface-container-lowest/50 p-3 rounded">
              <p className="text-[10px] font-label text-neutral-500 uppercase">Models</p>
              <p className="text-lg font-mono font-medium">142</p>
            </div>
            <div className="bg-surface-container-lowest/50 p-3 rounded">
              <p className="text-[10px] font-label text-neutral-500 uppercase">Throughput</p>
              <p className="text-lg font-mono font-medium">45k<span className="text-[10px] ml-1">t/m</span></p>
            </div>
            <div className="bg-surface-container-lowest/50 p-3 rounded">
              <p className="text-[10px] font-label text-neutral-500 uppercase">Reliability</p>
              <p className="text-lg font-mono font-medium text-tertiary">99.9%</p>
            </div>
          </div>
        </div>

        {/* Provider Card 2: Google Native */}
        <div className="bg-surface p-6 border border-outline-variant/10 rounded-lg group hover:bg-surface-container transition-all">
          <div className="flex justify-between items-start">
            <div className="w-10 h-10 bg-surface-container-highest rounded-sm flex items-center justify-center">
              <span className="material-symbols-outlined text-primary/70">cloud</span>
            </div>
            <span className="px-2 py-1 rounded bg-tertiary-container/10 text-tertiary text-[10px] font-label uppercase">Connected</span>
          </div>
          <div className="mt-4">
            <h3 className="font-headline font-medium text-sm">Google Native</h3>
            <p className="text-[10px] text-neutral-500 font-mono mt-1">Vertex AI Gateway</p>
          </div>
          <div className="mt-6 space-y-2">
            <div className="w-full bg-surface-container-lowest h-1 rounded-full overflow-hidden">
              <div className="bg-primary h-full w-[85%]"></div>
            </div>
            <p className="text-[9px] font-label text-neutral-500 uppercase flex justify-between">Quota Usage <span>85%</span></p>
          </div>
        </div>

        {/* Provider Card 3: Anthropic */}
        <div className="bg-surface p-6 border border-outline-variant/10 rounded-lg group hover:bg-surface-container transition-all">
          <div className="flex justify-between items-start">
            <div className="w-10 h-10 bg-surface-container-highest rounded-sm flex items-center justify-center">
              <span className="material-symbols-outlined text-primary/70">auto_awesome</span>
            </div>
            <span className="px-2 py-1 rounded bg-tertiary-container/10 text-tertiary text-[10px] font-label uppercase">Connected</span>
          </div>
          <div className="mt-4">
            <h3 className="font-headline font-medium text-sm">Anthropic</h3>
            <p className="text-[10px] text-neutral-500 font-mono mt-1">Claude-3 Direct Access</p>
          </div>
          <div className="mt-6 flex gap-2">
            <span className="w-2 h-2 rounded-full bg-tertiary"></span>
            <span className="w-2 h-2 rounded-full bg-tertiary"></span>
            <span className="w-2 h-2 rounded-full bg-tertiary"></span>
            <span className="w-2 h-2 rounded-full bg-neutral-700"></span>
          </div>
          <p className="text-[9px] font-label text-neutral-500 uppercase mt-2">Health: Optimal</p>
        </div>
      </section>

      {/* Models Data Table */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-headline font-medium">Model Availability Matrix</h3>
          <div className="flex gap-2">
            <span className="bg-surface-container-lowest border border-outline-variant/20 px-3 py-1 text-[10px] font-mono text-neutral-400 rounded">Total: 488 models</span>
          </div>
        </div>
        <div className="overflow-x-auto rounded-lg border border-outline-variant/10 bg-surface">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/5">
                <th className="px-4 py-3 text-[10px] font-label uppercase tracking-widest text-neutral-500">Model ID</th>
                <th className="px-4 py-3 text-[10px] font-label uppercase tracking-widest text-neutral-500">Provider</th>
                <th className="px-4 py-3 text-[10px] font-label uppercase tracking-widest text-neutral-500">Context Window</th>
                <th className="px-4 py-3 text-[10px] font-label uppercase tracking-widest text-neutral-500">Input Cost / 1M</th>
                <th className="px-4 py-3 text-[10px] font-label uppercase tracking-widest text-neutral-500">Output Cost / 1M</th>
                <th className="px-4 py-3 text-[10px] font-label uppercase tracking-widest text-neutral-500">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/5 text-sm">
              <tr className="hover:bg-surface-bright transition-colors">
                <td className="px-4 py-4 font-mono text-primary text-xs">anthropic/claude-3-opus</td>
                <td className="px-4 py-4">OpenRouter</td>
                <td className="px-4 py-4 font-mono text-xs">200k</td>
                <td className="px-4 py-4 font-mono text-xs">$15.00</td>
                <td className="px-4 py-4 font-mono text-xs">$75.00</td>
                <td className="px-4 py-4"><span className="text-tertiary text-[10px] font-label uppercase bg-tertiary/10 px-2 py-1 rounded">Available</span></td>
              </tr>
              <tr className="hover:bg-surface-bright transition-colors">
                <td className="px-4 py-4 font-mono text-primary text-xs">google/gemini-1.5-pro</td>
                <td className="px-4 py-4">Google Native</td>
                <td className="px-4 py-4 font-mono text-xs text-tertiary">2M</td>
                <td className="px-4 py-4 font-mono text-xs">$7.00</td>
                <td className="px-4 py-4 font-mono text-xs">$21.00</td>
                <td className="px-4 py-4"><span className="text-tertiary text-[10px] font-label uppercase bg-tertiary/10 px-2 py-1 rounded">Available</span></td>
              </tr>
              <tr className="hover:bg-surface-bright transition-colors">
                <td className="px-4 py-4 font-mono text-primary text-xs">meta-llama/llama-3-70b-instruct</td>
                <td className="px-4 py-4">OpenRouter</td>
                <td className="px-4 py-4 font-mono text-xs">8k</td>
                <td className="px-4 py-4 font-mono text-xs">$0.90</td>
                <td className="px-4 py-4 font-mono text-xs">$0.90</td>
                <td className="px-4 py-4"><span className="text-tertiary text-[10px] font-label uppercase bg-tertiary/10 px-2 py-1 rounded">Available</span></td>
              </tr>
              <tr className="hover:bg-surface-bright transition-colors">
                <td className="px-4 py-4 font-mono text-primary text-xs text-neutral-500">openai/gpt-4-0314</td>
                <td className="px-4 py-4 text-neutral-500">OpenRouter</td>
                <td className="px-4 py-4 font-mono text-xs text-neutral-500">8k</td>
                <td className="px-4 py-4 font-mono text-xs text-neutral-500">$30.00</td>
                <td className="px-4 py-4 font-mono text-xs text-neutral-500">$60.00</td>
                <td className="px-4 py-4"><span className="text-error text-[10px] font-label uppercase bg-error/10 px-2 py-1 rounded">Deprecated</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
