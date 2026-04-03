'use client';

import { useState, useRef, useCallback } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

type EntryStep = 'enter_id' | 'job_view' | 'uploading' | 'done' | 'not_found';

interface MockJob {
  id:          string;
  title:       string;
  address:     string;
  description: string;
  category:    string;
  aiSummary:   string;
  tenantName:  string;
  tenantPhone: string;
  scheduledDate: string;
  budget:      number;
}

// ─── Mock job lookup (swap for real DB call) ──────────────────────────────────

const MOCK_JOBS: Record<string, MockJob> = {
  'TKT-DEMO01': {
    id:           'TKT-DEMO01',
    title:        'Kitchen Sink Leak',
    address:      '123 Maple Street, Apt 1A, Austin TX',
    description:  'Water dripping from under the kitchen sink cabinet for 2 days.',
    category:     'Plumber',
    aiSummary:    'Likely worn P-trap seal. Low complexity — 30–60 min repair.',
    tenantName:   'Alex Rivera',
    tenantPhone:  '(555) 111-2222',
    scheduledDate: new Date(Date.now() + 86_400_000).toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric',
    }),
    budget: 150,
  },
  'TKT-DEMO02': {
    id:           'TKT-DEMO02',
    title:        'Bathroom Light Flickering',
    address:      '456 Oak Avenue, Unit 2B, Austin TX',
    description:  'Bathroom ceiling light flickers and sometimes turns off.',
    category:     'Electrician',
    aiSummary:    'Probable loose neutral wire in the ceiling fixture. Inspect bulb socket first.',
    tenantName:   'Sam Torres',
    tenantPhone:  '(555) 333-4444',
    scheduledDate: new Date(Date.now() + 2 * 86_400_000).toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric',
    }),
    budget: 120,
  },
};

async function lookupJob(jobId: string): Promise<MockJob | null> {
  await new Promise((r) => setTimeout(r, 900)); // simulate network
  return MOCK_JOBS[jobId.toUpperCase()] ?? null;
}

// ─── Photo thumb ──────────────────────────────────────────────────────────────

function PhotoThumb({ preview, onRemove }: { preview: string; onRemove: () => void }) {
  return (
    <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-gray-200 group shrink-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={preview} alt="" className="w-full h-full object-cover" />
      <button
        onClick={onRemove}
        className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
      >
        <span className="text-white text-lg">✕</span>
      </button>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function SupplierEntry() {
  const [step, setStep]       = useState<EntryStep>('enter_id');
  const [jobId, setJobId]     = useState('');
  const [searching, setSearching] = useState(false);
  const [job, setJob]         = useState<MockJob | null>(null);
  const [photos, setPhotos]   = useState<{ file: File; preview: string }[]>([]);
  const [cost, setCost]       = useState('');
  const [notes, setNotes]     = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileRef               = useRef<HTMLInputElement>(null);

  // ── Job lookup ────────────────────────────────────────────────────────────

  const handleLookup = async () => {
    if (!jobId.trim()) return;
    setSearching(true);
    const found = await lookupJob(jobId.trim());
    setSearching(false);
    if (found) { setJob(found); setStep('job_view'); }
    else        { setStep('not_found'); }
  };

  // ── Photo upload ──────────────────────────────────────────────────────────

  const addFiles = useCallback((files: FileList | null) => {
    if (!files) return;
    const next = Array.from(files)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, 6 - photos.length)
      .map((file) => ({ file, preview: URL.createObjectURL(file) }));
    setPhotos((p) => [...p, ...next]);
  }, [photos.length]);

  // ── Submit ────────────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    if (!cost || !job) return;
    setStep('uploading');
    const form = new FormData();
    form.append('ticketId', job.id);
    form.append('finalCost', cost);
    form.append('notes', notes);
    photos.forEach((p) => form.append('photos', p.file));
    await fetch('/api/supplier/complete', { method: 'POST', body: form });
    setStep('done');
  };

  // ── Render: Done ──────────────────────────────────────────────────────────

  if (step === 'done') {
    return (
      <div className="flex flex-col h-full bg-gray-50 items-center justify-center p-8 text-center gap-5">
        <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center text-5xl">✅</div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Job Complete!</h2>
          <p className="text-gray-500 text-sm mt-2">The owner's dashboard has been updated.<br />Payment will be processed within 2 business days.</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm p-4 w-full max-w-xs text-sm space-y-1.5">
          <Row label="Job ID"     value={job!.id}   mono />
          <Row label="Final Cost" value={`$${Number(cost).toFixed(2)}`} />
          <Row label="Photos"     value={`${photos.length} uploaded`} />
        </div>
        <button
          onClick={() => { setStep('enter_id'); setJob(null); setJobId(''); setCost(''); setNotes(''); setPhotos([]); }}
          className="text-sm text-blue-600 underline"
        >
          Submit another job
        </button>
      </div>
    );
  }

  // ── Render: Not Found ─────────────────────────────────────────────────────

  if (step === 'not_found') {
    return (
      <div className="flex flex-col h-full bg-gray-50 items-center justify-center p-8 text-center gap-5">
        <div className="text-5xl">🔍</div>
        <div>
          <h2 className="text-xl font-bold text-gray-900">Job Not Found</h2>
          <p className="text-gray-500 text-sm mt-1">We couldn&apos;t find a job with ID <strong>{jobId}</strong>.<br />Check the ID in your text message and try again.</p>
        </div>
        <button
          onClick={() => setStep('enter_id')}
          className="py-3 px-8 bg-blue-600 text-white rounded-2xl font-semibold hover:bg-blue-700 transition-colors"
        >
          Try Again
        </button>
        <p className="text-xs text-gray-400">Demo IDs: TKT-DEMO01, TKT-DEMO02</p>
      </div>
    );
  }

  // ── Render: Job View + Completion Form ────────────────────────────────────

  if (step === 'job_view' || step === 'uploading') {
    const isUploading = step === 'uploading';
    return (
      <div className="flex flex-col h-full bg-gray-50">
        {/* Header */}
        <header className="bg-blue-600 text-white px-4 py-3 flex items-center gap-3 shrink-0">
          <button onClick={() => { setStep('enter_id'); setJob(null); }} className="text-blue-200 hover:text-white">
            ← Back
          </button>
          <div>
            <p className="font-bold text-sm">{job!.title}</p>
            <p className="text-blue-200 text-xs">{job!.id} · {job!.category}</p>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto chat-scroll px-4 py-4 space-y-4">
          {/* Job Details */}
          <section className="bg-white rounded-2xl shadow-sm p-4 space-y-3 text-sm">
            <div className="space-y-1.5 text-gray-700">
              <div className="flex gap-2"><span>📍</span><span>{job!.address}</span></div>
              <div className="flex gap-2"><span>👤</span><span>{job!.tenantName} — {job!.tenantPhone}</span></div>
              <div className="flex gap-2"><span>📅</span><span>{job!.scheduledDate}</span></div>
              <div className="flex gap-2"><span>💰</span><span>Estimated budget: ${job!.budget}</span></div>
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
              <p className="text-xs font-semibold text-blue-700 mb-1">AI Summary</p>
              <p className="text-xs text-gray-700">{job!.aiSummary}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs font-semibold text-gray-500 mb-1">Tenant Description</p>
              <p className="text-xs text-gray-700">{job!.description}</p>
            </div>
          </section>

          {/* Photo Upload */}
          <section className="bg-white rounded-2xl shadow-sm p-4 space-y-3">
            <h2 className="font-semibold text-gray-900 text-sm flex items-center justify-between">
              <span>📸 Upload Repair Photos</span>
              <span className="text-xs text-gray-400 font-normal">{photos.length}/6</span>
            </h2>
            <div
              onClick={() => fileRef.current?.click()}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-colors ${dragOver ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-blue-300'}`}
            >
              <p className="text-2xl">📷</p>
              <p className="text-xs text-gray-500 mt-1 font-medium">Tap to upload or drag photos here</p>
              <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />
            </div>
            {photos.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {photos.map((p, i) => (
                  <PhotoThumb key={i} preview={p.preview} onRemove={() => {
                    URL.revokeObjectURL(p.preview);
                    setPhotos((prev) => prev.filter((_, idx) => idx !== i));
                  }} />
                ))}
              </div>
            )}
          </section>

          {/* Completion Form */}
          <section className="bg-white rounded-2xl shadow-sm p-4 space-y-4">
            <h2 className="font-semibold text-gray-900 text-sm">✅ Mark Job Complete</h2>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-700">Final Cost (USD) *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                <input
                  type="number" min="0" step="0.01" value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-7 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-700">Completion Notes</label>
              <textarea
                value={notes} onChange={(e) => setNotes(e.target.value)}
                placeholder="What did you fix? Any follow-up needed?"
                rows={3}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <button
              onClick={handleSubmit}
              disabled={isUploading || !cost || isNaN(Number(cost))}
              className="w-full py-4 bg-green-600 text-white rounded-2xl font-bold text-sm hover:bg-green-700 active:scale-[.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isUploading
                ? <><svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/></svg> Submitting…</>
                : 'Mark Job as Complete'}
            </button>
          </section>
        </div>
      </div>
    );
  }

  // ── Render: Enter Job ID ──────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <header className="bg-blue-600 text-white px-4 py-4 shrink-0">
        <h1 className="font-bold text-lg">Supplier Portal</h1>
        <p className="text-blue-200 text-xs mt-0.5">Enter your Job ID to get started</p>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center px-6 gap-6">
        <div className="w-20 h-20 bg-blue-100 rounded-2xl flex items-center justify-center text-5xl">🔧</div>
        <div className="text-center">
          <h2 className="text-xl font-bold text-gray-900">What&apos;s your Job ID?</h2>
          <p className="text-sm text-gray-500 mt-1">You&apos;ll find it in the SMS sent to you when the job was assigned.</p>
        </div>

        <div className="w-full max-w-xs space-y-3">
          <input
            type="text"
            value={jobId}
            onChange={(e) => setJobId(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLookup()}
            placeholder="e.g. TKT-DEMO01"
            className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl text-center text-lg font-mono font-semibold focus:outline-none focus:border-blue-400 uppercase tracking-widest"
          />
          <button
            onClick={handleLookup}
            disabled={searching || !jobId.trim()}
            className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold text-base hover:bg-blue-700 active:scale-[.98] transition-all disabled:opacity-40 flex items-center justify-center gap-2"
          >
            {searching
              ? <><svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/></svg> Looking up job…</>
              : 'Find My Job →'}
          </button>
        </div>

        <p className="text-xs text-gray-400 text-center">
          Demo IDs to try: <strong>TKT-DEMO01</strong>, <strong>TKT-DEMO02</strong>
        </p>
      </div>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-gray-500">{label}</span>
      <span className={`font-semibold ${mono ? 'font-mono text-xs' : ''}`}>{value}</span>
    </div>
  );
}
