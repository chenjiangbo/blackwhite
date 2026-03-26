export default function ChatPlayground() {
  return (
    <div className="p-6 h-[calc(100vh-4rem)] flex gap-6">
      {/* Left Column: Chat Canvas */}
      <section className="flex-1 flex flex-col bg-surface border border-neutral-800/15 rounded-xl overflow-hidden shadow-2xl relative">
        {/* Chat Header */}
        <div className="px-6 py-4 bg-surface-container flex items-center justify-between border-b border-neutral-800/10">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>chat_bubble</span>
            <h2 className="text-sm font-semibold tracking-tight">Kinetic Chat Instance <span className="text-neutral-500 font-mono text-[10px] ml-2">#ID-8842-X</span></h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-label text-neutral-500">PROVIDER</span>
              <span className="bg-surface-bright px-2 py-0.5 rounded text-[10px] font-mono text-primary">ANTHROPIC_CLAUDE_3</span>
            </div>
          </div>
        </div>

        {/* Message Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 scroll-smooth">
          {/* System Prompt Indicator */}
          <div className="flex justify-center">
            <div className="bg-surface-container-low px-4 py-2 rounded-lg border border-neutral-800/20 max-w-lg text-center">
              <p className="text-[10px] font-label text-neutral-500 mb-1">SYSTEM CONTEXT ACTIVE</p>
              <p className="text-xs italic text-neutral-400">"You are a technical gateway assistant specializing in Obsidian Kinetic design systems..."</p>
            </div>
          </div>

          {/* Assistant Message */}
          <div className="flex gap-4 max-w-3xl">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20">
              <span className="material-symbols-outlined text-primary text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
            </div>
            <div className="space-y-2">
              <div className="bg-surface-container-low p-4 rounded-2xl rounded-tl-none border border-neutral-800/10 text-sm leading-relaxed text-on-surface-variant">
                Hello! I am connected via the AI Gateway. I can help you validate prompt routing, model fallbacks, and parameter tuning in real-time. How should we proceed with the verification?
              </div>
              <div className="flex gap-4 items-center pl-1">
                <span className="text-[10px] font-label text-neutral-600 uppercase">234ms latency</span>
                <span className="text-[10px] font-label text-neutral-600 uppercase">12 tokens</span>
              </div>
            </div>
          </div>

          {/* User Message */}
          <div className="flex gap-4 max-w-3xl ml-auto flex-row-reverse">
            <div className="w-8 h-8 rounded-lg bg-surface-bright flex items-center justify-center shrink-0 border border-neutral-700/30">
              <span className="material-symbols-outlined text-neutral-400 text-lg">person</span>
            </div>
            <div className="space-y-2 text-right">
              <div className="bg-primary text-on-primary p-4 rounded-2xl rounded-tr-none text-sm leading-relaxed inline-block text-left shadow-[0_10px_30px_-10px_rgba(15,98,254,0.3)]">
                Can you explain the token efficiency of the 'Kinetic Obsidian' architecture compared to standard REST calls?
              </div>
              <div className="flex gap-4 items-center justify-end pr-1">
                <span className="text-[10px] font-label text-neutral-600 uppercase">delivered</span>
              </div>
            </div>
          </div>

          {/* Assistant Streaming Message */}
          <div className="flex gap-4 max-w-3xl">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20 relative">
              <span className="material-symbols-outlined text-primary text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
              <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-tertiary rounded-full animate-pulse border-2 border-surface"></div>
            </div>
            <div className="space-y-2">
              <div className="bg-surface-container-low p-4 rounded-2xl rounded-tl-none border border-neutral-800/10 text-sm leading-relaxed text-on-surface-variant relative">
                The Kinetic Obsidian architecture utilizes a **Multiplexed SSE (Server-Sent Events)** stream which reduces header overhead by 42%. By batching telemetry data within the same connection as the model response, we eliminate the need for secondary tracking calls. 
                <span className="inline-block w-1 h-4 bg-primary ml-1 animate-pulse"></span>
              </div>
              <div className="flex gap-4 items-center pl-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-label text-tertiary uppercase tracking-widest animate-pulse">Streaming Response...</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Input Controls */}
        <div className="p-6 bg-surface-container-low border-t border-neutral-800/15">
          <div className="relative group">
            <textarea 
              className="w-full bg-surface-container-lowest border border-neutral-800/20 rounded-xl px-4 py-4 pr-32 text-sm focus:ring-1 focus:ring-primary focus:border-primary resize-none transition-all placeholder:text-neutral-700" 
              placeholder="Type a message to validate parameters..." 
              rows={1}
            ></textarea>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
              <button className="flex items-center gap-2 px-4 py-2 bg-primary-container text-on-primary-container rounded-lg text-xs font-semibold hover:shadow-[0_0_15px_rgba(174,197,255,0.3)] transition-all active:scale-95">
                SEND
                <span className="material-symbols-outlined text-sm">send</span>
              </button>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-[10px] font-label text-neutral-500 uppercase tracking-widest px-1">
            <div className="flex gap-6">
              <span>Session: active</span>
              <span className="text-tertiary">SSE: Connected</span>
              <span>Stream: 1.2kb/s</span>
            </div>
            <div className="flex gap-4">
              <span className="hover:text-primary cursor-pointer transition-colors">Clear Chat</span>
              <span className="hover:text-primary cursor-pointer transition-colors">Export Log</span>
            </div>
          </div>
        </div>
      </section>

      {/* Right Column: Config & Debug */}
      <section className="w-96 flex flex-col gap-6">
        {/* Parameter Config Card */}
        <div className="bg-surface border border-neutral-800/15 rounded-xl p-6 shadow-xl">
          <div className="flex items-center gap-2 mb-6">
            <span className="material-symbols-outlined text-primary text-lg">tune</span>
            <h3 className="text-xs font-label font-bold uppercase tracking-widest">Inference Parameters</h3>
          </div>
          
          <div className="space-y-6">
            {/* Model Dropdown */}
            <div className="space-y-2">
              <label className="text-[10px] font-label text-neutral-500 uppercase tracking-wider">Target Model</label>
              <div className="relative">
                <select className="w-full bg-surface-container-lowest border border-neutral-800/20 rounded-lg px-3 py-2 text-xs appearance-none focus:ring-1 focus:ring-primary text-on-surface">
                  <option>claude-3-opus-20240229</option>
                  <option>gpt-4-turbo-preview</option>
                  <option>mistral-large-latest</option>
                </select>
                <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-neutral-600 pointer-events-none">expand_more</span>
              </div>
            </div>

            {/* Search Toggle */}
            <div className="flex items-center justify-between py-2 border-y border-neutral-800/10">
              <div>
                <p className="text-[10px] font-label text-neutral-400 uppercase tracking-wider">Web Search</p>
                <p className="text-[9px] text-neutral-600">AUGMENT WITH EXTERNAL DATA</p>
              </div>
              <div className="w-10 h-5 bg-tertiary/20 rounded-full relative cursor-pointer border border-tertiary/30">
                <div className="absolute right-1 top-1 w-3 h-3 bg-tertiary rounded-full shadow-[0_0_8px_rgba(115,216,199,0.5)]"></div>
              </div>
            </div>

            {/* Sliders */}
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-label uppercase">
                  <span className="text-neutral-500">Temperature</span>
                  <span className="text-primary">0.7</span>
                </div>
                <div className="h-1 bg-surface-container-highest rounded-full overflow-hidden">
                  <div className="w-[70%] h-full bg-primary shadow-[0_0_10px_rgba(180,197,255,0.4)]"></div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-label uppercase">
                  <span className="text-neutral-500">Top P</span>
                  <span className="text-primary">0.95</span>
                </div>
                <div className="h-1 bg-surface-container-highest rounded-full overflow-hidden">
                  <div className="w-[95%] h-full bg-primary shadow-[0_0_10px_rgba(180,197,255,0.4)]"></div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-label uppercase">
                  <span className="text-neutral-500">Max Tokens</span>
                  <span className="text-primary">4096</span>
                </div>
                <div className="h-1 bg-surface-container-highest rounded-full overflow-hidden">
                  <div className="w-[60%] h-full bg-primary shadow-[0_0_10px_rgba(180,197,255,0.4)]"></div>
                </div>
              </div>
            </div>

            {/* System Prompt */}
            <div className="space-y-2">
              <label className="text-[10px] font-label text-neutral-500 uppercase tracking-wider">System Prompt Override</label>
              <textarea 
                className="w-full bg-surface-container-lowest border border-neutral-800/20 rounded-lg p-3 text-xs font-mono leading-tight focus:ring-1 focus:ring-primary placeholder:text-neutral-800 text-on-surface" 
                placeholder="Set global assistant behavior..." 
                rows={3}
              ></textarea>
            </div>
          </div>
        </div>

        {/* Debug & Stats Bento */}
        <div className="flex-1 grid grid-rows-2 gap-4">
          {/* Usage Summary */}
          <div className="bg-surface-container border border-neutral-800/10 rounded-xl p-5 flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-label text-neutral-500 uppercase tracking-widest">Usage Metrics</span>
              <span className="material-symbols-outlined text-neutral-600 text-sm">monitoring</span>
            </div>
            <div className="space-y-4">
              <div className="flex items-end gap-2">
                <span className="text-2xl font-bold tracking-tighter">0.024</span>
                <span className="text-[10px] font-label text-neutral-500 pb-1">USD TOTAL</span>
              </div>
              <div className="flex justify-between items-center text-[10px] font-mono">
                <span className="text-neutral-500">INPUT: 1.2k</span>
                <span className="text-neutral-500">OUTPUT: 4.8k</span>
              </div>
            </div>
          </div>

          {/* Raw JSON Toggle/Preview */}
          <div className="bg-surface-container border border-neutral-800/10 rounded-xl p-5 overflow-hidden flex flex-col">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-label text-neutral-500 uppercase tracking-widest">Protocol Debug</span>
              <div className="flex gap-2">
                <button className="bg-surface-bright p-1 rounded hover:text-primary transition-colors">
                  <span className="material-symbols-outlined text-xs">terminal</span>
                </button>
                <button className="bg-surface-bright p-1 rounded hover:text-primary transition-colors">
                  <span className="material-symbols-outlined text-xs">content_copy</span>
                </button>
              </div>
            </div>
            <div className="flex-1 bg-surface-container-lowest rounded border border-neutral-800/50 p-3 font-mono text-[9px] text-primary/80 overflow-y-auto leading-relaxed">
              <span className="text-neutral-600">// LAST_RAW_RESPONSE</span><br/>
              {`{
  "id": "chatcmpl-923",
  "object": "chat.completion.chunk",
  "created": 1712345678,
  "model": "claude-3-opus",
  "choices": [{
    "delta": { "content": "utilizes" },
    "finish_reason": null
  }]
}`}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
