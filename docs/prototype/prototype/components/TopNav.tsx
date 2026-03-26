export default function TopNav() {
  return (
    <header className="fixed top-0 right-0 left-64 h-16 z-30 bg-neutral-900 dark:bg-neutral-950 border-b border-neutral-800/15 flex justify-between items-center px-8">
      <div className="flex items-center gap-4 flex-1">
        <div className="relative w-full max-w-md">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 text-sm">search</span>
          <input 
            type="text" 
            placeholder="SEARCH ENDPOINTS..." 
            className="w-full bg-surface-container-lowest border-none text-[10px] font-label tracking-widest pl-10 pr-4 py-2 rounded focus:ring-1 focus:ring-primary text-on-surface placeholder:text-neutral-600"
          />
        </div>
      </div>
      
      <nav className="flex items-center gap-8 px-8">
        <button className="font-mono text-xs uppercase tracking-widest text-neutral-500 hover:text-blue-200 transition-colors">Last 1h</button>
        <button className="font-mono text-xs uppercase tracking-widest text-blue-300 border-b-2 border-blue-300 py-5">24h</button>
        <button className="font-mono text-xs uppercase tracking-widest text-neutral-500 hover:text-blue-200 transition-colors">7d</button>
        <button className="font-mono text-xs uppercase tracking-widest text-neutral-500 hover:text-blue-200 transition-colors">Custom</button>
      </nav>
      
      <div className="flex items-center gap-4">
        <button className="material-symbols-outlined text-neutral-400 hover:text-primary transition-colors cursor-pointer active:opacity-70">refresh</button>
        <button className="material-symbols-outlined text-neutral-400 hover:text-primary transition-colors cursor-pointer active:opacity-70">sensors</button>
        <button className="material-symbols-outlined text-neutral-400 hover:text-primary transition-colors cursor-pointer active:opacity-70">settings</button>
      </div>
    </header>
  );
}
