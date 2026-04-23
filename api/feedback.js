// /api/feedback.js
// Receives the full session log + feedback ratings when a tester submits feedback.
// Emails you a beautifully formatted summary via Resend.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const resendKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.NOTIFICATION_EMAIL;
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';

  if (!resendKey || !toEmail) {
    return res.status(200).json({ ok: true, mode: 'silent' });
  }

  try {
    const session = req.body || {};
    const ndaName = session.nda?.name || 'Unknown tester';
    const ndaEmail = session.nda?.email || 'no-email';

    const subject = `📝 Feedback received — Trading Floor — ${ndaName}`;
    const htmlBody = buildFeedbackEmail(session);

    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: `Trading Floor <${fromEmail}>`,
        to: [toEmail],
        replyTo: ndaEmail !== 'no-email' ? ndaEmail : undefined,
        subject,
        html: htmlBody
      })
    });

    if (!r.ok) {
      const errText = await r.text();
      console.error('Resend feedback email failed:', r.status, errText);
      return res.status(200).json({ ok: true, emailDelivered: false });
    }

    return res.status(200).json({ ok: true, emailDelivered: true });
  } catch (err) {
    console.error('feedback handler error:', err);
    return res.status(200).json({ ok: true, emailDelivered: false });
  }
}

function buildFeedbackEmail(s) {
  const fb = s.feedback || {};
  const nda = s.nda || {};
  const ai = s.aiResult || {};
  const picks = ai.picks || [];
  const wildCards = ai.wildCards || [];
  const calc = s.calcResult;
  const perf = s.performance;

  const ratingBar = (n) => {
    if (!n) return '<span style="color: #999;">—</span>';
    const filled = '★'.repeat(n);
    const empty = '☆'.repeat(5 - n);
    const color = n >= 4 ? '#2e7d32' : n >= 3 ? '#c47600' : '#b3261e';
    return `<span style="color: ${color}; font-size: 16px;">${filled}${empty}</span> <span style="color: #666; font-size: 12px;">${n}/5</span>`;
  };

  const cellLabel = 'padding: 6px 10px; background: #f5f5f0; font-weight: 600; vertical-align: top; border-bottom: 1px solid #eee;';
  const cellValue = 'padding: 6px 10px; vertical-align: top; border-bottom: 1px solid #eee;';

  let pickRows = picks.map((p, i) => {
    const live = p.liveQuote ? `$${p.liveQuote.price.toFixed(2)} (${p.liveQuote.change >= 0 ? '+' : ''}${p.liveQuote.changePct.toFixed(2)}%)` : 'no live data';
    const pred = p.predictive ? `${p.predictive.outlook} · S$${p.predictive.support} R$${p.predictive.resistance}` : '—';
    return `
      <tr>
        <td style="${cellValue}"><b>${i+1}. ${escapeHtml(p.ticker)}</b> <span style="color:#666;">— ${escapeHtml(p.name)}</span><br><span style="font-size:11px;color:#666;">${escapeHtml(p.tag)} · ${escapeHtml(p.horizon)} · ${escapeHtml(p.riskLevel)} risk</span></td>
        <td style="${cellValue}font-family:monospace;font-size:12px;">${escapeHtml(live)}</td>
        <td style="${cellValue}font-size:12px;">${escapeHtml(pred)}</td>
      </tr>
      <tr><td colspan="3" style="padding: 4px 10px 12px; font-size: 12px; color: #555; border-bottom: 1px solid #eee;">${escapeHtml(p.reason)}</td></tr>
    `;
  }).join('');

  let wildRows = wildCards.map((p, i) => {
    const live = p.liveQuote ? `$${p.liveQuote.price.toFixed(2)} (${p.liveQuote.change >= 0 ? '+' : ''}${p.liveQuote.changePct.toFixed(2)}%)` : 'no live data';
    const pred = p.predictive ? `${p.predictive.outlook} · S$${p.predictive.support} R$${p.predictive.resistance}` : '—';
    return `
      <tr>
        <td style="${cellValue}"><b>⚡ ${escapeHtml(p.ticker)}</b> <span style="color:#666;">— ${escapeHtml(p.name)}</span><br><span style="font-size:11px;color:#666;">${escapeHtml(p.tag)} · ${escapeHtml(p.horizon)} · ${escapeHtml(p.riskLevel)} risk</span></td>
        <td style="${cellValue}font-family:monospace;font-size:12px;">${escapeHtml(live)}</td>
        <td style="${cellValue}font-size:12px;">${escapeHtml(pred)}</td>
      </tr>
      <tr><td colspan="3" style="padding: 4px 10px 4px; font-size: 12px; color: #555;">${escapeHtml(p.reason)}</td></tr>
      ${p.wildCardReason ? `<tr><td colspan="3" style="padding: 0 10px 12px; font-size: 11px; color: #c47600; border-bottom: 1px solid #eee;"><b>Why this one:</b> ${escapeHtml(p.wildCardReason)}</td></tr>` : ''}
    `;
  }).join('');

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; max-width: 720px; color: #0f0f0d;">
      <h2 style="margin: 0 0 4px;">New beta feedback received</h2>
      <p style="color: #666; margin: 0 0 24px;">From <b>${escapeHtml(nda.name || 'Unknown')}</b> &lt;${escapeHtml(nda.email || '?')}&gt; · ${escapeHtml(nda.company || 'no company')}</p>

      <h3 style="margin: 24px 0 8px; padding-bottom: 6px; border-bottom: 2px solid #ffaa00;">Feedback ratings</h3>
      <table style="border-collapse: collapse; width: 100%;">
        <tr><td style="${cellLabel}">Picks fit goals</td><td style="${cellValue}">${ratingBar(fb.picksRating)}</td></tr>
        <tr><td style="${cellLabel}">Wild cards interesting</td><td style="${cellValue}">${ratingBar(fb.wildcardsRating)}</td></tr>
        <tr><td style="${cellLabel}">Performance view useful</td><td style="${cellValue}">${ratingBar(fb.perfRating)}</td></tr>
        <tr><td style="${cellLabel}">Predictive analysis useful</td><td style="${cellValue}">${ratingBar(fb.predictRating)}</td></tr>
        <tr><td style="${cellLabel}">Risk calc useful</td><td style="${cellValue}">${ratingBar(fb.calcRating)}</td></tr>
        <tr><td style="${cellLabel}">Would switch brokerage</td><td style="${cellValue}">${ratingBar(fb.switchRating)}</td></tr>
      </table>

      ${fb.note ? `
        <h3 style="margin: 24px 0 8px; padding-bottom: 6px; border-bottom: 2px solid #ffaa00;">Open feedback</h3>
        <div style="background: #fffaee; border-left: 3px solid #ffaa00; padding: 14px 18px; font-size: 14px; line-height: 1.6;">${escapeHtml(fb.note).replace(/\n/g, '<br>')}</div>
      ` : ''}

      <h3 style="margin: 24px 0 8px; padding-bottom: 6px; border-bottom: 2px solid #ffaa00;">Investor profile</h3>
      <pre style="background: #f5f5f0; padding: 14px; font-size: 12px; line-height: 1.6; white-space: pre-wrap; font-family: monospace; border-radius: 4px;">${escapeHtml(s.profile || 'Not provided')}</pre>

      ${ai.profileType ? `
        <h3 style="margin: 24px 0 8px; padding-bottom: 6px; border-bottom: 2px solid #ffaa00;">Generated archetype</h3>
        <p><b style="font-size: 16px;">${escapeHtml(ai.profileType)}</b> — ${escapeHtml(ai.riskLabel)} (${ai.riskScore}/100)</p>
        <p style="color: #555; font-size: 13px;">${escapeHtml(ai.profileDescription)}</p>
      ` : ''}

      ${picks.length ? `
        <h3 style="margin: 24px 0 8px; padding-bottom: 6px; border-bottom: 2px solid #ffaa00;">Main picks (${picks.length})</h3>
        <table style="border-collapse: collapse; width: 100%; font-size: 13px;">
          <thead><tr style="background:#0f0f0d;color:#fff;"><th style="padding:8px 10px;text-align:left;">Pick</th><th style="padding:8px 10px;text-align:left;">Live</th><th style="padding:8px 10px;text-align:left;">Outlook</th></tr></thead>
          <tbody>${pickRows}</tbody>
        </table>
      ` : ''}

      ${wildCards.length ? `
        <h3 style="margin: 24px 0 8px; padding-bottom: 6px; border-bottom: 2px solid #ffaa00;">Wild cards (${wildCards.length})</h3>
        <table style="border-collapse: collapse; width: 100%; font-size: 13px;">
          <thead><tr style="background:#0f0f0d;color:#fff;"><th style="padding:8px 10px;text-align:left;">Pick</th><th style="padding:8px 10px;text-align:left;">Live</th><th style="padding:8px 10px;text-align:left;">Outlook</th></tr></thead>
          <tbody>${wildRows}</tbody>
        </table>
      ` : ''}

      ${perf ? `
        <h3 style="margin: 24px 0 8px; padding-bottom: 6px; border-bottom: 2px solid #ffaa00;">Portfolio performance (${perf.range || '?'})</h3>
        <table style="border-collapse: collapse; width: 100%; font-size: 13px;">
          <tr><td style="${cellLabel}">Initial</td><td style="${cellValue}">$${Math.round(perf.capital).toLocaleString()}</td></tr>
          <tr><td style="${cellLabel}">Today</td><td style="${cellValue}">$${Math.round(perf.finalPortfolio).toLocaleString()} (${perf.totalReturn >= 0 ? '+' : ''}${perf.totalReturn.toFixed(1)}%)</td></tr>
          <tr><td style="${cellLabel}">SPY benchmark</td><td style="${cellValue}">${perf.spyReturn >= 0 ? '+' : ''}${perf.spyReturn.toFixed(1)}%</td></tr>
          ${perf.projection1Y ? `<tr><td style="${cellLabel}">Projected 1Y</td><td style="${cellValue}">$${Math.round(perf.projection1Y.expected).toLocaleString()} (range $${Math.round(perf.projection1Y.lower).toLocaleString()}–$${Math.round(perf.projection1Y.upper).toLocaleString()})</td></tr>` : ''}
        </table>
      ` : ''}

      ${calc ? `
        <h3 style="margin: 24px 0 8px; padding-bottom: 6px; border-bottom: 2px solid #ffaa00;">Risk calculator test</h3>
        <p><b>${escapeHtml(s.calcInput?.ticker || '?')}</b> · ${escapeHtml(s.calcInput?.direction || '?')} · entry $${s.calcInput?.entry} · position $${s.calcInput?.position}</p>
        <p>Score: <b>${calc.alignmentScore}/100</b> — ${escapeHtml(calc.verdict)}</p>
        <p style="font-size: 13px; color: #555;">${escapeHtml(calc.analysis)}</p>
      ` : ''}

      <p style="margin-top: 32px; color: #999; font-size: 11px; text-align: center;">Trading Floor beta · ${escapeHtml(s.timestamp || '')}</p>
    </div>
  `;
}

function escapeHtml(s) {
  if (s === null || s === undefined) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
