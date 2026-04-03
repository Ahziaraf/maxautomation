import { NextRequest } from 'next/server';

// ─── Types (mirrors ChatInterface.tsx) ────────────────────────────────────────

type ChatMode    = 'welcome' | 'screening' | 'repair' | 'owner';
type ScreeningStep = 'ask_income' | 'ask_pets' | 'ask_move_in' | 'qualifying' | 'done';

interface ScreeningState {
  step:      ScreeningStep;
  income?:   number;
  hasPets?:  boolean;
  moveIn?:   string;
  rentAmount: number;
}

interface ConversationState {
  mode:       ChatMode;
  screening?: ScreeningState;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function makeTicketId() {
  return 'TKT-' + Math.random().toString(36).substring(2, 8).toUpperCase();
}

function getNextWorkday() {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  if (d.getDay() === 6) d.setDate(d.getDate() + 2);
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

// ─── Problem Classification ───────────────────────────────────────────────────

const CATEGORY_MAP: Record<string, string[]> = {
  Plumber:           ['leak', 'pipe', 'water', 'drain', 'toilet', 'faucet', 'sink', 'shower', 'flood', 'drip', 'tap'],
  Electrician:       ['electric', 'power', 'outlet', 'circuit', 'light', 'switch', 'wiring', 'breaker', 'spark', 'flicker'],
  'HVAC Technician': ['ac', 'heat', 'hvac', 'air', 'furnace', 'duct', 'cool', 'warm', 'thermostat', 'ventil'],
  Handyman:          ['door', 'window', 'lock', 'wall', 'ceiling', 'floor', 'paint', 'cabinet', 'hinge', 'crack', 'hole'],
};

const MOCK_PROVIDERS: Record<string, { name: string; phone: string; rating: number }> = {
  Plumber:           { name: "Mike's Plumbing Services",  phone: '(555) 234-5678', rating: 4.8 },
  Electrician:       { name: 'Bright Spark Electric',     phone: '(555) 345-6789', rating: 4.9 },
  'HVAC Technician': { name: 'Cool Air HVAC',             phone: '(555) 456-7890', rating: 4.7 },
  Handyman:          { name: 'Fix-It-All Handyman',        phone: '(555) 567-8901', rating: 4.6 },
};

function classifyProblem(msg: string): string {
  const lower = msg.toLowerCase();
  for (const [cat, kws] of Object.entries(CATEGORY_MAP)) {
    if (kws.some((k) => lower.includes(k))) return cat;
  }
  return 'Handyman';
}

// ─── Income Extraction ────────────────────────────────────────────────────────
// Pulls the first number from a string (handles "$5,000", "5000", "5k", etc.)

function extractIncome(msg: string): number | null {
  const lower = msg.toLowerCase().replace(/,/g, '');
  // handle "5k" / "5.5k"
  const kMatch = lower.match(/(\d+(?:\.\d+)?)\s*k/);
  if (kMatch) return parseFloat(kMatch[1]) * 1000;
  const numMatch = lower.match(/\d+(?:\.\d+)?/);
  if (numMatch) return parseFloat(numMatch[0]);
  return null;
}

function extractPets(msg: string): boolean | null {
  const lower = msg.toLowerCase();
  if (/\b(no|nope|nah|don't|dont|none|0)\b/.test(lower)) return false;
  if (/\b(yes|yeah|yep|yup|have|got|do|cat|dog|pet)\b/.test(lower)) return true;
  return null;
}

// ─── Route Handler ────────────────────────────────────────────────────────────

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const body: { message: string; conversationState: ConversationState } = await req.json();
  const { message, conversationState: state } = body;

  if (!message?.trim()) {
    return new Response(JSON.stringify({ error: 'message required' }), { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: object) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));

      try {
        // ════════════════════════════════════════════════════════════════════
        //  SCREENING FLOW
        // ════════════════════════════════════════════════════════════════════
        if (state.mode === 'screening' && state.screening) {
          const s = state.screening;

          // ── Step: ask_income → got income, ask pets ──────────────────────
          if (s.step === 'ask_income') {
            const income = extractIncome(message);

            if (!income) {
              send({
                type:    'message',
                content: "I didn't catch that. Could you tell me your monthly income as a number? (e.g. $4,500)",
                nextState: state,
              });
              return;
            }

            send({ type: 'status', message: 'Got it! Moving to the next question…' });
            await delay(800);

            send({
              type:    'message',
              content: `Great — **$${income.toLocaleString()}/month** noted! 🐾\n\nSecond question: do you have any pets?`,
              nextState: {
                mode:      'screening',
                screening: { ...s, step: 'ask_pets', income },
              } satisfies ConversationState,
            });
            return;
          }

          // ── Step: ask_pets → got pets answer, ask move-in ────────────────
          if (s.step === 'ask_pets') {
            const hasPets = extractPets(message);

            if (hasPets === null) {
              send({
                type:    'message',
                content: 'Just a simple yes or no — do you have any pets?',
                nextState: state,
              });
              return;
            }

            send({ type: 'status', message: 'Perfect, almost done…' });
            await delay(700);

            send({
              type:    'message',
              content: `${hasPets ? "No problem, we're pet-friendly! 🐶" : 'Noted — no pets.'}\n\nLast question: when are you looking to move in? (e.g. "May 1st" or "June 2025")`,
              nextState: {
                mode:      'screening',
                screening: { ...s, step: 'ask_move_in', hasPets },
              } satisfies ConversationState,
            });
            return;
          }

          // ── Step: ask_move_in → qualify ───────────────────────────────────
          if (s.step === 'ask_move_in') {
            const moveIn = message.trim();

            send({ type: 'status', message: 'Running your qualification check…' });
            await delay(1500);

            const income     = s.income ?? 0;
            const rentAmount = s.rentAmount ?? 1500;
            const qualifies  = income >= rentAmount * 3; // 3x rule

            if (qualifies) {
              // Generate a unique (mock) viewing link
              const token      = Math.random().toString(36).substring(2, 10);
              const viewingLink = `https://propertybrain.app/view/${token}`;

              send({
                type:        'qualified',
                viewingLink,
              });
            } else {
              send({ type: 'waitlisted' });
            }

            // ── In production: INSERT into tenants table ─────────────────
            // await db.query(`
            //   UPDATE tenants SET
            //     monthly_income = $1, has_pets = $2, desired_move_in = $3,
            //     screening_status = $4, viewing_link = $5
            //   WHERE email = $6
            // `, [income, s.hasPets, moveIn, qualifies ? 'qualified' : 'waitlisted',
            //     qualifies ? viewingLink : null, tenantEmail]);

            console.log('[screening/qualify]', { income, hasPets: s.hasPets, moveIn, qualifies });
            return;
          }
        }

        // ════════════════════════════════════════════════════════════════════
        //  REPAIR / COORDINATION FLOW
        // ════════════════════════════════════════════════════════════════════
        if (state.mode === 'repair') {

          // ── Tenant confirms proposed slot ────────────────────────────────
          const isConfirmation = /\b(yes|yeah|yep|sure|ok|okay|works|perfect|sounds good|that works)\b/i.test(message);
          const isDenial       = /\b(no|nope|can't|cant|busy|different|another|other time)\b/i.test(message);

          if (isConfirmation) {
            send({ type: 'status', message: 'Locking in your appointment…' });
            await delay(1000);
            send({ type: 'status', message: 'Sending confirmation to you and the provider…' });
            await delay(1200);

            // Pull proposed slot from the last AI message (mock: just use next workday)
            const provider = MOCK_PROVIDERS['Plumber']; // stored in real DB per ticket

            send({
              type: 'appointment',
              appointment: {
                ticketId: makeTicketId(),
                provider: provider.name,
                phone:    provider.phone,
                date:     getNextWorkday(),
                time:     '2:00 PM – 4:00 PM',
              },
            });
            return;
          }

          if (isDenial) {
            send({
              type:    'message',
              content: "No problem! How about **Thursday at 9 AM** instead? Just say 'yes' to confirm.",
              nextState: state,
            });
            return;
          }

          // ── New problem description ───────────────────────────────────────
          send({ type: 'status', message: 'AI is analysing your problem…' });
          await delay(1400);

          const category = classifyProblem(message);
          send({ type: 'status', message: `Problem identified — you need a ${category}.` });
          await delay(1000);

          send({ type: 'status', message: `Searching for an available ${category} near you…` });
          await delay(1800);

          const provider = MOCK_PROVIDERS[category] ?? MOCK_PROVIDERS['Handyman'];
          send({ type: 'status', message: `Found ${provider.name} ⭐ ${provider.rating} — checking their calendar…` });
          await delay(1400);

          const proposedDay  = getNextWorkday();
          const proposedTime = '2:00 PM';

          // ── In production: UPDATE tickets, store proposed_slot ───────────
          // await db.query(`
          //   UPDATE tickets SET
          //     category = $1, provider_id = $2, proposed_slot = $3, status = 'in_progress'
          //   WHERE id = $4
          // `, [category, provider.id, proposedSlot, ticketId]);

          send({
            type:    'message',
            content: `I found **${provider.name}** (⭐ ${provider.rating}) who is available **${proposedDay} at ${proposedTime}**.\n\nDoes that work for you? 👍`,
            nextState: state,
          });
          return;
        }

        // ════════════════════════════════════════════════════════════════════
        //  OWNER COMMAND MODE
        // ════════════════════════════════════════════════════════════════════
        if (state.mode === 'owner') {
          const lower = message.toLowerCase();

          // ── "Pay [bill type]" ────────────────────────────────────────────
          const payMatch = lower.match(/pay\s+(?:the\s+)?(.+)/);
          if (payMatch) {
            const target = payMatch[1].trim();

            const BILL_LOOKUP: Record<string, { label: string; amount: number; detail: string }> = {
              'hoa':              { label: 'HOA Fee Paid',            amount:  350.00, detail: 'Monthly HOA — 123 Maple Street' },
              'hoa fee':          { label: 'HOA Fee Paid',            amount:  350.00, detail: 'Monthly HOA — 123 Maple Street' },
              'property tax':     { label: 'Property Tax Paid',       amount: 1200.00, detail: 'Q2 Installment — 123 Maple Street' },
              'property taxes':   { label: 'Property Tax Paid',       amount: 1200.00, detail: 'Q2 Installment — 123 Maple Street' },
              'taxes':            { label: 'Property Tax Paid',       amount: 1200.00, detail: 'Q2 Installment — 123 Maple Street' },
              'municipal fee':    { label: 'Municipal Fee Paid',      amount:   85.00, detail: 'City Waste Management' },
              'municipal':        { label: 'Municipal Fee Paid',      amount:   85.00, detail: 'City Waste Management' },
              'waste':            { label: 'Municipal Fee Paid',      amount:   85.00, detail: 'City Waste Management' },
              'insurance':        { label: 'Insurance Premium Paid',  amount:  780.00, detail: 'Annual Landlord Insurance' },
            };

            const found = Object.entries(BILL_LOOKUP).find(([k]) => target.includes(k));

            if (found) {
              const [, bill] = found;
              send({ type: 'status', message: `Processing payment of $${bill.amount.toFixed(2)}…` });
              await delay(1400);
              send({ type: 'status', message: 'Updating your Finance dashboard…' });
              await delay(900);

              // In production: UPDATE bills SET status='paid', paid_at=NOW() WHERE type=…
              // Then INSERT INTO expense_reports (type='bill_paid', amount=…)

              send({
                type:    'owner_action',
                content: `Done. ✅ $${bill.amount.toFixed(2)} paid and logged to your Finance tab.`,
                actionResult: { label: bill.label, amount: bill.amount, detail: bill.detail },
                nextState: state,
              });
              return;
            }

            // Unrecognised bill
            send({
              type:    'message',
              content: `I couldn't find a bill matching "${target}". Try: "Pay the HOA fee", "Pay the property taxes", or "Pay the municipal fee".`,
              nextState: state,
            });
            return;
          }

          // ── "What bills are due?" / "Show bills" ─────────────────────────
          if (/bill|due|owe|upcoming|tax|hoa|fee/.test(lower)) {
            send({ type: 'status', message: 'Checking your upcoming bills…' });
            await delay(1000);
            send({
              type:    'message',
              content: `Here's your bill summary:\n\n⚠️ **Due Soon (action needed)**\n• City Waste Management — $85.00 (due in 3 days)\n• Monthly HOA Fee — $350.00 (due in 5 days)\n\n📅 **Upcoming**\n• Q2 Property Tax — $1,200.00 (due in 12 days)\n• Annual Insurance — $780.00 (due in 28 days)\n\nTotal due now: **$435.00**\n\nJust say "Pay the HOA fee" and I'll handle it.`,
              nextState: state,
            });
            return;
          }

          // ── "Show tickets" / "Open repairs" ──────────────────────────────
          if (/ticket|repair|open|status|fix|issue/.test(lower)) {
            send({ type: 'status', message: 'Fetching open repair tickets…' });
            await delay(1000);
            send({
              type:    'message',
              content: `You have **2 active repair tickets**:\n\n🔧 **TKT-DEMO01** — Kitchen Sink Leak\nStatus: Scheduled · Mike's Plumbing · Tomorrow 2–4 PM\n\n💡 **TKT-DEMO02** — Bathroom Light Flickering\nStatus: In Progress · Bright Spark Electric · Thurs 9 AM\n\nAll tenants have been notified.`,
              nextState: state,
            });
            return;
          }

          // ── Generic owner fallback ────────────────────────────────────────
          send({
            type:    'message',
            content: `I can help with:\n\n💳 **Payments** — "Pay the HOA fee"\n📋 **Bills** — "What bills are due?"\n🔧 **Repairs** — "Check all open tickets"\n\nWhat would you like to do?`,
            nextState: state,
          });
          return;
        }

        // ════════════════════════════════════════════════════════════════════
        //  FALLBACK  (should not normally be reached)
        // ════════════════════════════════════════════════════════════════════
        send({
          type:    'message',
          content: "I'm not sure how to help with that. Are you reporting a repair issue or looking to rent?",
          nextState: { mode: 'welcome' },
        });

      } catch (err) {
        console.error('[chat] error:', err);
        send({ type: 'error', message: 'Something went wrong. Please try again.' });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type':      'text/event-stream',
      'Cache-Control':     'no-cache, no-transform',
      'Connection':        'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
