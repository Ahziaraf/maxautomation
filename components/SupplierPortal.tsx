'use client';

import { useState, useRef, useCallback } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface JobDetails {
  id: string;
  title: string;
  description: string;
  aiSummary: string;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  estimatedBudget: number | null;
  scheduledDate: string;
  status: string;
  property: { address: string; city: string; state: string };
  tenant: { name: string; phone: string };
}

type PortalStep = 'view_job' | 'uploading' | 'submitted' | 'error';

const PRIORITY_COLORS: Record<string, string> = {
  low:    'bg-gray-100 text-gray-600',
  medium: 'bg-yellow-100 text-yellow-700',
  high:   'bg-orange-100 text-orange-700',
  urgent: 'bg-red-100 text-red-700',
};

// ─── Photo Thumbnail ──────────────────────────────────────────────────────────

function PhotoThumb({
  preview,
  onRemove,
}: {
  preview: string;
  onRemove: () => void;
}) {
  return (
    <div className="relative w-24 h-24 rounded-xl overflow-hidden border border-gray-200 group">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={preview} alt="Upload preview" className="w-full h-full object-cover" />
      <button
        onClick={onRemove}
        className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
        aria-label="Remove photo"
      >
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function SupplierPortal({ job }: { job: JobDetails }) {
  const [step, setStep]         = useState<PortalStep>('view_job');
  const [photos, setPhotos]     = useState<{ file: File; preview: string }[]>([]);
  const [finalCost, setFinalCost] = useState('');
  const [notes, setNotes]       = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [ticketId, setTicketId] = useState('');
  const fileInputRef            = useRef<HTMLInputElement>(null);

  // ── Photo handling ──────────────────────────────────────────────────────

  const addFiles = useCallback((files: FileList | null) => {
    if (!files) return;
    const newPhotos = Array.from(files)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, 6 - photos.length) // max 6
      .map((file) => ({ file, preview: URL.createObjectURL(file) }));
    setPhotos((prev) => [...prev, ...newPhotos]);
  }, [photos.length]);

  const removePhoto = (index: number) => {
    setPhotos((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    addFiles(e.dataTransfer.files);
  };

  // ── Submit completion ───────────────────────────────────────────────────

  const handleSubmit = async () => {
    if (!finalCost || isNaN(Number(finalCost))) return;

    setStep('uploading');

    try {
      const form = new FormData();
      form.append('ticketId', job.id);
      form.append('finalCost', finalCost);
      form.append('notes', notes);
      photos.forEach((p) => form.append('photos', p.file));

      const res = await fetch('/api/supplier/complete', { method: 'POST', body: form });
      if (!res.ok) throw new Error('Submit failed');

      const data = await res.json();
      setTicketId(data.ticketId ?? job.id);
      setStep('submitted');
    } catch {
      setStep('error');
    }
  };

  // ── Render: Submitted ───────────────────────────────────────────────────

  if (step === 'submitted') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl shadow-xl p-8 max-w-sm w-full text-center space-y-5">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
            <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Job Complete!</h2>
          <p className="text-gray-500 text-sm">
            The owner's dashboard has been updated. Payment will be processed within 2 business days.
          </p>
          <div className="bg-gray-50 rounded-2xl p-4 text-left space-y-2 text-sm">
            <Row label="Ticket" value={ticketId} mono />
            <Row label="Final Cost" value={`$${Number(finalCost).toFixed(2)}`} />
            <Row label="Photos" value={`${photos.length} uploaded`} />
          </div>
          <p className="text-xs text-gray-400">You can close this window.</p>
        </div>
      </div>
    );
  }

  // ── Render: Error ───────────────────────────────────────────────────────

  if (step === 'error') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl shadow-xl p-8 max-w-sm w-full text-center space-y-4">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto text-3xl">⚠️</div>
          <h2 className="text-xl font-bold text-gray-900">Submission Failed</h2>
          <p className="text-gray-500 text-sm">Something went wrong. Please check your connection and try again.</p>
          <button
            onClick={() => setStep('view_job')}
            className="w-full py-3 bg-blue-600 text-white rounded-2xl font-semibold hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // ── Render: Main Portal ─────────────────────────────────────────────────

  const isSubmitting = step === 'uploading';

  return (
    <div className="min-h-screen bg-gray-50 pb-10">
      {/* Header */}
      <header className="bg-blue-600 text-white px-4 py-4 shadow-md">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-xl shrink-0">🔧</div>
          <div>
            <p className="font-bold">Supplier Portal</p>
            <p className="text-blue-200 text-xs">Property Brain — Job Completion</p>
          </div>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-5">

        {/* ── Job Details Card ── */}
        <section className="bg-white rounded-2xl shadow-sm p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-bold text-gray-900 text-lg leading-tight">{job.title}</h1>
              <p className="text-sm text-gray-500 mt-0.5">{job.category}</p>
            </div>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${PRIORITY_COLORS[job.priority]}`}>
              {job.priority}
            </span>
          </div>

          <div className="space-y-2 text-sm">
            <InfoRow icon="📍" text={`${job.property.address}, ${job.property.city}, ${job.property.state}`} />
            <InfoRow icon="👤" text={`${job.tenant.name} — ${job.tenant.phone}`} />
            <InfoRow icon="📅" text={`Scheduled: ${new Date(job.scheduledDate).toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric', hour:'2-digit', minute:'2-digit' })}`} />
            {job.estimatedBudget && (
              <InfoRow icon="💰" text={`Estimated Budget: $${job.estimatedBudget.toFixed(2)}`} />
            )}
          </div>

          {job.aiSummary && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
              <p className="text-xs font-semibold text-blue-700 mb-1">AI Summary</p>
              <p className="text-sm text-gray-700">{job.aiSummary}</p>
            </div>
          )}

          <div className="bg-gray-50 rounded-xl p-3">
            <p className="text-xs font-semibold text-gray-500 mb-1">Tenant's Description</p>
            <p className="text-sm text-gray-700">{job.description}</p>
          </div>
        </section>

        {/* ── Photo Upload ── */}
        <section className="bg-white rounded-2xl shadow-sm p-5 space-y-4">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <span>📸</span> Upload Repair Photos
            <span className="text-xs text-gray-400 font-normal ml-auto">{photos.length}/6</span>
          </h2>

          {/* Drop zone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-colors ${
              dragOver ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
            }`}
          >
            <p className="text-3xl mb-2">📷</p>
            <p className="text-sm text-gray-600 font-medium">Tap to upload or drag photos here</p>
            <p className="text-xs text-gray-400 mt-1">JPG, PNG, WEBP — up to 6 photos</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => addFiles(e.target.files)}
            />
          </div>

          {/* Previews */}
          {photos.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {photos.map((p, i) => (
                <PhotoThumb key={i} preview={p.preview} onRemove={() => removePhoto(i)} />
              ))}
            </div>
          )}
        </section>

        {/* ── Completion Form ── */}
        <section className="bg-white rounded-2xl shadow-sm p-5 space-y-4">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <span>✅</span> Complete the Job
          </h2>

          {/* Final Cost */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Final Cost (USD) *</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={finalCost}
                onChange={(e) => setFinalCost(e.target.value)}
                placeholder="0.00"
                className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Completion Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What was the issue? What did you fix? Any follow-up needed?"
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 rounded-2xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
            />
          </div>

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || !finalCost || isNaN(Number(finalCost))}
            className="w-full py-4 bg-green-600 text-white rounded-2xl font-bold text-base hover:bg-green-700 active:scale-[.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
                Submitting…
              </>
            ) : (
              <> Mark Job as Complete</>
            )}
          </button>

          <p className="text-xs text-gray-400 text-center">
            This will update the owner's dashboard and trigger payment processing.
          </p>
        </section>
      </div>
    </div>
  );
}

// ─── Tiny helper sub-components ───────────────────────────────────────────────

function InfoRow({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="flex items-start gap-2 text-gray-700">
      <span className="shrink-0">{icon}</span>
      <span>{text}</span>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-gray-500">{label}</span>
      <span className={`font-medium ${mono ? 'font-mono text-xs' : ''}`}>{value}</span>
    </div>
  );
}
