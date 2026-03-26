export default function StreamInspector() {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 flex flex-col h-[calc(100vh-4rem)]">
      <section className="flex justify-between items-end shrink-0">
        <div>
          <span className="font-label text-xs text-primary/70 tracking-[0.2em] uppercase">Real-time SSE Telemetry</span>
          <h2 className="text-3xl font-headline font-semibold tracking-tight mt-1">Stream Inspector</h2>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-tertiary/10 border border-tertiary/20 rounded-full">
            <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse shadow-[0_0_8px_rgba(115,216,199,0.5)]"></span>
            <span className="text-[10px] font-label text-tertiary uppercase tracking-widest">Live Capture</span>
          </div>
          <button className="bg-surface-container-high px-4 py-2 text-xs font-label uppercase tracking-widest hover:bg-surface-bright transition-all flex items-center gap-2 rounded border border-outline-variant/20">
            <span className="material-symbols-outlined text-sm">pause</span> Pause
          </button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-4 shrink-0">
        <div className="bg-surface p-4 rounded-xl border border-outline-variant/10 flex items-center justify-between">
          <div>
            <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500">Active Streams</p>
            <p className="text-xl font-mono font-bold mt-1">124</p>
          </div>
          <span className="material-symbols-outlined text-primary text-2xl opacity-50">waves</span>
        </div>
        <div className="bg-surface p-4 rounded-xl border border-outline-variant/10 flex items-center justify-between">
          <div>
            <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500">Bandwidth</p>
            <p className="text-xl font-mono font-bold mt-1">4.2 <span className="text-xs text-neutral-500">MB/s</span></p>
          </div>
          <span className="material-symbols-outlined text-tertiary text-2xl opacity-50">speed</span>
        </div>
        <div className="bg-surface p-4 rounded-xl border border-outline-variant/10 flex items-center justify-between">
          <div>
            <p className="font-label text-[10px] uppercase tracking-widest text-neutral-500">Dropped Chunks</p>
            <p className="text-xl font-mono font-bold mt-1 text-error">0</p>
          </div>
          <span className="material-symbols-outlined text-error text-2xl opacity-50">warning</span>
        </div>
      </div>

      <section className="flex-1 bg-[#0a0a0a] rounded-xl border border-outline-variant/20 overflow-hidden flex flex-col shadow-2xl relative">
        <div className="p-3 bg-surface-container-lowest border-b border-outline-variant/10 flex justify-between items-center">
          <div className="flex gap-2">
            <div className="w-3 h-3 rounded-full bg-error/80"></div>
            <div className="w-3 h-3 rounded-full bg-amber-400/80"></div>
            <div className="w-3 h-3 rounded-full bg-tertiary/80"></div>
          </div>
          <span className="text-[10px] font-mono text-neutral-500">/var/log/kinetic/sse-multiplexer.log</span>
          <div className="flex gap-3">
            <span className="material-symbols-outlined text-sm text-neutral-500 hover:text-primary cursor-pointer">clear_all</span>
            <span className="material-symbols-outlined text-sm text-neutral-500 hover:text-primary cursor-pointer">download</span>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 font-mono text-[11px] leading-relaxed space-y-1">
          <div className="text-neutral-500">Initializing SSE Multiplexer... [OK]</div>
          <div className="text-neutral-500">Listening on port 8080... [OK]</div>
          <div className="text-primary mt-2">→ [14:59:12.001] CONNECT: req_8x92m1 (Client: 192.168.1.42)</div>
          <div className="text-neutral-400">  [14:59:12.045] CHUNK: {`{"id":"chatcmpl-1","object":"chat.completion.chunk","choices":[{"delta":{"role":"assistant"}}]}`}</div>
          <div className="text-neutral-400">  [14:59:12.102] CHUNK: {`{"id":"chatcmpl-1","choices":[{"delta":{"content":"The"}}]} `} <span className="text-tertiary text-[9px]">12ms</span></div>
          <div className="text-neutral-400">  [14:59:12.155] CHUNK: {`{"id":"chatcmpl-1","choices":[{"delta":{"content":" quick"}}]} `} <span className="text-tertiary text-[9px]">53ms</span></div>
          <div className="text-primary mt-2">→ [14:59:12.180] CONNECT: req_9a8b7c (Client: 10.0.0.15)</div>
          <div className="text-neutral-400">  [14:59:12.201] CHUNK: {`{"id":"chatcmpl-1","choices":[{"delta":{"content":" brown"}}]} `} <span className="text-tertiary text-[9px]">46ms</span></div>
          <div className="text-neutral-400">  [14:59:12.210] CHUNK: {`{"id":"chatcmpl-2","object":"chat.completion.chunk","choices":[{"delta":{"role":"assistant"}}]}`}</div>
          <div className="text-neutral-400">  [14:59:12.250] CHUNK: {`{"id":"chatcmpl-1","choices":[{"delta":{"content":" fox"}}]} `} <span className="text-tertiary text-[9px]">49ms</span></div>
          <div className="text-neutral-400">  [14:59:12.290] CHUNK: {`{"id":"chatcmpl-2","choices":[{"delta":{"content":"Data"}}]} `} <span className="text-tertiary text-[9px]">80ms</span></div>
          <div className="text-error mt-2">! [14:59:12.300] WARN: High latency detected on req_9a8b7c (80ms &gt; 50ms threshold)</div>
          <div className="text-neutral-400">  [14:59:12.310] CHUNK: {`{"id":"chatcmpl-1","choices":[{"delta":{}}],"finish_reason":"stop"}`}</div>
          <div className="text-tertiary mt-1">← [14:59:12.315] DISCONNECT: req_8x92m1 (Duration: 314ms, Tokens: 4)</div>
          <div className="text-neutral-400">  [14:59:12.350] CHUNK: {`{"id":"chatcmpl-2","choices":[{"delta":{"content":" synthesis"}}]} `} <span className="text-tertiary text-[9px]">60ms</span></div>
          <div className="animate-pulse text-primary mt-2">_</div>
        </div>
      </section>
    </div>
  );
}
