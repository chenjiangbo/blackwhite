export default function UsageAndCost() {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <section className="flex justify-between items-end">
        <div>
          <span className="font-label text-xs text-primary/70 tracking-[0.2em] uppercase">Financial & Token Analytics</span>
          <h2 className="text-3xl font-headline font-semibold tracking-tight mt-1">Usage & Cost</h2>
        </div>
        <div className="flex gap-3">
          <button className="bg-surface-container-high px-4 py-2 text-xs font-label uppercase tracking-widest hover:bg-surface-bright transition-all flex items-center gap-2 rounded border border-outline-variant/20">
            <span className="material-symbols-outlined text-sm">calendar_month</span> March 2026
          </button>
          <button className="bg-primary-container text-on-primary-container px-4 py-2 text-xs font-label uppercase tracking-widest hover:brightness-110 transition-all flex items-center gap-2 rounded-sm shadow-[0_0_15px_rgba(180,197,255,0.15)]">
            <span className="material-symbols-outlined text-sm">download</span> Export Invoice
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Cost */}
        <div className="bg-surface p-6 rounded-xl border border-outline-variant/10 shadow-sm flex flex-col justify-between">
          <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Total Cost (MTD)</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-4xl font-mono font-bold">$12,482.15</h3>
            <span className="text-error text-[10px] font-label flex items-center">↑ 14.2%</span>
          </div>
          <div className="mt-4 w-full bg-surface-container-highest h-1.5 rounded-full overflow-hidden">
            <div className="bg-primary h-full w-[65%] shadow-[0_0_10px_rgba(180,197,255,0.5)]"></div>
          </div>
          <p className="text-[10px] font-label text-neutral-500 uppercase mt-2">Budget: $20,000.00 (65% used)</p>
        </div>

        {/* Total Tokens */}
        <div className="bg-surface p-6 rounded-xl border border-outline-variant/10 shadow-sm flex flex-col justify-between">
          <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Total Tokens</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-4xl font-mono font-bold">4.2B</h3>
            <span className="text-tertiary text-[10px] font-label flex items-center">↑ 8.1%</span>
          </div>
          <div className="mt-4 flex gap-4 text-[10px] font-mono text-neutral-400">
            <div><span className="text-primary">Input:</span> 1.1B</div>
            <div><span className="text-tertiary">Output:</span> 3.1B</div>
          </div>
        </div>

        {/* Avg Cost per 1k */}
        <div className="bg-surface p-6 rounded-xl border border-outline-variant/10 shadow-sm flex flex-col justify-between">
          <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Avg Cost / 1k Tokens</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-4xl font-mono font-bold">$0.0029</h3>
            <span className="text-tertiary text-[10px] font-label flex items-center">↓ 2.4%</span>
          </div>
          <p className="text-[10px] font-label text-neutral-500 uppercase mt-4">Optimized routing saved $412.50</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cost by Model */}
        <div className="bg-surface rounded-xl border border-outline-variant/10 overflow-hidden">
          <div className="p-4 border-b border-outline-variant/5 bg-surface-container-low flex justify-between items-center">
            <h4 className="text-xs font-label uppercase tracking-widest font-bold">Cost by Model</h4>
          </div>
          <div className="p-4 space-y-4">
            {[
              { name: 'GPT-4o', cost: '$8,420.00', pct: '67%', color: 'bg-primary' },
              { name: 'Claude 3.5 Sonnet', cost: '$2,150.50', pct: '17%', color: 'bg-purple-400' },
              { name: 'Llama 3 70B', cost: '$1,200.25', pct: '10%', color: 'bg-amber-400' },
              { name: 'Gemini 1.5 Pro', cost: '$711.40', pct: '6%', color: 'bg-blue-400' },
            ].map((item) => (
              <div key={item.name} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium">{item.name}</span>
                  <span className="font-mono text-neutral-400">{item.cost}</span>
                </div>
                <div className="w-full bg-surface-container-highest h-1.5 rounded-full overflow-hidden">
                  <div className={`h-full ${item.color}`} style={{ width: item.pct }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cost by Application */}
        <div className="bg-surface rounded-xl border border-outline-variant/10 overflow-hidden">
          <div className="p-4 border-b border-outline-variant/5 bg-surface-container-low flex justify-between items-center">
            <h4 className="text-xs font-label uppercase tracking-widest font-bold">Cost by Application</h4>
          </div>
          <div className="p-4 space-y-4">
            {[
              { name: 'Customer Support Bot', cost: '$5,210.00', pct: '42%', color: 'bg-tertiary' },
              { name: 'Internal Research API', cost: '$4,100.50', pct: '33%', color: 'bg-primary' },
              { name: 'Auto-Content Lab', cost: '$2,050.25', pct: '16%', color: 'bg-error' },
              { name: 'Sales Intelligence', cost: '$1,121.40', pct: '9%', color: 'bg-neutral-400' },
            ].map((item) => (
              <div key={item.name} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium">{item.name}</span>
                  <span className="font-mono text-neutral-400">{item.cost}</span>
                </div>
                <div className="w-full bg-surface-container-highest h-1.5 rounded-full overflow-hidden">
                  <div className={`h-full ${item.color}`} style={{ width: item.pct }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
