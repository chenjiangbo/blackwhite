export default function AppsAndKeys() {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <section className="flex justify-between items-end">
        <div>
          <span className="font-label text-xs text-primary/70 tracking-[0.2em] uppercase">Access Management</span>
          <h2 className="text-3xl font-headline font-semibold tracking-tight mt-1">Apps & API Keys</h2>
        </div>
        <button className="bg-primary-container text-on-primary-container px-4 py-2 text-xs font-label uppercase tracking-widest hover:brightness-110 transition-all flex items-center gap-2 rounded-sm shadow-[0_0_15px_rgba(180,197,255,0.15)]">
          <span className="material-symbols-outlined text-sm">add</span> Create New Key
        </button>
      </section>

      <section className="bg-surface rounded-xl border border-outline-variant/10 overflow-hidden">
        <div className="p-4 border-b border-outline-variant/5 bg-surface-container-low flex justify-between items-center">
          <h4 className="text-xs font-label uppercase tracking-widest font-bold">Active API Keys</h4>
          <div className="flex gap-2">
            <input 
              type="text" 
              placeholder="Search keys..." 
              className="w-64 bg-surface-container border border-outline-variant/20 text-xs font-mono px-3 py-1.5 rounded focus:ring-1 focus:ring-primary text-on-surface placeholder:text-neutral-600"
            />
          </div>
        </div>
        <table className="w-full text-left">
          <thead className="bg-surface-container-lowest text-neutral-500 font-label text-[10px] uppercase tracking-widest border-b border-outline-variant/5">
            <tr>
              <th className="py-3 px-6 font-medium">Name</th>
              <th className="py-3 px-6 font-medium">Key</th>
              <th className="py-3 px-6 font-medium">Environment</th>
              <th className="py-3 px-6 font-medium">Last Used</th>
              <th className="py-3 px-6 font-medium">Created</th>
              <th className="py-3 px-6 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/5 text-sm">
            <tr className="hover:bg-surface-bright transition-colors">
              <td className="py-4 px-6 font-medium text-xs">Production App</td>
              <td className="py-4 px-6">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-neutral-400 bg-surface-container-highest px-2 py-1 rounded">sk-kin-prod-••••••••••••</span>
                  <button className="material-symbols-outlined text-sm text-neutral-500 hover:text-primary transition-colors">content_copy</button>
                </div>
              </td>
              <td className="py-4 px-6">
                <span className="px-2 py-1 bg-tertiary/10 text-tertiary rounded text-[10px] font-label uppercase">Production</span>
              </td>
              <td className="py-4 px-6 font-mono text-[10px] text-neutral-400">2 mins ago</td>
              <td className="py-4 px-6 font-mono text-[10px] text-neutral-500">Jan 15, 2026</td>
              <td className="py-4 px-6 text-right">
                <button className="material-symbols-outlined text-sm text-neutral-500 hover:text-error transition-colors">delete</button>
              </td>
            </tr>
            <tr className="hover:bg-surface-bright transition-colors">
              <td className="py-4 px-6 font-medium text-xs">Staging Environment</td>
              <td className="py-4 px-6">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-neutral-400 bg-surface-container-highest px-2 py-1 rounded">sk-kin-stg-••••••••••••</span>
                  <button className="material-symbols-outlined text-sm text-neutral-500 hover:text-primary transition-colors">content_copy</button>
                </div>
              </td>
              <td className="py-4 px-6">
                <span className="px-2 py-1 bg-amber-400/10 text-amber-400 rounded text-[10px] font-label uppercase">Staging</span>
              </td>
              <td className="py-4 px-6 font-mono text-[10px] text-neutral-400">1 hour ago</td>
              <td className="py-4 px-6 font-mono text-[10px] text-neutral-500">Feb 02, 2026</td>
              <td className="py-4 px-6 text-right">
                <button className="material-symbols-outlined text-sm text-neutral-500 hover:text-error transition-colors">delete</button>
              </td>
            </tr>
            <tr className="hover:bg-surface-bright transition-colors">
              <td className="py-4 px-6 font-medium text-xs">Developer Local (Alice)</td>
              <td className="py-4 px-6">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-neutral-400 bg-surface-container-highest px-2 py-1 rounded">sk-kin-dev-••••••••••••</span>
                  <button className="material-symbols-outlined text-sm text-neutral-500 hover:text-primary transition-colors">content_copy</button>
                </div>
              </td>
              <td className="py-4 px-6">
                <span className="px-2 py-1 bg-surface-container-highest text-neutral-400 rounded text-[10px] font-label uppercase">Development</span>
              </td>
              <td className="py-4 px-6 font-mono text-[10px] text-neutral-400">5 days ago</td>
              <td className="py-4 px-6 font-mono text-[10px] text-neutral-500">Mar 10, 2026</td>
              <td className="py-4 px-6 text-right">
                <button className="material-symbols-outlined text-sm text-neutral-500 hover:text-error transition-colors">delete</button>
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="bg-surface rounded-xl border border-outline-variant/10 p-6">
        <h3 className="text-sm font-headline font-semibold mb-4">Rate Limits & Quotas</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-label uppercase tracking-widest text-neutral-500">
              <span>Requests / Minute</span>
              <span className="text-primary">1,200 / 5,000</span>
            </div>
            <div className="w-full bg-surface-container-highest h-1.5 rounded-full overflow-hidden">
              <div className="bg-primary h-full w-[24%]"></div>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-label uppercase tracking-widest text-neutral-500">
              <span>Tokens / Minute</span>
              <span className="text-primary">450k / 2M</span>
            </div>
            <div className="w-full bg-surface-container-highest h-1.5 rounded-full overflow-hidden">
              <div className="bg-primary h-full w-[22%]"></div>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-label uppercase tracking-widest text-neutral-500">
              <span>Concurrent Streams</span>
              <span className="text-tertiary">124 / 500</span>
            </div>
            <div className="w-full bg-surface-container-highest h-1.5 rounded-full overflow-hidden">
              <div className="bg-tertiary h-full w-[25%] shadow-[0_0_8px_rgba(115,216,199,0.5)]"></div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
