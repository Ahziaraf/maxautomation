import { notFound } from 'next/navigation';
import SupplierPortal, { type JobDetails } from '../../../components/SupplierPortal';

// In production: fetch from PostgreSQL using the ticketId + validate the
// supplier's access_token (passed as a query param ?token=xxx).
// For the POC we return mock data so the page renders immediately.

async function getJob(ticketId: string): Promise<JobDetails | null> {
  // ── PRODUCTION SWAP ────────────────────────────────────────────────────
  // const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/supplier/job/${ticketId}`, {
  //   cache: 'no-store',
  //   headers: { Authorization: `Bearer ${token}` },
  // });
  // if (!res.ok) return null;
  // return res.json();
  // ──────────────────────────────────────────────────────────────────────

  if (!ticketId) return null;

  return {
    id:              ticketId,
    title:           'Kitchen Sink Leak',
    description:     'Water is dripping from under the kitchen sink cabinet. It started two days ago and is getting worse.',
    aiSummary:       'Likely a worn P-trap seal or loose drain coupling. Low complexity repair, 30–60 min.',
    category:        'Plumber',
    priority:        'high',
    estimatedBudget: 150,
    scheduledDate:   new Date(Date.now() + 86_400_000).toISOString(),
    status:          'scheduled',
    property: {
      address: '123 Maple Street',
      city:    'Austin',
      state:   'TX',
    },
    tenant: {
      name:  'Alex Rivera',
      phone: '(555) 111-2222',
    },
  };
}

export default async function SupplierPortalPage({
  params,
}: {
  params: { ticketId: string };
}) {
  const job = await getJob(params.ticketId);
  if (!job) notFound();

  return <SupplierPortal job={job} />;
}
