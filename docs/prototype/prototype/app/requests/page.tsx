export default function RequestsExplorer() {
  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-6 flex flex-col h-[calc(100vh-4rem)]">
      <section className="flex justify-between items-end shrink-0">
        <div>
          <span className="font-label text-xs text-primary/70 tracking-[0.2em] uppercase">Historical API Logs</span>
          <h2 className="text-3xl font-headline font-semibold tracking-tight mt-1">Requests Explorer</h2>
        </div>
        <div className="flex gap-3">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 text-sm">search</span>
            <input 
              type="text" 
              placeholder="Search by ID, Model, or App..." 
              className="w-64 bg-surface-container border border-outline-variant/20 text-xs font-mono pl-9 pr-4 py-2 rounded focus:ring-1 focus:ring-primary text-on-surface placeholder:text-neutral-600"
            />
          </div>
          <button className="bg-surface-container-high px-4 py-2 text-xs font-label uppercase tracking-widest hover:bg-surface-bright transition-all flex items-center gap-2 rounded border border-outline-variant/20">
            <span className="material-symbols-outlined text-sm">filter_list</span> Filters
          </button>
        </div>
      </section>

      <section className="flex-1 flex gap-6 min-h-0">
        {/* Left: Data Grid */}
        <div className="flex-1 bg-surface rounded-xl border border-outline-variant/10 flex flex-col overflow-hidden">
          <div className="overflow-y-auto flex-1">
            <table className="w-full text-left">
              <thead className="bg-surface-container-low text-neutral-500 font-label text-[10px] uppercase tracking-widest sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="py-3 px-4 font-medium">Timestamp</th>
                  <th className="py-3 px-4 font-medium">Request ID</th>
                  <th className="py-3 px-4 font-medium">Model</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Latency</th>
                  <th className="py-3 px-4 font-medium">Tokens</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/5 text-xs">
                {Array.from({ length: 15 }).map((_, i) => (
                  <tr key={i} className={`hover:bg-surface-bright transition-colors cursor-pointer ${i === 2 ? 'bg-primary/5 border-l-2 border-l-primary' : ''}`}>
                    <td className="py-3 px-4 font-mono text-neutral-400">2026-03-25 14:{59 - i}:{12 + i}</td>
                    <td className="py-3 px-4 font-mono text-primary">req_{Math.random().toString(36).substring(2, 8)}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-1 bg-surface-container-highest rounded text-[10px] font-label text-on-surface-variant">
                        {i % 3 === 0 ? 'GPT-4o' : i % 2 === 0 ? 'Claude 3.5' : 'Llama 3'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {i === 4 ? (
                        <span className="text-error text-[10px] font-label uppercase tracking-widest">429 Error</span>
                      ) : (
                        <span className="text-tertiary text-[10px] font-label uppercase tracking-widest">200 OK</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-neutral-400">{120 + i * 15}ms</td>
                    <td className="py-3 px-4 font-mono text-neutral-400">{45 + i * 12}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-3 bg-surface-container-lowest border-t border-outline-variant/10 flex justify-between items-center text-[10px] font-label uppercase tracking-widest text-neutral-500">
            <span>Showing 1-15 of 142,892</span>
            <div className="flex gap-4">
              <button className="hover:text-primary transition-colors disabled:opacity-50" disabled>Previous</button>
              <button className="hover:text-primary transition-colors">Next</button>
            </div>
          </div>
        </div>

        {/* Right: Payload Inspector */}
        <div className="w-[400px] bg-surface-container border border-outline-variant/10 rounded-xl flex flex-col overflow-hidden shrink-0">
          <div className="p-4 border-b border-outline-variant/10 flex justify-between items-center bg-surface-container-low">
            <h3 className="text-xs font-label uppercase tracking-widest font-bold">Payload Inspector</h3>
            <div className="flex gap-2">
              <button className="material-symbols-outlined text-sm text-neutral-500 hover:text-primary transition-colors">content_copy</button>
              <button className="material-symbols-outlined text-sm text-neutral-500 hover:text-primary transition-colors">open_in_full</button>
            </div>
          </div>
          <div className="p-4 border-b border-outline-variant/10 space-y-3 bg-surface">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-500 font-label uppercase tracking-widest text-[10px]">Request ID</span>
              <span className="font-mono text-primary">req_8x92m1</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-neutral-500 font-label uppercase tracking-widest text-[10px]">Model</span>
              <span className="font-mono">claude-3-opus-20240229</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-neutral-500 font-label uppercase tracking-widest text-[10px]">Cost</span>
              <span className="font-mono text-tertiary">$0.0014</span>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 bg-[#0d0d0d] font-mono text-[11px] leading-relaxed text-neutral-300">
            <div className="mb-4">
              <span className="text-neutral-500">// Request Payload</span>
              <pre className="mt-2 text-blue-300">
{`{
  "model": "claude-3-opus",
  "messages": [
    {
      "role": "user",
      "content": "Explain quantum computing."
    }
  ],
  "temperature": 0.7,
  "max_tokens": 1024
}`}
              </pre>
            </div>
            <div>
              <span className="text-neutral-500">// Response Payload</span>
              <pre className="mt-2 text-tertiary">
{`{
  "id": "msg_01X...",
  "type": "message",
  "role": "assistant",
  "content": [
    {
      "type": "text",
      "text": "Quantum computing is a..."
    }
  ],
  "usage": {
    "input_tokens": 14,
    "output_tokens": 482
  }
}`}
              </pre>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
