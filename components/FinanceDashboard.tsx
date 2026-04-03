'use client';

import { useState, useEffect } from 'react';
import { TrendingDown, CheckCircle2, Clock, AlertCircle, CreditCard, ArrowUpRight } from 'lucide-react';

type BillStatus = 'overdue' | 'due_soon' | 'pending' | 'paid';

interface Bill {
  id:          string;
  type:        string;
  description: string;
  amount:      number;
  due_date:    string;
  status:      BillStatus;
}

const today   = new Date();
const addDays = (n: number) => { const d = new Date(today); d.setDate(d.getDate() + n); return d.toISOString().split('T')[0]; };

const INITIAL_BILLS: Bill[] = [
  { id: 'b1', type: 'Municipal Fee', description: 'City Waste Management',      amount:   85.00, due_date: addDays(3),  status: 'due_soon' },
  { id: 'b2', type: 'HOA',           description: 'Monthly HOA Fee',             amount:  350.00, due_date: addDays(5),  status: 'due_soon' },
  { id: 'b3', type: 'Property Tax',  description: 'Q2 Property Tax Installment', amount: 1200.00, due_date: addDays(12), status: 'pending'  },
  { id: 'b4', type: 'Insurance',     description: 'Annual Landlord Insurance',   amount:  780.00, due_date: addDays(28), status: 'pending'  },
  { id: 'b5', type: 'HOA',           description: 'Last Month HOA (March)',      amount:  350.00, due_date: addDays(-5), status: 'paid'     },
];

const TYPE_ICONS: Record<string, string> = {
  'HOA':          '🏘️',
  'Property Tax': '🏛️',
  'Municipal Fee':'🏙️',
  'Insurance':    '🛡️',
  'Utility':      '⚡',
};

const STATUS_CFG: Record<BillStatus, { label: string; icon: typeof CheckCircle2; textColor: string; badgeClass: string }> = {
  paid:     { label: 'Paid',      icon: CheckCircle2,  textColor: 'text-emerald-400', badgeClass: 'badge-green'  },
  due_soon: { label: 'Due Soon',  icon: Clock,         textColor: 'text-amber-400',   badgeClass: 'badge-amber'  },
  overdue:  { label: 'Overdue',   icon: AlertCircle,   textColor: 'text-rose-400',    badgeClass: 'badge-rose'   },
  pending:  { label: 'Upcoming',  icon: TrendingDown,  textColor: 'text-white/40',    badgeClass: 'badge-slate'  },
};

function formatDate(iso: string) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function daysUntil(iso: string) {
  return Math.round((new Date(iso + 'T00:00:00').getTime() - new Date().setHours(0,0,0,0)) / 86_400_000);
}

// ─── Bill Card ────────────────────────────────────────────────────────────────

function BillCard({ bill, onPay, index }: { bill: Bill; onPay: (id: string) => void; index: number }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => { const t = setTimeout(() => setVisible(true), index * 70 + 80); return () => clearTimeout(t); }, [index]);

  const cfg    = STATUS_CFG[bill.status];
  const Icon   = cfg.icon;
  const days   = daysUntil(bill.due_date);
  const isPaid = bill.status === 'paid';

  return (
    <div
      className="glass glow-border rounded-2xl p-5 transition-all duration-500"
      style={{ opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(16px)' }}
    >
      <div className="flex items-start gap-4">
        {/* Emoji icon */}
        <div className="w-11 h-11 bg-white/[0.05] border border-white/[0.08] rounded-xl flex items-center justify-center text-xl shrink-0">
          {TYPE_ICONS[bill.type] ?? '📄'}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-bold text-white/90">{bill.type}</p>
            <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${cfg.badgeClass}`}>
              <Icon className="w-2.5 h-2.5" />
              {cfg.label}
            </span>
          </div>
          <p className="text-xs text-white/30 mt-0.5">{bill.description}</p>
          <div className="flex items-baseline gap-3 mt-2">
            <p className="text-xl font-bold text-white tabular">${bill.amount.toFixed(2)}</p>
            <p className={`text-xs font-medium ${isPaid ? 'text-white/25' : days < 0 ? 'text-rose-400' : days <= 5 ? 'text-amber-400' : 'text-white/30'}`}>
              {isPaid
                ? `Paid ${formatDate(bill.due_date)}`
                : days < 0
                ? `${Math.abs(days)} days overdue`
                : days === 0
                ? 'Due today!'
                : `Due in ${days}d · ${formatDate(bill.due_date)}`}
            </p>
          </div>
        </div>
      </div>

      {!isPaid && (
        <button
          onClick={() => onPay(bill.id)}
          className={`mt-4 w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all active:scale-[.98] ${
            bill.status === 'due_soon' || bill.status === 'overdue'
              ? 'bg-purple-500 text-white btn-purple'
              : 'glass text-white/50 hover:text-white/80 border border-white/[0.08]'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          {bill.status === 'overdue' ? 'Pay Now — Overdue' : 'Pay Bill'}
        </button>
      )}
    </div>
  );
}

// ─── Main ────────────────────────────────────────────────────────────────────

export default function FinanceDashboard() {
  const [bills, setBills]   = useState<Bill[]>(INITIAL_BILLS);
  const [toast, setToast]   = useState(false);

  const dueSoon   = bills.filter((b) => b.status === 'due_soon' || b.status === 'overdue');
  const upcoming  = bills.filter((b) => b.status === 'pending');
  const paid      = bills.filter((b) => b.status === 'paid');
  const totalDue  = dueSoon.reduce((s, b) => s + b.amount, 0);
  const totalUp   = upcoming.reduce((s, b) => s + b.amount, 0);

  const handlePay = (id: string) => {
    setBills((prev) => prev.map((b) => b.id === id ? { ...b, status: 'paid' } : b));
    setToast(true);
    setTimeout(() => setToast(false), 2800);
  };

  const sorted = [...bills].sort((a, b) => {
    const order: Record<BillStatus, number> = { overdue: 0, due_soon: 1, pending: 2, paid: 3 };
    return order[a.status] - order[b.status];
  });

  return (
    <div className="flex flex-col h-full bg-[#0A0A0A] overflow-hidden">

      {/* Header */}
      <div className="px-6 md:px-10 pt-6 pb-4 shrink-0 max-w-6xl mx-auto w-full">
        <p className="text-[11px] font-semibold text-white/25 uppercase tracking-widest">Money</p>
        <h1 className="text-3xl font-bold text-white tracking-tight mt-1">Portfolio Finance</h1>

        {/* KPI strip */}
        <div className="grid grid-cols-3 gap-3 mt-5">
          <div className="glass rounded-2xl p-4 text-center">
            <p className="text-[10px] font-semibold text-white/25 uppercase tracking-widest">Action Needed</p>
            <p className="text-2xl font-bold text-rose-400 tabular mt-1">${totalDue.toFixed(0)}</p>
            <p className="text-[11px] text-white/30 mt-0.5">{dueSoon.length} bill{dueSoon.length !== 1 ? 's' : ''}</p>
          </div>
          <div className="glass rounded-2xl p-4 text-center">
            <p className="text-[10px] font-semibold text-white/25 uppercase tracking-widest">Upcoming</p>
            <p className="text-2xl font-bold text-white/70 tabular mt-1">${totalUp.toFixed(0)}</p>
            <p className="text-[11px] text-white/30 mt-0.5">{upcoming.length} scheduled</p>
          </div>
          <div className="glass rounded-2xl p-4 text-center">
            <p className="text-[10px] font-semibold text-white/25 uppercase tracking-widest">Paid</p>
            <p className="text-2xl font-bold text-emerald-400 tabular mt-1">{paid.length}</p>
            <p className="text-[11px] text-white/30 mt-0.5">this month</p>
          </div>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="mx-6 md:mx-10 mb-3 bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-sm font-semibold py-3 px-5 rounded-2xl text-center animate-fade-in-up shrink-0">
          ✅ Payment recorded — dashboard updated
        </div>
      )}

      {/* Alert banner */}
      {dueSoon.length > 0 && !toast && (
        <div className="mx-6 md:mx-10 mb-3 glass border border-amber-500/20 text-amber-400 text-xs font-semibold py-3 px-5 rounded-2xl flex items-center gap-3 shrink-0 animate-fade-in-up">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{dueSoon.length} bill{dueSoon.length > 1 ? 's' : ''} need attention · ${totalDue.toFixed(2)} total</span>
          <ArrowUpRight className="w-4 h-4 ml-auto shrink-0" />
        </div>
      )}

      {/* Bill list */}
      <div className="flex-1 overflow-y-auto scroll-area px-6 md:px-10 pb-8 max-w-6xl mx-auto w-full space-y-3">
        {sorted.map((bill, i) => (
          <BillCard key={bill.id} bill={bill} onPay={handlePay} index={i} />
        ))}
        <p className="text-xs text-center text-white/20 py-3">
          Tip — go to 💬 Brain and say "Pay the HOA fee" to pay from chat
        </p>
      </div>
    </div>
  );
}
