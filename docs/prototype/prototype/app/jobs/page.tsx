export default function JobsCenter() {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <section className="flex justify-between items-end">
        <div>
          <span className="font-label text-xs text-primary/70 tracking-[0.2em] uppercase">Batch Processing</span>
          <h2 className="text-3xl font-headline font-semibold tracking-tight mt-1">Jobs Center</h2>
        </div>
        <button className="bg-primary-container text-on-primary-container px-4 py-2 text-xs font-label uppercase tracking-widest hover:brightness-110 transition-all flex items-center gap-2 rounded-sm shadow-[0_0_15px_rgba(180,197,255,0.15)]">
          <span className="material-symbols-outlined text-sm">add</span> Create Job
        </button>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-surface p-5 rounded-xl border border-outline-variant/10 shadow-sm">
          <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Active Jobs</p>
          <h3 className="text-2xl font-mono font-bold text-tertiary">12</h3>
        </div>
        <div className="bg-surface p-5 rounded-xl border border-outline-variant/10 shadow-sm">
          <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Completed (24h)</p>
          <h3 className="text-2xl font-mono font-bold">1,482</h3>
        </div>
        <div className="bg-surface p-5 rounded-xl border border-outline-variant/10 shadow-sm">
          <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Failed (24h)</p>
          <h3 className="text-2xl font-mono font-bold text-error">3</h3>
        </div>
      </div>

      <section className="bg-surface rounded-xl border border-outline-variant/10 overflow-hidden">
        <div className="p-4 border-b border-outline-variant/5 bg-surface-container-low flex justify-between items-center">
          <h4 className="text-xs font-label uppercase tracking-widest font-bold">Recent Jobs</h4>
          <div className="flex gap-2">
            <button className="text-[10px] font-label uppercase tracking-widest text-neutral-500 hover:text-primary transition-colors px-2">Filter</button>
          </div>
        </div>
        <table className="w-full text-left">
          <thead className="bg-surface-container-lowest text-neutral-500 font-label text-[10px] uppercase tracking-widest border-b border-outline-variant/5">
            <tr>
              <th className="py-3 px-6 font-medium">Job ID</th>
              <th className="py-3 px-6 font-medium">Type</th>
              <th className="py-3 px-6 font-medium">Status</th>
              <th className="py-3 px-6 font-medium">Progress</th>
              <th className="py-3 px-6 font-medium">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/5 text-sm">
            <tr className="hover:bg-surface-bright transition-colors">
              <td className="py-4 px-6 font-mono text-xs text-primary">job_992a1...</td>
              <td className="py-4 px-6 font-medium">Batch Embeddings</td>
              <td className="py-4 px-6">
                <span className="flex items-center gap-1.5 text-tertiary text-[10px] font-label uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse"></span> Running
                </span>
              </td>
              <td className="py-4 px-6">
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
                    <div className="h-full bg-tertiary w-[68%] shadow-[0_0_8px_rgba(115,216,199,0.5)]"></div>
                  </div>
                  <span className="font-mono text-[10px] text-neutral-400">68%</span>
                </div>
              </td>
              <td className="py-4 px-6 font-mono text-[10px] text-neutral-500">10m ago</td>
            </tr>
            <tr className="hover:bg-surface-bright transition-colors">
              <td className="py-4 px-6 font-mono text-xs text-primary">job_881b2...</td>
              <td className="py-4 px-6 font-medium">Fine-tune Llama 3</td>
              <td className="py-4 px-6">
                <span className="flex items-center gap-1.5 text-neutral-400 text-[10px] font-label uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-neutral-500"></span> Queued
                </span>
              </td>
              <td className="py-4 px-6">
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
                    <div className="h-full bg-neutral-500 w-[0%]"></div>
                  </div>
                  <span className="font-mono text-[10px] text-neutral-400">0%</span>
                </div>
              </td>
              <td className="py-4 px-6 font-mono text-[10px] text-neutral-500">1h ago</td>
            </tr>
            <tr className="hover:bg-surface-bright transition-colors">
              <td className="py-4 px-6 font-mono text-xs text-primary">job_773c3...</td>
              <td className="py-4 px-6 font-medium">Data Evaluation</td>
              <td className="py-4 px-6">
                <span className="flex items-center gap-1.5 text-primary text-[10px] font-label uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary"></span> Completed
                </span>
              </td>
              <td className="py-4 px-6">
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
                    <div className="h-full bg-primary w-[100%]"></div>
                  </div>
                  <span className="font-mono text-[10px] text-neutral-400">100%</span>
                </div>
              </td>
              <td className="py-4 px-6 font-mono text-[10px] text-neutral-500">3h ago</td>
            </tr>
            <tr className="hover:bg-surface-bright transition-colors">
              <td className="py-4 px-6 font-mono text-xs text-primary">job_664d4...</td>
              <td className="py-4 px-6 font-medium">Batch Inference</td>
              <td className="py-4 px-6">
                <span className="flex items-center gap-1.5 text-error text-[10px] font-label uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-error"></span> Failed
                </span>
              </td>
              <td className="py-4 px-6">
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
                    <div className="h-full bg-error w-[42%]"></div>
                  </div>
                  <span className="font-mono text-[10px] text-error">42%</span>
                </div>
              </td>
              <td className="py-4 px-6 font-mono text-[10px] text-neutral-500">5h ago</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  );
}
