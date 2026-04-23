// /api/quote.js
// Proxies Finnhub /quote endpoint — hides FINNHUB_KEY from the browser.

export default async function handler(req, res) {
  const ticker = (req.query.ticker || '').toUpperCase().replace(/[^A-Z0-9.\-]/g, '');
  if (!ticker || ticker.length > 10) {
    return res.status(400).json({ error: 'Invalid ticker' });
  }

  const key = process.env.FINNHUB_KEY;
  if (!key) {
    console.error('FINNHUB_KEY not configured in env');
    return res.status(500).json({ error: 'Server misconfigured' });
  }

  try {
    const url = `https://finnhub.io/api/v1/quote?symbol=${ticker}&token=${key}`;
    const r = await fetch(url);
    if (!r.ok) {
      return res.status(r.status).json({ error: `Finnhub returned ${r.status}` });
    }
    const data = await r.json();
    if (!data.c || data.c === 0) {
      return res.status(404).json({ error: 'No quote data', ticker });
    }
    return res.status(200).json({
      ticker,
      price: data.c,
      change: data.d || 0,
      changePct: data.dp || 0,
      prevClose: data.pc,
      dayHigh: data.h,
      dayLow: data.l,
      open: data.o
    });
  } catch (err) {
    console.error('quote handler error:', err);
    return res.status(500).json({ error: 'Fetch failed', detail: err.message });
  }
}
