export default function RecipesAndDocs() {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <section className="flex justify-between items-end">
        <div>
          <span className="font-label text-xs text-primary/70 tracking-[0.2em] uppercase">Integration Guides</span>
          <h2 className="text-3xl font-headline font-semibold tracking-tight mt-1">Recipes & Docs</h2>
        </div>
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 text-sm">search</span>
          <input 
            type="text" 
            placeholder="Search documentation..." 
            className="w-64 bg-surface-container border border-outline-variant/20 text-xs font-mono pl-9 pr-4 py-2 rounded focus:ring-1 focus:ring-primary text-on-surface placeholder:text-neutral-600"
          />
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Sidebar Navigation */}
        <div className="col-span-1 space-y-6">
          <div>
            <h4 className="text-[10px] font-label uppercase tracking-widest text-neutral-500 mb-3">Getting Started</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="text-primary font-medium">Quickstart Guide</a></li>
              <li><a href="#" className="text-neutral-400 hover:text-neutral-200 transition-colors">Authentication</a></li>
              <li><a href="#" className="text-neutral-400 hover:text-neutral-200 transition-colors">Error Handling</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-[10px] font-label uppercase tracking-widest text-neutral-500 mb-3">Core Concepts</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="text-neutral-400 hover:text-neutral-200 transition-colors">Model Routing</a></li>
              <li><a href="#" className="text-neutral-400 hover:text-neutral-200 transition-colors">Streaming (SSE)</a></li>
              <li><a href="#" className="text-neutral-400 hover:text-neutral-200 transition-colors">Batch Processing</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-[10px] font-label uppercase tracking-widest text-neutral-500 mb-3">SDKs</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="text-neutral-400 hover:text-neutral-200 transition-colors">Node.js / TypeScript</a></li>
              <li><a href="#" className="text-neutral-400 hover:text-neutral-200 transition-colors">Python</a></li>
              <li><a href="#" className="text-neutral-400 hover:text-neutral-200 transition-colors">Go</a></li>
            </ul>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="col-span-3 space-y-8">
          <div className="bg-surface p-8 rounded-xl border border-outline-variant/10">
            <h3 className="text-2xl font-headline font-semibold mb-4">Quickstart Guide</h3>
            <p className="text-neutral-400 text-sm leading-relaxed mb-6">
              The Kinetic AI Gateway provides a unified API to access multiple LLM providers (OpenAI, Anthropic, Google) with built-in routing, caching, and telemetry.
            </p>

            <h4 className="text-sm font-label uppercase tracking-widest font-bold mb-3">1. Install the SDK</h4>
            <div className="bg-[#0d0d0d] rounded-lg border border-outline-variant/20 p-4 mb-6 relative group">
              <button className="absolute right-2 top-2 material-symbols-outlined text-sm text-neutral-500 hover:text-primary transition-colors opacity-0 group-hover:opacity-100">content_copy</button>
              <code className="font-mono text-xs text-primary">npm install @kinetic-lab/gateway-sdk</code>
            </div>

            <h4 className="text-sm font-label uppercase tracking-widest font-bold mb-3">2. Initialize the Client</h4>
            <div className="bg-[#0d0d0d] rounded-lg border border-outline-variant/20 p-4 mb-6 relative group overflow-x-auto">
              <button className="absolute right-2 top-2 material-symbols-outlined text-sm text-neutral-500 hover:text-primary transition-colors opacity-0 group-hover:opacity-100">content_copy</button>
              <pre className="font-mono text-xs leading-relaxed text-neutral-300">
<span className="text-purple-400">import</span> {`{ KineticGateway }`} <span className="text-purple-400">from</span> <span className="text-tertiary">'@kinetic-lab/gateway-sdk'</span>;

<span className="text-purple-400">const</span> gateway = <span className="text-purple-400">new</span> KineticGateway({`{`}
  apiKey: process.env.KINETIC_API_KEY,
  environment: <span className="text-tertiary">'production'</span>
{`}`});
              </pre>
            </div>

            <h4 className="text-sm font-label uppercase tracking-widest font-bold mb-3">3. Make a Request</h4>
            <div className="bg-[#0d0d0d] rounded-lg border border-outline-variant/20 p-4 relative group overflow-x-auto">
              <button className="absolute right-2 top-2 material-symbols-outlined text-sm text-neutral-500 hover:text-primary transition-colors opacity-0 group-hover:opacity-100">content_copy</button>
              <pre className="font-mono text-xs leading-relaxed text-neutral-300">
<span className="text-purple-400">const</span> response = <span className="text-purple-400">await</span> gateway.chat.completions.create({`{`}
  model: <span className="text-tertiary">'claude-3-opus'</span>, <span className="text-neutral-500">// Gateway handles provider routing</span>
  messages: [
    {`{`} role: <span className="text-tertiary">'user'</span>, content: <span className="text-tertiary">'Explain quantum computing'</span> {`}`}
  ],
  stream: <span className="text-purple-400">true</span>
{`}`});

<span className="text-purple-400">for await</span> (<span className="text-purple-400">const</span> chunk <span className="text-purple-400">of</span> response) {`{`}
  process.stdout.write(chunk.choices[0]?.delta?.content || <span className="text-tertiary">''</span>);
{`}`}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
