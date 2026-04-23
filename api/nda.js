// /api/nda.js
// Receives a signed NDA from the demo, emails it to you via Resend.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const resendKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.NOTIFICATION_EMAIL;
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';

  if (!resendKey || !toEmail) {
    console.error('RESEND_API_KEY or NOTIFICATION_EMAIL not configured');
    // Return success anyway so user isn't blocked
    return res.status(200).json({ ok: true, mode: 'silent' });
  }

  try {
    const { name, email, company, signature, date, timestamp, userAgent } = req.body || {};

    if (!name || !email || !signature) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const subject = `🔐 NDA Signed — Trading Floor Beta — ${name}`;
    const htmlBody = `
      <div style="font-family: -apple-system, sans-serif; max-width: 600px;">
        <h2 style="color: #0f0f0d;">New NDA Signed</h2>
        <table style="border-collapse: collapse; width: 100%; margin-top: 16px;">
          <tr><td style="padding: 8px 12px; background: #f5f5f0; font-weight: 600;">Name</td><td style="padding: 8px 12px;">${escapeHtml(name)}</td></tr>
          <tr><td style="padding: 8px 12px; background: #f5f5f0; font-weight: 600;">Email</td><td style="padding: 8px 12px;">${escapeHtml(email)}</td></tr>
          <tr><td style="padding: 8px 12px; background: #f5f5f0; font-weight: 600;">Company</td><td style="padding: 8px 12px;">${escapeHtml(company || 'Not specified')}</td></tr>
          <tr><td style="padding: 8px 12px; background: #f5f5f0; font-weight: 600;">Signature</td><td style="padding: 8px 12px; font-family: 'Brush Script MT', cursive; font-size: 18px;">${escapeHtml(signature)}</td></tr>
          <tr><td style="padding: 8px 12px; background: #f5f5f0; font-weight: 600;">Date</td><td style="padding: 8px 12px;">${escapeHtml(date)}</td></tr>
          <tr><td style="padding: 8px 12px; background: #f5f5f0; font-weight: 600;">Timestamp</td><td style="padding: 8px 12px; font-family: monospace; font-size: 12px;">${escapeHtml(timestamp)}</td></tr>
        </table>
        <details style="margin-top: 20px;">
          <summary style="cursor: pointer; color: #666; font-size: 12px;">User agent (legal record)</summary>
          <pre style="font-size: 10px; color: #888; word-wrap: break-word; white-space: pre-wrap;">${escapeHtml(userAgent || '')}</pre>
        </details>
      </div>
    `;

    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: `Trading Floor <${fromEmail}>`,
        to: [toEmail],
        subject,
        html: htmlBody
      })
    });

    if (!r.ok) {
      const errText = await r.text();
      console.error('Resend NDA email failed:', r.status, errText);
      // Still return success so user can proceed
      return res.status(200).json({ ok: true, emailDelivered: false });
    }

    return res.status(200).json({ ok: true, emailDelivered: true });
  } catch (err) {
    console.error('nda handler error:', err);
    return res.status(200).json({ ok: true, emailDelivered: false });
  }
}

function escapeHtml(s) {
  if (!s) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
