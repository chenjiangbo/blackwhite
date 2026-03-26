'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Image from 'next/image';

const navItems = [
  { name: 'Dashboard', icon: 'dashboard', path: '/' },
  { name: 'Chat Playground', icon: 'forum', path: '/chat' },
  { name: 'Jobs Center', icon: 'work', path: '/jobs' },
  { name: 'Requests Explorer', icon: 'search', path: '/requests' },
  { name: 'Stream Inspector', icon: 'stream', path: '/stream' },
  { name: 'Logs & Audit', icon: 'list_alt', path: '/logs' },
  { name: 'Usage & Cost', icon: 'payments', path: '/usage' },
  { name: 'Apps & API Keys', icon: 'key', path: '/keys' },
  { name: 'Providers & Models', icon: 'memory', path: '/models' },
  { name: 'Recipes & Docs', icon: 'menu_book', path: '/docs' },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="h-screen w-64 fixed left-0 top-0 z-40 bg-sidebar/88 backdrop-blur-xl flex flex-col py-6 px-4 border-r border-outline-variant/15 transition-colors duration-300">
      <div className="mb-10 px-2 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-primary-container flex items-center justify-center">
          <span className="material-symbols-outlined text-on-primary-container text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>terminal</span>
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tighter text-primary">AI Gateway</h1>
          <p className="text-[10px] font-label uppercase tracking-widest text-theme-subtle">Kinetic Obsidian Lab</p>
        </div>
      </div>
      
      <nav className="flex-1 space-y-1 overflow-y-auto pr-2">
        {navItems.map((item) => {
          const isActive = pathname === item.path;
          return (
            <Link
              key={item.name}
              href={item.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 scale-98 active:scale-95 ${
                isActive 
                  ? 'text-primary bg-surface-container-high font-semibold shadow-[inset_0_0_0_1px_rgba(15,98,254,0.12)]'
                  : 'text-theme-subtle hover:bg-surface-container-low hover:text-on-surface font-medium'
              }`}
            >
              <span className="material-symbols-outlined text-lg" style={isActive ? { fontVariationSettings: "'FILL' 1" } : {}}>{item.icon}</span>
              <span className="font-headline text-sm tracking-tight">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto pt-6 border-t border-outline-variant/20">
        <div className="flex items-center gap-3 px-2">
          <div className="w-10 h-10 rounded-full border-2 border-primary-container overflow-hidden relative">
            <Image 
              src="https://picsum.photos/seed/avatar/100/100" 
              alt="Developer Profile" 
              fill
              sizes="40px"
              className="object-cover"
            />
          </div>
          <div className="overflow-hidden flex-1">
            <p className="text-xs font-semibold text-on-surface truncate">Kinetic Admin</p>
            <p className="text-[10px] text-theme-subtle truncate font-label uppercase">obsidian-lab-01</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
