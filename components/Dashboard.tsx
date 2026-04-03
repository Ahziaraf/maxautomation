'use client';

import { useEffect, useState } from 'react';
import {
  TrendingUp, Wrench, Receipt,
  Hammer, DollarSign, UserCheck,
  CheckCircle2, ChevronRight,
  MapPin, Bell, ArrowUpRight,
} from 'lucide-react';
import CommandBar from './CommandBar';

// ─── Data ────────────────────────────────────────────────────────────────────

const STATUS_CARDS = [
  {
    label:   'Rent Collected',
    value:   '$3,200',
    sub:     '100% collected · April 2025',
    icon:    TrendingUp,
    color:   'text-emerald-400',
    iconBg:  'bg-emerald-400/10 border-emerald-400/20',
    trend:   '+$200 vs March',
    trendUp: true,
  },
  {
    label:   'Active Repairs',
    value:   '2',
    sub:     '1 scheduled · 1 in progress',
    icon:    Wrench,
    color:   'text-amber-400',
    iconBg:  'bg-amber-400/10 border-amber-400/20',
    trend:   'Avg 1.4 day resolution',
    trendUp: null,
  },
  {
    label:   'Upcoming Taxes',
    value:   '$1,635',
    sub:     'Due within 12 days',
    icon:    Receipt,
    color:   'text-rose-400',
    iconBg:  'bg-rose-400/10 border-rose-400/20',
    trend:   'Earliest in 3 days',
    trendUp: false,
  },
];

const ACTIVITY = [
  { id: 'a1', icon: Hammer,       color: 'text-blue-400',    bg: 'bg-blue-400/10',    title: 'Plumber assigned to Unit 1A',       sub: "Mike's Plumbing · Kitchen sink leak",              time: '12 min ago' },
  { id: 'a2', icon: DollarSign,   color: 'text-emerald-400', bg: 'bg-emerald-400/10', title: 'Alex Rivera paid rent',             sub: '$1,200 received · 123 Maple St, Unit 1A',         time: '2 hr ago'   },
  { id: 'a3', icon: Receipt,      color: 'text-amber-400',   bg: 'bg-amber-400/10',   title: 'HOA fee due in 5 days',             sub: '$350.00 · Monthly HOA — 123 Maple Street',        time: '4 hr ago'   },
  { id: 'a4', icon: UserCheck,    color: 'text-purple-400',  bg: 'bg-purple-400/10',  title: 'New tenant inquiry received',       sub: 'Prospective tenant for 456 Oak Ave — screening',  time: 'Yesterday'  },
  { id: 'a5', icon: CheckCircle2, color: 'text-white/30',    bg: 'bg-white/[0.05]',   title: 'Property Tax Q1 marked paid',       sub: '$1,200 · 123 Maple St — logged to Finance',       time: '2 days ago' },
];

const PROPERTIES = [
  { id: 'p1', name: '123 Maple Street', unit: 'Unit 1A', city: 'Austin, TX 78701', tenant: 'Alex Rivera', rent: '$1,200/mo', status: 'Occupied' },
  { id: 'p2', name: '456 Oak Avenue',   unit: 'Unit 2B', city: 'Austin, TX 78702', tenant: 'Sam Torres',  rent: '$2,000/mo', status: 'Occupied' },
];

// ─── Animated counter ────────────────────────────────────────────────────────

function useCountUp(target: string, duration = 1000) {
  const [display, setDisplay] = useState('0');
  useEffect(() => {
    const num = parseFloat(target.replace(/[^0-9.]/g, ''));
    if (isNaN(num)) { setDisplay(target); return; }
    const prefix = target.startsWith('$') ? '$' : '';
    const suffix = target.includes('k') ? 'k' : '';
    const steps  = 40;
    const step   = num / steps;
    let   current = 0;
    const timer = setInterval(() => {
      current += step;
      if (current >= num) { setDisplay(target); clearInterval(timer); }
      else setDisplay(prefix + (num > 100 ? Math.round(current).toLocaleString() : current.toFixed(1)) + suffix);
    }, duration / steps);
    return () => clearInterval(timer);
  }, [target, duration]);
  return display;
}

// ─── Status card ─────────────────────────────────────────────────────────────

function StatCard({ card, index }: { card: typeof STATUS_CARDS[0]; index: number }) {
  const [visible, setVisible] = useState(false);
  const count = useCountUp(card.value, 900);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), index * 80);
    return () => clearTimeout(t);
  }, [index]);

  const Icon = card.icon;
  return (
    <div
      className="glass glow-border rounded-2xl p-5 transition-all duration-500"
      style={{ opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(16px)' }}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${card.iconBg}`}>
          <Icon className={`w-4.5 h-4.5 ${card.color}`} strokeWidth={2} />
        </div>
        <ArrowUpRight className="w-4 h-4 text-white/20" />
      </div>
      <p className="text-xs font-semibold text-white/40 uppercase tracking-widest mb-1">{card.label}</p>
      <p className={`text-3xl font-bold tracking-tight tabular ${card.color}`}>{count}</p>
      <p className="text-xs text-white/30 mt-1">{card.sub}</p>
      <div className="mt-4 pt-4 border-t border-white/[0.06] flex items-center gap-1.5">
        <span className={`w-1.5 h-1.5 rounded-full ${card.trendUp === true ? 'bg-emerald-400' : card.trendUp === false ? 'bg-rose-400' : 'bg-white/20'}`} />
        <span className={`text-[11px] font-medium ${card.trendUp === true ? 'text-emerald-400' : card.trendUp === false ? 'text-rose-400' : 'text-white/30'}`}>
          {card.trend}
        </span>
      </div>
    </div>
  );
}

// ─── Main ────────────────────────────────────────────────────────────────────

export default function Dashboard({ onCommand }: { onCommand: () => void }) {
  const [headerVisible, setHeaderVisible] = useState(false);
  useEffect(() => { const t = setTimeout(() => setHeaderVisible(true), 50); return () => clearTimeout(t); }, []);

  return (
    <div className="flex flex-col h-full bg-[#0A0A0A] overflow-hidden">

      {/* ── Top bar ── */}
      <div className="flex items-center justify-between px-6 md:px-10 pt-6 pb-0 shrink-0">
        <div
          style={{ opacity: headerVisible ? 1 : 0, transform: headerVisible ? 'translateY(0)' : 'translateY(-8px)', transition: 'all 0.5s cubic-bezier(0.16,1,0.3,1)' }}
        >
          <p className="text-xs text-white/30 font-medium uppercase tracking-widest">Property Brain</p>
          <h1 className="text-2xl font-bold text-white tracking-tight mt-0.5">
            Good morning, <span className="text-gradient-purple">Max</span> 👋
          </h1>
        </div>
        <button className="relative w-9 h-9 glass rounded-xl flex items-center justify-center glow-border">
          <Bell className="w-4 h-4 text-white/50" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-purple-500 rounded-full border-2 border-[#0A0A0A]" />
        </button>
      </div>

      {/* ── Scrollable body ── */}
      <div className="flex-1 overflow-y-auto scroll-area px-6 md:px-10 py-6 space-y-8 max-w-6xl mx-auto w-full">

        {/* Command Bar */}
        <div style={{ opacity: headerVisible ? 1 : 0, transform: headerVisible ? 'translateY(0)' : 'translateY(10px)', transition: 'all 0.5s cubic-bezier(0.16,1,0.3,1) 0.1s' }}>
          <CommandBar onSubmit={onCommand} />
        </div>

        {/* Status cards */}
        <section>
          <p className="text-[11px] font-semibold text-white/25 uppercase tracking-widest mb-4">Portfolio Overview</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {STATUS_CARDS.map((card, i) => <StatCard key={card.label} card={card} index={i} />)}
          </div>
        </section>

        {/* Activity + Properties — 2 col on desktop */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">

          {/* Recent Activity */}
          <section className="md:col-span-3">
            <p className="text-[11px] font-semibold text-white/25 uppercase tracking-widest mb-4">Recent Activity</p>
            <div className="glass rounded-2xl overflow-hidden">
              {ACTIVITY.map((ev, idx) => {
                const Icon = ev.icon;
                return (
                  <div key={ev.id}>
                    <div className="flex items-center gap-3 px-5 py-4 hover:bg-white/[0.03] transition-colors">
                      <div className={`w-9 h-9 ${ev.bg} rounded-xl flex items-center justify-center shrink-0`}>
                        <Icon className={`w-4 h-4 ${ev.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-white/90 leading-tight">{ev.title}</p>
                        <p className="text-xs text-white/30 truncate mt-0.5">{ev.sub}</p>
                      </div>
                      <p className="text-[11px] text-white/25 font-medium shrink-0 tabular">{ev.time}</p>
                    </div>
                    {idx < ACTIVITY.length - 1 && <div className="border-t border-white/[0.05] mx-5" />}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Properties quick-view */}
          <section className="md:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[11px] font-semibold text-white/25 uppercase tracking-widest">Properties</p>
              <button className="text-xs text-purple-400 font-semibold hover:text-purple-300 transition-colors">View all →</button>
            </div>
            <div className="space-y-3">
              {PROPERTIES.map((p) => (
                <div key={p.id} className="glass glow-border rounded-2xl p-4 cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-white/[0.06] rounded-xl flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4 text-white/40" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white/90 truncate">{p.name}</p>
                      <p className="text-xs text-white/30">{p.unit} · {p.city}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-white/20 group-hover:text-purple-400 transition-colors shrink-0" />
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/[0.06]">
                    <span className="text-xs text-white/40">{p.tenant}</span>
                    <span className="text-xs font-bold text-emerald-400 tabular">{p.rent}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}
