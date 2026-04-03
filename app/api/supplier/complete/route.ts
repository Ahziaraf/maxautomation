import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/supplier/complete
 * Accepts multipart/form-data:
 *   ticketId  — UUID
 *   finalCost — number
 *   notes     — string
 *   photos    — File[] (images)
 *
 * In production:
 *   1. Upload photos to S3 / Cloudinary → get URLs
 *   2. UPDATE tickets SET status='closed', final_cost=…, completion_notes=…,
 *        completion_photo_urls=…, completed_by=…, resolved_at=NOW()
 *   3. INSERT INTO expense_reports (…)
 *   4. Fire n8n webhook to notify owner (email/Slack)
 */
export async function POST(req: NextRequest) {
  try {
    const form      = await req.formData();
    const ticketId  = form.get('ticketId') as string;
    const finalCost = parseFloat(form.get('finalCost') as string);
    const notes     = (form.get('notes') as string) ?? '';
    const photos    = form.getAll('photos') as File[];

    if (!ticketId || isNaN(finalCost)) {
      return NextResponse.json({ error: 'ticketId and finalCost are required' }, { status: 400 });
    }

    // ── Photo upload (mock) ──────────────────────────────────────────────
    // In production: upload each File to S3 and collect the returned URLs.
    const photoUrls: string[] = photos.map((_, i) =>
      `https://storage.example.com/repairs/${ticketId}/photo_${i + 1}.jpg`,
    );

    // ── DB update (mock) ─────────────────────────────────────────────────
    // In production, replace the block below with your DB client:
    //
    // await db.query(`
    //   UPDATE tickets
    //   SET status = 'closed',
    //       final_cost = $1,
    //       completion_notes = $2,
    //       completion_photo_urls = $3::jsonb,
    //       resolved_at = NOW()
    //   WHERE id = $4
    // `, [finalCost, notes, JSON.stringify(photoUrls), ticketId]);
    //
    // await db.query(`
    //   INSERT INTO expense_reports (property_id, ticket_id, type, amount, description)
    //   SELECT property_id, id, 'repair_completed', $1, $2
    //   FROM tickets WHERE id = $3
    // `, [finalCost, notes || 'Repair completed by supplier', ticketId]);

    // ── Notify owner via n8n webhook (mock) ─────────────────────────────
    // await fetch(process.env.N8N_REPAIR_COMPLETE_WEBHOOK!, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ ticketId, finalCost, notes, photoUrls }),
    // });

    console.log('[supplier/complete]', { ticketId, finalCost, notes, photoCount: photos.length });

    return NextResponse.json({
      success:  true,
      ticketId,
      finalCost,
      photoUrls,
      message: 'Job marked complete. Owner dashboard updated.',
    });
  } catch (err) {
    console.error('[supplier/complete] error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
