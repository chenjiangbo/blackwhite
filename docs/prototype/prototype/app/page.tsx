export default function Dashboard() {
  return (
    <div className="p-8 max-w-[1600px] mx-auto">
      {/* Dashboard Header */}
      <div className="flex justify-between items-end mb-10">
        <div>
          <h2 className="text-3xl font-headline font-semibold text-on-surface tracking-tight mb-1">Dashboard</h2>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse shadow-[0_0_8px_rgba(115,216,199,0.5)]"></span>
            <span className="font-label text-xs text-tertiary uppercase tracking-wider">System Operational</span>
          </div>
        </div>
        <div className="flex gap-3">
          <button className="px-4 py-2 bg-surface-container border border-outline-variant/20 rounded-lg text-xs font-label uppercase tracking-widest text-on-surface hover:bg-surface-bright transition-colors">
            Export Report
          </button>
          <button className="px-4 py-2 bg-primary-container text-on-primary-container rounded-lg text-xs font-label uppercase tracking-widest font-bold flex items-center gap-2 hover:shadow-[0_0_15px_rgba(180,197,255,0.3)] transition-all">
            <span className="material-symbols-outlined text-sm">add</span> New Request
          </button>
        </div>
      </div>

      {/* Metrics Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4 mb-8">
        {/* Today's Total Requests */}
        <div className="bg-surface p-5 rounded-xl border border-outline-variant/10 shadow-sm relative overflow-hidden group hover:border-primary/30 transition-colors">
          <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Today's Requests</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-2xl font-mono font-bold">142,892</h3>
            <span className="text-tertiary text-[10px] font-label flex items-center">+12.4%</span>
          </div>
          {/* Sparkline Placeholder */}
          <div className="mt-4 h-12 flex items-end gap-0.5">
            <div className="bg-primary/20 w-full h-[40%] rounded-t-sm"></div>
            <div className="bg-primary/20 w-full h-[60%] rounded-t-sm"></div>
            <div className="bg-primary/20 w-full h-[30%] rounded-t-sm"></div>
            <div className="bg-primary/20 w-full h-[80%] rounded-t-sm"></div>
            <div className="bg-primary/20 w-full h-[50%] rounded-t-sm"></div>
            <div className="bg-primary/20 w-full h-[90%] rounded-t-sm"></div>
            <div className="bg-primary w-full h-[100%] rounded-t-sm"></div>
          </div>
        </div>

        {/* Streaming Requests */}
        <div className="bg-surface p-5 rounded-xl border border-outline-variant/10 shadow-sm transition-colors hover:border-primary/30">
          <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Streaming</p>
          <h3 className="text-2xl font-mono font-bold">8,421</h3>
          <p className="text-neutral-400 text-[10px] font-label mt-2 uppercase tracking-widest">Active Channels: 124</p>
          <div className="mt-4 flex items-center gap-1">
            <span className="material-symbols-outlined text-primary text-sm">waves</span>
            <span className="h-[1px] flex-1 bg-gradient-to-r from-primary to-transparent"></span>
          </div>
        </div>

        {/* Total Jobs */}
        <div className="bg-surface p-5 rounded-xl border border-outline-variant/10 shadow-sm transition-colors hover:border-primary/30">
          <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Total Jobs</p>
          <h3 className="text-2xl font-mono font-bold">3,104</h3>
          <div className="mt-4 space-y-1">
            <div className="flex justify-between text-[10px] font-label uppercase tracking-tighter">
              <span className="text-neutral-500">Active</span>
              <span className="text-primary">128</span>
            </div>
            <div className="w-full bg-surface-container-high h-1 rounded-full overflow-hidden">
              <div className="bg-primary h-full w-[4%]"></div>
            </div>
            <div className="flex justify-between text-[10px] font-label uppercase tracking-tighter">
              <span className="text-neutral-500">Completed</span>
              <span className="text-on-surface">2,976</span>
            </div>
          </div>
        </div>

        {/* Success Rate */}
        <div className="bg-surface p-5 rounded-xl border border-outline-variant/10 shadow-sm transition-colors hover:border-primary/30 flex flex-col justify-between">
          <div>
            <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Success Rate</p>
            <h3 className="text-2xl font-mono font-bold text-tertiary">99.82%</h3>
          </div>
          <div className="text-[10px] font-label text-error uppercase tracking-widest mt-2">
            0.18% Err rate
          </div>
        </div>

        {/* Usage & Cost */}
        <div className="bg-surface-container-high p-5 rounded-xl border border-primary/20 shadow-[0_0_20px_rgba(180,197,255,0.05)] transition-colors col-span-1 xl:col-span-1">
          <p className="font-label text-[10px] uppercase tracking-widest text-primary mb-2">Usage & Cost</p>
          <h3 className="text-2xl font-mono font-bold">$1,240.42</h3>
          <p className="text-neutral-400 text-[10px] font-label mt-2 uppercase tracking-widest">Est. Monthly: $38.2k</p>
          <div className="mt-3 flex gap-1">
            <span className="px-1.5 py-0.5 bg-primary/10 rounded text-[9px] font-label text-primary">TOKENS: 4.2B</span>
          </div>
        </div>
      </div>

      {/* Middle Section: Tables Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Top Applications */}
        <div className="bg-surface rounded-xl border border-outline-variant/10 overflow-hidden">
          <div className="p-4 border-b border-outline-variant/5 bg-surface-container-low flex justify-between items-center">
            <h4 className="text-xs font-label uppercase tracking-widest font-bold">Top Applications</h4>
            <span className="material-symbols-outlined text-sm text-neutral-500">more_horiz</span>
          </div>
          <div className="p-2">
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-outline-variant/5">
                {[
                  { name: 'Customer Support Bot', value: '42.1k' },
                  { name: 'Internal Research API', value: '28.4k' },
                  { name: 'Auto-Content Lab', value: '15.9k' },
                  { name: 'Sales Intelligence', value: '12.2k' },
                ].map((app) => (
                  <tr key={app.name} className="hover:bg-surface-bright transition-colors">
                    <td className="py-3 px-2 font-medium">{app.name}</td>
                    <td className="py-3 px-2 text-right font-mono">{app.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Models */}
        <div className="bg-surface rounded-xl border border-outline-variant/10 overflow-hidden">
          <div className="p-4 border-b border-outline-variant/5 bg-surface-container-low flex justify-between items-center">
            <h4 className="text-xs font-label uppercase tracking-widest font-bold">Top Models</h4>
            <span className="material-symbols-outlined text-sm text-neutral-500">memory</span>
          </div>
          <div className="p-2">
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-outline-variant/5">
                {[
                  { name: 'GPT-4o', value: '68.2%', color: 'bg-primary' },
                  { name: 'Claude 3.5 Sonnet', value: '24.5%', color: 'bg-purple-400' },
                  { name: 'Llama 3 (70B)', value: '5.1%', color: 'bg-amber-400' },
                  { name: 'Gemini Pro', value: '2.2%', color: 'bg-blue-400' },
                ].map((model) => (
                  <tr key={model.name} className="hover:bg-surface-bright transition-colors">
                    <td className="py-3 px-2 flex items-center gap-2">
                      <span className={`w-1.5 h-1.5 rounded-full ${model.color}`}></span>
                      {model.name}
                    </td>
                    <td className="py-3 px-2 text-right font-mono">{model.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Errors Summary */}
        <div className="bg-surface rounded-xl border border-outline-variant/10 overflow-hidden">
          <div className="p-4 border-b border-outline-variant/5 bg-surface-container-low flex justify-between items-center">
            <h4 className="text-xs font-label uppercase tracking-widest font-bold">Recent Errors</h4>
            <span className="px-2 py-0.5 bg-error/10 text-error text-[9px] font-label rounded">CRITICAL</span>
          </div>
          <div className="p-4 space-y-4">
            <div className="flex gap-3">
              <div className="text-error mt-1"><span className="material-symbols-outlined text-base">error</span></div>
              <div>
                <p className="text-xs font-medium text-neutral-200">Rate limit exceeded (Provider: OpenAI)</p>
                <p className="text-[10px] font-label text-neutral-500 uppercase tracking-tighter">12m ago • 48 instances</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="text-amber-400 mt-1"><span className="material-symbols-outlined text-base">warning</span></div>
              <div>
                <p className="text-xs font-medium text-neutral-200">High Latency spike detected in US-East</p>
                <p className="text-[10px] font-label text-neutral-500 uppercase tracking-tighter">45m ago • 120ms delta</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="text-error mt-1"><span className="material-symbols-outlined text-base">lock_clock</span></div>
              <div>
                <p className="text-xs font-medium text-neutral-200">Invalid API Key handshake failure</p>
                <p className="text-[10px] font-label text-neutral-500 uppercase tracking-tighter">1h ago • 3 instances</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Activity Feed */}
      <div className="bg-surface rounded-xl border border-outline-variant/10 overflow-hidden">
        <div className="p-4 border-b border-outline-variant/5 bg-surface-container flex justify-between items-center">
          <div className="flex items-center gap-4">
            <h4 className="text-xs font-label uppercase tracking-widest font-bold">Recent Active Requests</h4>
            <span className="text-[10px] text-neutral-500 bg-neutral-800 px-2 py-0.5 rounded-full font-label tracking-tighter uppercase">Live Stream</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-tertiary animate-pulse"></div>
            <span className="text-[10px] font-label text-neutral-500 uppercase tracking-widest">Polling...</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-surface-container-low text-neutral-500 font-label text-[10px] uppercase tracking-widest">
              <tr>
                <th className="py-3 px-6 font-medium">Request ID</th>
                <th className="py-3 px-6 font-medium">Application</th>
                <th className="py-3 px-6 font-medium">Model</th>
                <th className="py-3 px-6 font-medium">Status</th>
                <th className="py-3 px-6 font-medium">Latency</th>
                <th className="py-3 px-6 font-medium">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/5">
              <tr className="hover:bg-surface-bright transition-colors cursor-pointer group">
                <td className="py-4 px-6 font-mono text-xs text-primary">req_2849x...</td>
                <td className="py-4 px-6 text-xs font-medium text-on-surface">SupportBot_v2</td>
                <td className="py-4 px-6">
                  <span className="px-2 py-1 bg-surface-container-highest rounded text-[10px] font-label text-on-surface-variant">GPT-4o</span>
                </td>
                <td className="py-4 px-6">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-tertiary/40 border border-tertiary"></span>
                    <span className="text-[10px] font-label text-tertiary uppercase tracking-widest">Completed</span>
                  </div>
                </td>
                <td className="py-4 px-6 font-mono text-xs text-neutral-400">842ms</td>
                <td className="py-4 px-6 text-[10px] font-label text-neutral-500 uppercase">2s ago</td>
              </tr>
              <tr className="hover:bg-surface-bright transition-colors cursor-pointer group">
                <td className="py-4 px-6 font-mono text-xs text-primary">req_9102a...</td>
                <td className="py-4 px-6 text-xs font-medium text-on-surface">DataSynthesizer</td>
                <td className="py-4 px-6">
                  <span className="px-2 py-1 bg-surface-container-highest rounded text-[10px] font-label text-on-surface-variant">Claude 3.5</span>
                </td>
                <td className="py-4 px-6">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-[0_0_8px_rgba(180,197,255,0.4)]"></span>
                    <span className="text-[10px] font-label text-primary uppercase tracking-widest">Streaming</span>
                  </div>
                </td>
                <td className="py-4 px-6 font-mono text-xs text-neutral-400">--</td>
                <td className="py-4 px-6 text-[10px] font-label text-neutral-500 uppercase">Just now</td>
              </tr>
              <tr className="hover:bg-surface-bright transition-colors cursor-pointer group">
                <td className="py-4 px-6 font-mono text-xs text-primary">job_7721k...</td>
                <td className="py-4 px-6 text-xs font-medium text-on-surface">Researcher_API</td>
                <td className="py-4 px-6">
                  <span className="px-2 py-1 bg-surface-container-highest rounded text-[10px] font-label text-on-surface-variant">Llama 3 70B</span>
                </td>
                <td className="py-4 px-6">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-neutral-600"></span>
                    <span className="text-[10px] font-label text-neutral-500 uppercase tracking-widest">Queued</span>
                  </div>
                </td>
                <td className="py-4 px-6 font-mono text-xs text-neutral-400">--</td>
                <td className="py-4 px-6 text-[10px] font-label text-neutral-500 uppercase">14s ago</td>
              </tr>
              <tr className="hover:bg-surface-bright transition-colors cursor-pointer group">
                <td className="py-4 px-6 font-mono text-xs text-primary">req_5532m...</td>
                <td className="py-4 px-6 text-xs font-medium text-on-surface">Internal_Testing</td>
                <td className="py-4 px-6">
                  <span className="px-2 py-1 bg-surface-container-highest rounded text-[10px] font-label text-on-surface-variant">GPT-4o</span>
                </td>
                <td className="py-4 px-6">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-error/40 border border-error"></span>
                    <span className="text-[10px] font-label text-error uppercase tracking-widest">Failed</span>
                  </div>
                </td>
                <td className="py-4 px-6 font-mono text-xs text-neutral-400">12ms</td>
                <td className="py-4 px-6 text-[10px] font-label text-neutral-500 uppercase">1m ago</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="p-3 bg-surface-container-low text-center border-t border-outline-variant/5">
          <button className="text-[10px] font-label uppercase tracking-[0.2em] text-neutral-500 hover:text-primary transition-colors">View All Request History</button>
        </div>
      </div>
    </div>
  );
}
