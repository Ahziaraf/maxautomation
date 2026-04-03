'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Zap, Loader2 } from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

type ChatMode = 'welcome' | 'screening' | 'repair' | 'owner';
type ScreeningStep = 'ask_income' | 'ask_pets' | 'ask_move_in' | 'qualifying' | 'done';

export interface ConversationState {
  mode: ChatMode;
  screening?: { step: ScreeningStep; income?: number; hasPets?: boolean; moveIn?: string; rentAmount: number };
}

interface ChatMessage {
  id: string; role: 'user' | 'assistant'; content: string;
  variant?: 'text' | 'appointment' | 'qualified' | 'waitlisted' | 'owner_action';
  timestamp: Date; meta?: AppointmentMeta | QualifiedMeta | OwnerActionMeta;
}
interface AppointmentMeta { ticketId: string; provider: string; phone: string; date: string; time: string; }
interface QualifiedMeta   { viewingLink: string; }
interface OwnerActionMeta { label: string; amount?: number; detail?: string; }
interface StreamEvent {
  type: 'status' | 'message' | 'appointment' | 'qualified' | 'waitlisted' | 'owner_action' | 'error';
  content?: string; message?: string; nextState?: ConversationState;
  appointment?: AppointmentMeta; viewingLink?: string;
  actionResult?: { label: string; amount?: number; detail?: string };
}

// ─── Welcome options ──────────────────────────────────────────────────────────

const WELCOME_BUTTONS = [
  { label: '🔧  Report a Repair Issue',  sub: 'Tenant · log a maintenance problem',   mode: 'repair'    as ChatMode },
  { label: '🏠  I Want to Rent',         sub: 'Prospective tenant · quick screening',  mode: 'screening' as ChatMode },
  { label: '👔  Owner Dashboard',        sub: 'Pay bills, check tickets, give orders', mode: 'owner'     as ChatMode },
];

const OWNER_CHIPS = ['Pay the HOA fee', 'What bills are due?', 'Check all open tickets', 'Pay the property taxes'];

// ─── Rich result cards ────────────────────────────────────────────────────────

function AppointmentCard({ meta }: { meta: AppointmentMeta }) {
  return (
    <div className="mt-2 glass border border-emerald-500/20 rounded-2xl p-4 space-y-2.5 text-sm">
      <p className="font-bold text-emerald-400 flex items-center gap-2">
        <span className="w-5 h-5 bg-emerald-500/20 rounded-full flex items-center justify-center text-xs">✓</span>
        Appointment Booked
      </p>
      {[['🎫','Ticket',meta.ticketId,true],['👷','Provider',meta.provider,false],['📞','Phone',meta.phone,false],['📅','Date',meta.date,false],['🕐','Time',meta.time,false]].map(([icon,label,val,mono]) => (
        <div key={label as string} className="flex gap-2">
          <span>{icon}</span>
          <span className="text-white/25 w-16 shrink-0 text-xs">{label}</span>
          <span className={`text-white/80 text-xs font-medium ${mono ? 'font-mono' : ''}`}>{val as string}</span>
        </div>
      ))}
      <p className="text-[11px] text-white/25 pt-2 border-t border-white/[0.06]">Confirmation sent via email &amp; SMS</p>
    </div>
  );
}

function QualifiedCard({ meta }: { meta: QualifiedMeta }) {
  return (
    <div className="mt-2 glass border border-purple-500/20 rounded-2xl p-4 space-y-3">
      <p className="font-bold text-purple-300 text-sm">🎉 Pre-Qualified!</p>
      <p className="text-xs text-white/40">Book your viewing — it only takes 2 minutes.</p>
      <a href={meta.viewingLink} target="_blank" rel="noopener noreferrer"
        className="block w-full text-center py-3 bg-purple-500 text-white text-sm font-bold rounded-xl btn-purple">
        📅 Book a Viewing
      </a>
    </div>
  );
}

function WaitlistCard() {
  return (
    <div className="mt-2 glass border border-amber-500/20 rounded-2xl p-4 space-y-2">
      <p className="font-bold text-amber-400 text-sm">📋 Added to Waitlist</p>
      <p className="text-xs text-white/35 leading-relaxed">
        We couldn&apos;t qualify you right now, but you&apos;re on our list. We&apos;ll reach out when a unit matches your profile.
      </p>
    </div>
  );
}

function OwnerActionCard({ meta }: { meta: OwnerActionMeta }) {
  return (
    <div className="mt-2 glass border border-purple-500/20 rounded-2xl p-3 flex items-center gap-3">
      <div className="w-9 h-9 bg-purple-500/20 border border-purple-500/30 rounded-xl flex items-center justify-center text-purple-300 text-base shrink-0">⚡</div>
      <div>
        <p className="text-sm font-bold text-white/90">{meta.label}</p>
        {meta.amount && <p className="text-xs text-purple-300 font-mono mt-0.5">${meta.amount.toFixed(2)} processed</p>}
        {meta.detail && <p className="text-xs text-white/30 mt-0.5">{meta.detail}</p>}
      </div>
    </div>
  );
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1.5 py-1">
      {[0,150,300].map((d) => (
        <span key={d} className="block w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />
      ))}
    </div>
  );
}

function StatusPill({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-2 bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-medium px-3 py-1.5 rounded-full">
      <span className="relative flex h-1.5 w-1.5">
        <span className="animate-ping absolute h-full w-full rounded-full bg-purple-400 opacity-75" />
        <span className="relative h-1.5 w-1.5 rounded-full bg-purple-400" />
      </span>
      {text}
    </span>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ChatInterface() {
  const [messages, setMessages] = useState<ChatMessage[]>([{
    id: 'welcome', role: 'assistant', variant: 'text', timestamp: new Date(),
    content: "Hey 👋 I'm Property Brain — your AI property manager.\n\nI can coordinate repairs, screen tenants, or take orders from the owner. What would you like to do?",
  }]);
  const [convState, setConvState]   = useState<ConversationState>({ mode: 'welcome' });
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [input, setInput]           = useState('');
  const [isLoading, setIsLoading]   = useState(false);
  const messagesEndRef              = useRef<HTMLDivElement>(null);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, liveStatus]);

  const modeLabel = convState.mode === 'screening' ? 'Tenant Screening'
    : convState.mode === 'repair' ? 'Repair Coordinator'
    : convState.mode === 'owner'  ? 'Owner Mode'
    : 'AI Property Manager';

  // ── Mode select ──────────────────────────────────────────────────────────────

  const selectMode = useCallback((mode: ChatMode) => {
    const greetings: Record<ChatMode, string> = {
      welcome:   '',
      repair:    "Got it — describe what's broken. Be specific: which room, what's happening, how long it's been going on.",
      screening: "Let's check your eligibility. Three quick questions.\n\nFirst — what's your gross monthly income? (e.g. $5,000)",
      owner:     "Owner mode activated. 👔\n\nJust tell me what to do:\n• \"Pay the HOA fee\"\n• \"What bills are due?\"\n• \"Show all open repair tickets\"\n\nWhat's first?",
    };
    setConvState({ mode, ...(mode === 'screening' ? { screening: { step: 'ask_income', rentAmount: 1500 } } : {}) });
    setMessages((p) => [...p, { id: `mode-${Date.now()}`, role: 'assistant', content: greetings[mode], variant: 'text', timestamp: new Date() }]);
  }, []);

  // ── Send ─────────────────────────────────────────────────────────────────────

  const sendMessage = useCallback(async () => {
    if (!input.trim() || isLoading) return;
    const userText = input.trim();
    setInput(''); setIsLoading(true); setLiveStatus(null);
    setMessages((p) => [...p, { id: `user-${Date.now()}`, role: 'user', content: userText, variant: 'text', timestamp: new Date() }]);

    try {
      const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: userText, conversationState: convState }) });
      if (!res.ok || !res.body) throw new Error();
      const reader = res.body.getReader(); const decoder = new TextDecoder(); let buffer = '';
      while (true) {
        const { done, value } = await reader.read(); if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n'); buffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          handle(JSON.parse(line.slice(6)) as StreamEvent);
        }
      }
    } catch {
      setMessages((p) => [...p, { id: `err-${Date.now()}`, role: 'assistant', content: 'Something went wrong. Try again.', timestamp: new Date() }]);
    } finally { setIsLoading(false); setLiveStatus(null); }
  }, [input, isLoading, convState]); // eslint-disable-line react-hooks/exhaustive-deps

  const handle = (ev: StreamEvent) => {
    if (ev.type === 'status') { setLiveStatus(ev.message ?? null); return; }
    setLiveStatus(null);
    if (ev.type === 'message') {
      if (ev.content) setMessages((p) => [...p, { id: `ai-${Date.now()}`, role: 'assistant', content: ev.content!, variant: 'text', timestamp: new Date() }]);
      if (ev.nextState) setConvState(ev.nextState);
    } else if (ev.type === 'appointment') {
      setMessages((p) => [...p, { id: `appt-${Date.now()}`, role: 'assistant', content: 'All sorted! Here is your booking:', variant: 'appointment', timestamp: new Date(), meta: ev.appointment }]);
    } else if (ev.type === 'qualified') {
      setMessages((p) => [...p, { id: `qual-${Date.now()}`, role: 'assistant', content: "You qualify!", variant: 'qualified', timestamp: new Date(), meta: { viewingLink: ev.viewingLink! } }]);
      setConvState({ mode: 'screening', screening: { step: 'done', rentAmount: 1500 } });
    } else if (ev.type === 'waitlisted') {
      setMessages((p) => [...p, { id: `wait-${Date.now()}`, role: 'assistant', content: "I've reviewed your application.", variant: 'waitlisted', timestamp: new Date() }]);
      setConvState({ mode: 'screening', screening: { step: 'done', rentAmount: 1500 } });
    } else if (ev.type === 'owner_action') {
      setMessages((p) => [...p, { id: `act-${Date.now()}`, role: 'assistant', content: ev.content ?? 'Done.', variant: 'owner_action', timestamp: new Date(), meta: ev.actionResult }]);
      if (ev.nextState) setConvState(ev.nextState);
    } else if (ev.type === 'error') {
      setMessages((p) => [...p, { id: `err-${Date.now()}`, role: 'assistant', content: ev.message ?? 'Something went wrong.', timestamp: new Date() }]);
    }
  };

  const isInputHidden = convState.mode === 'welcome' || (convState.mode === 'screening' && convState.screening?.step === 'done');

  const placeholder =
    convState.mode === 'owner'     ? '"Pay the HOA fee" or "Show open tickets"…'
    : convState.mode === 'screening'
      ? convState.screening?.step === 'ask_income' ? 'Your gross monthly income (e.g. $5,000)…'
      : convState.screening?.step === 'ask_pets'   ? 'Yes or No…'
      : 'Move-in date (e.g. May 1st)…'
    : 'Describe the issue…';

  return (
    <div className="flex flex-col h-full bg-[#0A0A0A]">

      {/* ── Header ── */}
      <header className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.06] shrink-0">
        <div className="w-9 h-9 bg-purple-500/20 border border-purple-500/30 rounded-xl flex items-center justify-center shrink-0">
          <Zap className="w-4 h-4 text-purple-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-white text-sm">Property Brain</p>
          <p className="text-[11px] text-white/30 truncate">{modeLabel}</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute h-full w-full rounded-full bg-emerald-400 opacity-60" />
            <span className="relative h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span className="text-[11px] text-white/30 font-medium">Online</span>
        </div>
      </header>

      {/* ── Messages ── */}
      <div className="flex-1 overflow-y-auto chat-scroll px-5 py-5 space-y-4">

        {messages.map((msg) => (
          <div key={msg.id} className={`flex gap-2.5 animate-fade-in-up ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 bg-purple-500/20 border border-purple-500/25 rounded-full flex items-center justify-center text-sm shrink-0 mt-0.5">🤖</div>
            )}
            <div className={`flex flex-col gap-1 max-w-[80%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-purple-500 text-white rounded-br-sm'
                  : 'glass text-white/80 rounded-bl-sm border border-white/[0.06]'
              }`}>
                <p className="whitespace-pre-line">{msg.content}</p>
              </div>

              {msg.variant === 'appointment' && msg.meta && <AppointmentCard meta={msg.meta as AppointmentMeta} />}
              {msg.variant === 'qualified'   && msg.meta && <QualifiedCard   meta={msg.meta as QualifiedMeta} />}
              {msg.variant === 'waitlisted'  && <WaitlistCard />}
              {msg.variant === 'owner_action'&& msg.meta && <OwnerActionCard meta={msg.meta as OwnerActionMeta} />}

              <span className="text-[10px] text-white/20 px-1" suppressHydrationWarning>
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}

        {/* Live status bubble */}
        {liveStatus && (
          <div className="flex gap-2.5 animate-fade-in-up">
            <div className="w-8 h-8 bg-purple-500/20 border border-purple-500/25 rounded-full flex items-center justify-center text-sm shrink-0">🤖</div>
            <div className="glass border border-white/[0.06] rounded-2xl rounded-bl-sm px-4 py-3 space-y-2">
              <TypingDots />
              <StatusPill text={liveStatus} />
            </div>
          </div>
        )}

        {/* Welcome buttons */}
        {convState.mode === 'welcome' && !isLoading && (
          <div className="flex flex-col gap-3 animate-fade-in-up pt-1">
            {WELCOME_BUTTONS.map((btn) => (
              <button
                key={btn.mode}
                onClick={() => selectMode(btn.mode)}
                className="w-full glass glow-border rounded-2xl px-5 py-4 text-left transition-all active:scale-[.98] group"
              >
                <p className="font-bold text-white/90 text-sm group-hover:text-white">{btn.label}</p>
                <p className="text-xs text-white/30 mt-0.5">{btn.sub}</p>
              </button>
            ))}
          </div>
        )}

        {/* Owner quick chips */}
        {convState.mode === 'owner' && !isLoading && (
          <div className="animate-fade-in-up pt-1">
            <p className="text-[10px] text-white/25 uppercase tracking-widest font-semibold mb-2 px-1">Quick commands</p>
            <div className="flex flex-wrap gap-2">
              {OWNER_CHIPS.map((cmd) => (
                <button key={cmd} onClick={() => setInput(cmd)}
                  className="text-xs glass border border-white/[0.08] hover:border-purple-500/30 hover:text-purple-300 text-white/40 rounded-xl px-3 py-1.5 transition-all font-medium">
                  {cmd}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ── Input bar ── */}
      {!isInputHidden && (
        <div className="px-5 py-4 border-t border-white/[0.06] bg-[#0D0D0D] shrink-0">
          <div className="flex items-end gap-3">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
              placeholder={placeholder}
              rows={1}
              disabled={isLoading}
              className="flex-1 resize-none glass border border-white/[0.08] focus:border-purple-500/40 rounded-2xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none transition-colors disabled:opacity-50 max-h-28 overflow-y-auto bg-transparent"
            />
            <button
              onClick={sendMessage}
              disabled={isLoading || !input.trim()}
              className="w-11 h-11 flex items-center justify-center bg-purple-500 text-white rounded-xl shrink-0 btn-purple disabled:opacity-30 disabled:cursor-not-allowed disabled:transform-none"
              aria-label="Send"
            >
              {isLoading
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Send className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[10px] text-white/15 text-center mt-2">Enter to send · Shift+Enter for new line</p>
        </div>
      )}
    </div>
  );
}
