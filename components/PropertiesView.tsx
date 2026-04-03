'use client';

import { useState, useEffect } from 'react';
import {
  MapPin, User, DollarSign, Wrench,
  ChevronRight, Phone, Mail, Calendar,
  CheckCircle2, Clock, AlertCircle, ArrowUpRight,
} from 'lucide-react';

const PROPERTIES = [
  {
    id: 'p1',
    address: '123 Maple Street',
    unit: 'Unit 1A',
    city: 'Austin, TX 78701',
    status: 'Occupied',
    rent: 1200,
    rentStatus: 'paid',
    tenant: { name: 'Alex Rivera', email: 'alex@tenant.com', phone: '(555) 111-2222', leaseStart: 'Jan 1, 2025', leaseEnd: 'Dec 31, 2025' },
    tickets: [{ id: 'TKT-DEMO01', title: 'Kitchen Sink Leak', status: 'scheduled', priority: 'high', date: 'Tomorrow, 2–4 PM' }],
    bills: [{ label: 'HOA Fee', amount: 350, dueIn: 5 }, { label: 'Municipal Fee', amount: 85, dueIn: 3 }],
    tag: 'All Good',
    tagColor: 'badge-green',
  },
  {
    id: 'p2',
    address: '456 Oak Avenue',
    unit: 'Unit 2B',
    city: 'Austin, TX 78702',
    status: 'Occupied',
    rent: 2000,
    rentStatus: 'pending',
    tenant: { name: 'Sam Torres', email: 'sam@tenant.com', phone: '(555) 333-4444', leaseStart: 'Mar 1, 2025', leaseEnd: 'Feb 28, 2026' },
    tickets: [{ id: 'TKT-DEMO02', title: 'Bathroom Light Flickering', status: 'in_progress', priority: 'medium', date: 'Thu, 9 AM' }],
    bills: [{ label: 'Property Tax Q2', amount: 1200, dueIn: 12 }],
    tag: 'Rent Pending',
    tagColor: 'badge-amber',
  },
];

const RENT_STATUS_CFG = {
  paid:    { label: 'Rent Paid',    icon: CheckCircle2, color: 'text-emerald-400' },
  pending: { label: 'Rent Pending', icon: Clock,        color: 'text-amber-400'   },
  overdue: { label: 'Rent Overdue', icon: AlertCircle,  color: 'text-rose-400'    },
};

const TICKET_STATUS_CFG = {
  scheduled:   { label: 'Scheduled',   dot: 'bg-blue-400'    },
  in_progress: { label: 'In Progress', dot: 'bg-amber-400'   },
  open:        { label: 'Open',        dot: 'bg-rose-400'    },
  closed:      { label: 'Closed',      dot: 'bg-white/20'    },
};

const PRIORITY_COLOR = {
  high:   'badge-rose',
  medium: 'badge-amber',
  low:    'badge-slate',
  urgent: 'badge-rose',
};

// ─── Property Case Card ───────────────────────────────────────────────────────

function PropertyCard({ property, index }: { property: typeof PROPERTIES[0]; index: number }) {
  const [expanded, setExpanded]   = useState(false);
  const [visible, setVisible]     = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), index * 100 + 50);
    return () => clearTimeout(t);
  }, [index]);

  const rent    = RENT_STATUS_CFG[property.rentStatus as keyof typeof RENT_STATUS_CFG];
  const RentIcon = rent.icon;

  return (
    <div
      className="glass glow-border rounded-2xl overflow-hidden transition-all duration-500"
      style={{ opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(20px)' }}
    >
      {/* ── Card header (always visible) ── */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full text-left p-6 hover:bg-white/[0.02] transition-colors group"
      >
        <div className="flex items-start justify-between gap-4">
          {/* Left */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${property.tagColor}`}>
                {property.tag}
              </span>
              <span className="text-[11px] text-white/25">{property.unit}</span>
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">{property.address}</h2>
            <p className="text-sm text-white/35 mt-0.5 flex items-center gap-1.5">
              <MapPin className="w-3 h-3" /> {property.city}
            </p>
          </div>

          {/* Right — rent amount */}
          <div className="text-right shrink-0">
            <p className="text-2xl font-bold text-emerald-400 tabular">${property.rent.toLocaleString()}</p>
            <p className="text-xs text-white/25">per month</p>
            <div className={`flex items-center justify-end gap-1.5 mt-1.5 ${rent.color}`}>
              <RentIcon className="w-3 h-3" />
              <span className="text-[11px] font-semibold">{rent.label}</span>
            </div>
          </div>
        </div>

        {/* Stat pills */}
        <div className="flex items-center gap-3 mt-4 pt-4 border-t border-white/[0.06]">
          <div className="flex items-center gap-1.5 text-xs text-white/40">
            <User className="w-3.5 h-3.5" />
            <span>{property.tenant.name}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-white/40">
            <Wrench className="w-3.5 h-3.5" />
            <span>{property.tickets.length} repair{property.tickets.length !== 1 ? 's' : ''}</span>
          </div>
          <div className="ml-auto flex items-center gap-1.5 text-xs text-purple-400 group-hover:text-purple-300 transition-colors">
            <span>{expanded ? 'Collapse' : 'Expand'}</span>
            <ChevronRight className={`w-3.5 h-3.5 transition-transform duration-200 ${expanded ? 'rotate-90' : ''}`} />
          </div>
        </div>
      </button>

      {/* ── Expanded details ── */}
      {expanded && (
        <div className="border-t border-white/[0.06]">

          {/* Tenant */}
          <div className="px-6 py-5 space-y-4">
            <p className="text-[10px] font-semibold text-white/25 uppercase tracking-widest">Tenant Details</p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300 font-bold text-sm shrink-0">
                {property.tenant.name.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-semibold text-white/90">{property.tenant.name}</p>
                <p className="text-xs text-white/30">Lease: {property.tenant.leaseStart} → {property.tenant.leaseEnd}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <a href={`mailto:${property.tenant.email}`} className="flex items-center gap-2 text-xs text-white/40 hover:text-white/70 glass rounded-xl px-3 py-2 transition-colors">
                <Mail className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{property.tenant.email}</span>
              </a>
              <a href={`tel:${property.tenant.phone}`} className="flex items-center gap-2 text-xs text-white/40 hover:text-white/70 glass rounded-xl px-3 py-2 transition-colors">
                <Phone className="w-3.5 h-3.5 shrink-0" /> {property.tenant.phone}
              </a>
            </div>
          </div>

          <div className="border-t border-white/[0.06]" />

          {/* Repairs */}
          <div className="px-6 py-5 space-y-3">
            <p className="text-[10px] font-semibold text-white/25 uppercase tracking-widest">Active Repairs ({property.tickets.length})</p>
            {property.tickets.map((t) => {
              const ts = TICKET_STATUS_CFG[t.status as keyof typeof TICKET_STATUS_CFG];
              return (
                <div key={t.id} className="flex items-center gap-3 bg-white/[0.03] rounded-xl px-4 py-3">
                  <Wrench className="w-4 h-4 text-white/30 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white/80 truncate">{t.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${PRIORITY_COLOR[t.priority as keyof typeof PRIORITY_COLOR]}`}>{t.priority}</span>
                      <span className="flex items-center gap-1 text-[11px] text-white/30">
                        <span className={`w-1.5 h-1.5 rounded-full ${ts.dot}`} /> {ts.label}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[11px] text-white/25 font-mono">{t.id}</p>
                    <p className="text-[11px] text-white/30 mt-0.5">{t.date}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-white/[0.06]" />

          {/* Bills */}
          <div className="px-6 py-5 space-y-3">
            <p className="text-[10px] font-semibold text-white/25 uppercase tracking-widest">Upcoming Bills</p>
            {property.bills.map((b) => (
              <div key={b.label} className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-white/50">
                  <Calendar className="w-3.5 h-3.5 text-white/25" /> {b.label}
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-medium ${b.dueIn <= 5 ? 'text-rose-400' : 'text-white/30'}`}>
                    {b.dueIn <= 5 ? `⚠️ ${b.dueIn}d` : `${b.dueIn}d`}
                  </span>
                  <span className="text-sm font-bold text-white/70 tabular">${b.amount}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="border-t border-white/[0.06] px-6 py-4 flex gap-2 bg-white/[0.02]">
            <button className="flex-1 flex items-center justify-center gap-1.5 py-2.5 glass text-white/50 hover:text-white/80 text-xs font-semibold rounded-xl transition-all">
              <DollarSign className="w-3.5 h-3.5" /> Collect Rent
            </button>
            <button className="flex-1 flex items-center justify-center gap-1.5 py-2.5 glass text-white/50 hover:text-white/80 text-xs font-semibold rounded-xl transition-all">
              <Wrench className="w-3.5 h-3.5" /> New Repair
            </button>
            <button className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-purple-500 text-white text-xs font-semibold rounded-xl btn-purple">
              <ArrowUpRight className="w-3.5 h-3.5" /> Message
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main ────────────────────────────────────────────────────────────────────

export default function PropertiesView() {
  const totalRent   = PROPERTIES.reduce((s, p) => s + p.rent, 0);
  const openTickets = PROPERTIES.flatMap((p) => p.tickets).length;
  const pending     = PROPERTIES.filter((p) => p.rentStatus !== 'paid').length;

  return (
    <div className="flex flex-col h-full bg-[#0A0A0A] overflow-hidden">

      {/* Header */}
      <div className="px-6 md:px-10 pt-6 pb-4 shrink-0 max-w-6xl mx-auto w-full">
        <p className="text-[11px] font-semibold text-white/25 uppercase tracking-widest">Portfolio</p>
        <h1 className="text-3xl font-bold text-white tracking-tight mt-1">Properties</h1>

        {/* KPI pills */}
        <div className="flex flex-wrap gap-3 mt-5">
          <div className="glass rounded-xl px-4 py-2 flex items-center gap-2">
            <span className="text-xs text-white/30">Monthly Income</span>
            <span className="text-sm font-bold text-emerald-400 tabular">${totalRent.toLocaleString()}/mo</span>
          </div>
          <div className="glass rounded-xl px-4 py-2 flex items-center gap-2">
            <span className="text-xs text-white/30">Open Repairs</span>
            <span className="text-sm font-bold text-amber-400">{openTickets}</span>
          </div>
          {pending > 0 && (
            <div className="badge-amber rounded-xl px-4 py-2 flex items-center gap-2">
              <span className="text-xs font-semibold">⚠️ {pending} rent payment{pending > 1 ? 's' : ''} pending</span>
            </div>
          )}
        </div>
      </div>

      {/* Cards */}
      <div className="flex-1 overflow-y-auto scroll-area px-6 md:px-10 pb-8 max-w-6xl mx-auto w-full space-y-5">
        {PROPERTIES.map((p, i) => <PropertyCard key={p.id} property={p} index={i} />)}
      </div>
    </div>
  );
}
