// /api/history.js
// Proxies Finnhub /stock/candle endpoint — hides FINNHUB_KEY from the browser.

export default async function handler(req, res) {
  const ticker = (req.query.ticker || '').toUpperCase().replace(/[^A-Z0-9.\-]/g, '');
  const days = Math.min(Math.max(parseInt(req.query.days) || 30, 1), 365);

  if (!ticker || ticker.length > 10) {
    return res.status(400).json({ error: 'Invalid ticker' });
  }

  const key = process.env.FINNHUB_KEY;
  if (!key) {
    return res.status(500).json({ error: 'Server misconfigured' });
  }

  try {
    const to = Math.floor(Date.now() / 1000);
    const from = to - (days * 24 * 60 * 60);
    const url = `https://finnhub.io/api/v1/stock/candle?symbol=${ticker}&resolution=D&from=${from}&to=${to}&token=${key}`;
    const r = await fetch(url);
    if (!r.ok) {
      return res.status(r.status).json({ error: `Finnhub returned ${r.status}` });
    }
    const data = await r.json();
    if (data.s !== 'ok' || !data.c || data.c.length < 2) {
      return res.status(404).json({ error: 'No history available', ticker });
    }
    return res.status(200).json({
      ticker,
      closes: data.c,
      timestamps: data.t.map(t => t * 1000)
    });
  } catch (err) {
    console.error('history handler error:', err);
    return res.status(500).json({ error: 'Fetch failed', detail: err.message });
  }
}
