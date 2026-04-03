'use client';

import { useState } from 'react';
import { LayoutDashboard, Building2, Wallet, MessageCircle, Zap, ChevronRight } from 'lucide-react';

import Dashboard        from '../components/Dashboard';
import ChatInterface    from '../components/ChatInterface';
import FinanceDashboard from '../components/FinanceDashboard';
import PropertiesView   from '../components/PropertiesView';

type Tab = 'home' | 'properties' | 'money' | 'chat';

const TABS: { id: Tab; icon: typeof LayoutDashboard; label: string; desc: string }[] = [
  { id: 'home',       icon: LayoutDashboard, label: 'Dashboard',  desc: 'Overview'     },
  { id: 'properties', icon: Building2,       label: 'Properties', desc: '2 active'     },
  { id: 'money',      icon: Wallet,          label: 'Finance',    desc: '$1,635 due'   },
  { id: 'chat',       icon: MessageCircle,   label: 'Brain',      desc: 'AI assistant' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('home');

  const handleCommand = () => setTab('chat');

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0A0A0A]">

      {/* ── Desktop Sidebar ───────────────────────────────────────────── */}
      <aside className="hidden md:flex flex-col w-60 shrink-0 border-r border-white/[0.06] h-full bg-[#0D0D0D]">

        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-6 border-b border-white/[0.06]">
          <div className="w-9 h-9 rounded-xl bg-purple-500 flex items-center justify-center shrink-0 shadow-purple">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-white leading-tight">Property Brain</p>
            <p className="text-[11px] text-white/30 font-medium">Austin, TX · 2 units</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-5 space-y-1">
          {TABS.map((t) => {
            const Icon   = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`group w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-200 ${
                  active
                    ? 'bg-purple-500/10 border border-purple-500/20'
                    : 'border border-transparent hover:bg-white/[0.04]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${active ? 'text-purple-400' : 'text-white/30 group-hover:text-white/60'}`}
                  strokeWidth={active ? 2.5 : 2}
                />
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold leading-tight ${active ? 'text-white' : 'text-white/50 group-hover:text-white/80'}`}>
                    {t.label}
                  </p>
                  <p className="text-[10px] text-white/25 leading-tight mt-0.5">{t.desc}</p>
                </div>
                {active && <ChevronRight className="w-3 h-3 text-purple-400 shrink-0" />}
              </button>
            );
          })}
        </nav>

        {/* Divider + label */}
        <div className="px-5 py-3 border-t border-white/[0.06]">
          <p className="text-[10px] font-semibold text-white/20 uppercase tracking-widest mb-3">Owner</p>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center text-white text-xs font-bold shrink-0">
              M
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white/80 truncate">Max</p>
              <p className="text-[10px] text-white/30 truncate">Property Owner</p>
            </div>
            <div className="ml-auto w-2 h-2 rounded-full bg-emerald-400 shrink-0 pulse-glow" />
          </div>
        </div>
      </aside>

      {/* ── Main Content ──────────────────────────────────────────────── */}
      <div className="flex flex-col flex-1 overflow-hidden min-w-0">
        <main className="flex-1 overflow-hidden">
          <div className={`h-full ${tab === 'home'       ? 'block' : 'hidden'}`}><Dashboard onCommand={handleCommand} /></div>
          <div className={`h-full ${tab === 'properties' ? 'block' : 'hidden'}`}><PropertiesView /></div>
          <div className={`h-full ${tab === 'money'      ? 'block' : 'hidden'}`}><FinanceDashboard /></div>
          <div className={`h-full ${tab === 'chat'       ? 'block' : 'hidden'}`}><ChatInterface /></div>
        </main>

        {/* Mobile bottom nav */}
        <nav className="md:hidden border-t border-white/[0.06] bg-[#0D0D0D] shrink-0 safe-bottom">
          <div className="flex">
            {TABS.map((t) => {
              const Icon   = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex-1 flex flex-col items-center gap-1 py-3 min-h-[56px] transition-colors ${
                    active ? 'text-purple-400' : 'text-white/30'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.5 : 2} />
                  <span className="text-[10px] font-semibold">{t.label}</span>
                  <span className={`block w-4 h-0.5 rounded-full transition-all ${active ? 'bg-purple-500' : 'opacity-0'}`} />
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
