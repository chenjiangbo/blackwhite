export default function LogsAndAudit() {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <section className="flex justify-between items-end">
        <div>
          <span className="font-label text-xs text-primary/70 tracking-[0.2em] uppercase">System & Security Events</span>
          <h2 className="text-3xl font-headline font-semibold tracking-tight mt-1">Logs & Audit</h2>
        </div>
        <div className="flex gap-3">
          <button className="bg-surface-container-high px-4 py-2 text-xs font-label uppercase tracking-widest hover:bg-surface-bright transition-all flex items-center gap-2 rounded border border-outline-variant/20">
            <span className="material-symbols-outlined text-sm">download</span> Export CSV
          </button>
          <button className="bg-primary-container text-on-primary-container px-4 py-2 text-xs font-label uppercase tracking-widest hover:brightness-110 transition-all flex items-center gap-2 rounded-sm shadow-[0_0_15px_rgba(180,197,255,0.15)]">
            <span className="material-symbols-outlined text-sm">filter_alt</span> Advanced Filter
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-surface p-5 rounded-xl border border-outline-variant/10 shadow-sm flex flex-col justify-between">
          <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Total Events (24h)</p>
          <h3 className="text-2xl font-mono font-bold">84,291</h3>
        </div>
        <div className="bg-surface p-5 rounded-xl border border-outline-variant/10 shadow-sm flex flex-col justify-between">
          <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Security Alerts</p>
          <h3 className="text-2xl font-mono font-bold text-error">12</h3>
        </div>
        <div className="bg-surface p-5 rounded-xl border border-outline-variant/10 shadow-sm flex flex-col justify-between">
          <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Config Changes</p>
          <h3 className="text-2xl font-mono font-bold text-tertiary">4</h3>
        </div>
        <div className="bg-surface p-5 rounded-xl border border-outline-variant/10 shadow-sm flex flex-col justify-between">
          <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500 mb-2">API Key Rotations</p>
          <h3 className="text-2xl font-mono font-bold text-primary">1</h3>
        </div>
      </div>

      <section className="bg-surface rounded-xl border border-outline-variant/10 overflow-hidden">
        <div className="p-4 border-b border-outline-variant/5 bg-surface-container-low flex justify-between items-center">
          <h4 className="text-xs font-label uppercase tracking-widest font-bold">Audit Trail</h4>
          <div className="flex gap-2">
            <input 
              type="text" 
              placeholder="Search logs..." 
              className="w-64 bg-surface-container border border-outline-variant/20 text-xs font-mono px-3 py-1.5 rounded focus:ring-1 focus:ring-primary text-on-surface placeholder:text-neutral-600"
            />
          </div>
        </div>
        <table className="w-full text-left">
          <thead className="bg-surface-container-lowest text-neutral-500 font-label text-[10px] uppercase tracking-widest border-b border-outline-variant/5">
            <tr>
              <th className="py-3 px-6 font-medium">Timestamp</th>
              <th className="py-3 px-6 font-medium">Severity</th>
              <th className="py-3 px-6 font-medium">Event Type</th>
              <th className="py-3 px-6 font-medium">Actor</th>
              <th className="py-3 px-6 font-medium">Message</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/5 text-sm">
            <tr className="hover:bg-surface-bright transition-colors">
              <td className="py-4 px-6 font-mono text-[10px] text-neutral-400">2026-03-25 14:59:12</td>
              <td className="py-4 px-6">
                <span className="px-2 py-1 bg-tertiary/10 text-tertiary rounded text-[10px] font-label uppercase">INFO</span>
              </td>
              <td className="py-4 px-6 font-mono text-xs text-primary">API_KEY_CREATED</td>
              <td className="py-4 px-6 font-medium text-xs">admin@kinetic.lab</td>
              <td className="py-4 px-6 text-xs text-neutral-300">Generated new API key 'sk-kin-prod-...' for 'Production App'</td>
            </tr>
            <tr className="hover:bg-surface-bright transition-colors">
              <td className="py-4 px-6 font-mono text-[10px] text-neutral-400">2026-03-25 14:12:05</td>
              <td className="py-4 px-6">
                <span className="px-2 py-1 bg-error/10 text-error rounded text-[10px] font-label uppercase">CRITICAL</span>
              </td>
              <td className="py-4 px-6 font-mono text-xs text-primary">RATE_LIMIT_EXCEEDED</td>
              <td className="py-4 px-6 font-medium text-xs">system</td>
              <td className="py-4 px-6 text-xs text-neutral-300">Provider 'OpenAI' rate limit exceeded. Fallback to 'Anthropic' initiated.</td>
            </tr>
            <tr className="hover:bg-surface-bright transition-colors">
              <td className="py-4 px-6 font-mono text-[10px] text-neutral-400">2026-03-25 12:30:44</td>
              <td className="py-4 px-6">
                <span className="px-2 py-1 bg-amber-400/10 text-amber-400 rounded text-[10px] font-label uppercase">WARN</span>
              </td>
              <td className="py-4 px-6 font-mono text-xs text-primary">HIGH_LATENCY</td>
              <td className="py-4 px-6 font-medium text-xs">system</td>
              <td className="py-4 px-6 text-xs text-neutral-300">Model 'claude-3-opus' latency spiked to 4500ms (threshold: 2000ms).</td>
            </tr>
            <tr className="hover:bg-surface-bright transition-colors">
              <td className="py-4 px-6 font-mono text-[10px] text-neutral-400">2026-03-25 09:15:00</td>
              <td className="py-4 px-6">
                <span className="px-2 py-1 bg-tertiary/10 text-tertiary rounded text-[10px] font-label uppercase">INFO</span>
              </td>
              <td className="py-4 px-6 font-mono text-xs text-primary">CONFIG_UPDATED</td>
              <td className="py-4 px-6 font-medium text-xs">dev@kinetic.lab</td>
              <td className="py-4 px-6 text-xs text-neutral-300">Updated routing strategy for 'Customer Support Bot' to 'Cost-Optimized'.</td>
            </tr>
            <tr className="hover:bg-surface-bright transition-colors">
              <td className="py-4 px-6 font-mono text-[10px] text-neutral-400">2026-03-24 23:59:59</td>
              <td className="py-4 px-6">
                <span className="px-2 py-1 bg-tertiary/10 text-tertiary rounded text-[10px] font-label uppercase">INFO</span>
              </td>
              <td className="py-4 px-6 font-mono text-xs text-primary">BILLING_CYCLE_END</td>
              <td className="py-4 px-6 font-medium text-xs">system</td>
              <td className="py-4 px-6 text-xs text-neutral-300">Daily usage aggregated. Total cost: $1,240.42.</td>
            </tr>
          </tbody>
        </table>
        <div className="p-3 bg-surface-container-low text-center border-t border-outline-variant/5">
          <button className="text-[10px] font-label uppercase tracking-[0.2em] text-neutral-500 hover:text-primary transition-colors">Load More Events</button>
        </div>
      </section>
    </div>
  );
}
