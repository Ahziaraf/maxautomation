import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/bills/scan?propertyId=xxx
 *
 * Scans the bills table for upcoming/overdue payments and:
 *   1. Marks bills as 'due_soon' (≤7 days) or 'overdue' (past due_date)
 *   2. Inserts alert rows into expense_reports
 *   3. Returns a summary to the caller (n8n cron node, owner dashboard, etc.)
 *
 * Wire this to an n8n Schedule Trigger node running every morning at 08:00.
 */
export async function GET(req: NextRequest) {
  const propertyId = req.nextUrl.searchParams.get('propertyId');

  // ── In production: run real SQL ──────────────────────────────────────────
  //
  // const today     = new Date();
  // const threshold = new Date(today); threshold.setDate(today.getDate() + 7);
  //
  // const { rows: dueSoon } = await db.query(`
  //   SELECT b.*, p.owner_email, p.owner_name
  //   FROM bills b
  //   JOIN properties p ON p.id = b.property_id
  //   WHERE b.status = 'pending'
  //     AND b.due_date <= $1
  //     AND ($2::uuid IS NULL OR b.property_id = $2)
  // `, [threshold.toISOString().split('T')[0], propertyId]);
  //
  // for (const bill of dueSoon) {
  //   const newStatus = bill.due_date < today.toISOString().split('T')[0] ? 'overdue' : 'due_soon';
  //   await db.query(`UPDATE bills SET status=$1, alerted_at=NOW() WHERE id=$2`, [newStatus, bill.id]);
  //   await db.query(`
  //     INSERT INTO expense_reports (property_id, bill_id, type, amount, description)
  //     VALUES ($1, $2, 'bill_due', $3, $4)
  //   `, [bill.property_id, bill.id, bill.amount, `${bill.type}: ${bill.description}`]);
  //
  //   // Send owner email via n8n or Nodemailer
  //   await notifyOwner(bill);
  // }
  // ────────────────────────────────────────────────────────────────────────

  // ── Mock response for POC ────────────────────────────────────────────────
  const today   = new Date();
  const in3days = new Date(today); in3days.setDate(today.getDate() + 3);
  const in5days = new Date(today); in5days.setDate(today.getDate() + 5);
  const in12days= new Date(today); in12days.setDate(today.getDate() + 12);

  const mockBills = [
    {
      id:          'bill-001',
      type:        'Municipal Fee',
      description: 'City Waste Management Fee',
      amount:      85.00,
      due_date:    in3days.toISOString().split('T')[0],
      status:      'due_soon',
      urgent:      true,
    },
    {
      id:          'bill-002',
      type:        'HOA',
      description: 'Monthly HOA Fee',
      amount:      350.00,
      due_date:    in5days.toISOString().split('T')[0],
      status:      'due_soon',
      urgent:      false,
    },
    {
      id:          'bill-003',
      type:        'Property Tax',
      description: 'Q2 Property Tax Installment',
      amount:      1200.00,
      due_date:    in12days.toISOString().split('T')[0],
      status:      'pending',
      urgent:      false,
    },
  ];

  const totalDue = mockBills
    .filter((b) => b.status === 'due_soon')
    .reduce((sum, b) => sum + b.amount, 0);

  const alerts = mockBills
    .filter((b) => b.status === 'due_soon')
    .map((b) => ({
      message: `⚠️ ${b.type} of $${b.amount.toFixed(2)} due on ${b.due_date}`,
      billId:  b.id,
      urgent:  b.urgent,
    }));

  return NextResponse.json({
    scannedAt:  new Date().toISOString(),
    propertyId: propertyId ?? 'all',
    bills:      mockBills,
    alerts,
    summary: {
      totalBills:   mockBills.length,
      dueSoon:      mockBills.filter((b) => b.status === 'due_soon').length,
      overdue:      mockBills.filter((b) => b.status === 'overdue').length,
      totalDueNow:  totalDue,
    },
  });
}
