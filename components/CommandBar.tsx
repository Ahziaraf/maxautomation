'use client';

import { useState, useRef } from 'react';
import { Sparkles, ArrowRight, Loader2 } from 'lucide-react';

const QUICK_ACTIONS = [
  { label: '💳 Pay HOA fee',      cmd: 'Pay the HOA fee'               },
  { label: '🔧 Book a plumber',   cmd: 'I need to book a plumber'       },
  { label: '🏠 Screen a tenant',  cmd: 'I want to rent'                 },
  { label: '📋 Upcoming bills',   cmd: 'What bills are due this week?'  },
  { label: '🔑 Open repairs',     cmd: 'Check all open repair tickets'  },
];

export default function CommandBar({ onSubmit }: { onSubmit: (cmd?: string) => void }) {
  const [value,   setValue]   = useState('');
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const inputRef              = useRef<HTMLInputElement>(null);

  const submit = async (text?: string) => {
    const cmd = (text ?? value).trim();
    if (!cmd) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 280));
    setLoading(false);
    setValue('');
    setFocused(false);
    onSubmit(cmd);
  };

  return (
    <div className="w-full space-y-3">
      {/* Bar */}
      <div
        className="command-bar flex items-center gap-3 glass rounded-2xl px-5 py-4 transition-all duration-300"
        style={{ transform: focused ? 'translateY(-2px)' : 'translateY(0)' }}
      >
        {loading
          ? <Loader2 className="w-5 h-5 text-purple-400 animate-spin shrink-0" />
          : <Sparkles className="w-5 h-5 text-purple-400 shrink-0" />
        }
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') { setValue(''); inputRef.current?.blur(); } }}
          placeholder="What can Property Brain do for you today?"
          disabled={loading}
          className="flex-1 bg-transparent text-white placeholder:text-white/25 text-[15px] font-medium focus:outline-none min-w-0"
        />
        <button
          onClick={() => submit()}
          aria-label="Send"
          className={`shrink-0 w-8 h-8 flex items-center justify-center bg-purple-500 text-white rounded-xl btn-purple transition-all duration-150 ${
            value.trim() ? 'opacity-100 scale-100' : 'opacity-0 scale-75 pointer-events-none'
          }`}
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Quick chips */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {QUICK_ACTIONS.map((a) => (
          <button
            key={a.cmd}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => submit(a.cmd)}
            className="shrink-0 text-xs text-white/40 glass border border-white/[0.08] hover:border-purple-500/30 hover:text-purple-300 px-3 py-1.5 rounded-xl transition-all whitespace-nowrap font-medium"
          >
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}
