// /api/analyze.js
// Proxies Anthropic API calls — hides ANTHROPIC_API_KEY from the browser.
// Accepts a prompt and max_tokens, returns parsed JSON or text.

export default async function handler(req, res) {
  // Only POST allowed
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error('ANTHROPIC_API_KEY not configured in env');
    return res.status(500).json({ error: 'Server misconfigured' });
  }

  try {
    const { prompt, max_tokens = 1500, model = 'claude-opus-4-5' } = req.body || {};

    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Missing prompt' });
    }

    // Cap max_tokens to prevent abuse
    const safeMaxTokens = Math.min(Math.max(parseInt(max_tokens) || 1500, 100), 4000);

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model,
        max_tokens: safeMaxTokens,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Anthropic API error:', response.status, errText);
      return res.status(response.status).json({
        error: `Anthropic API error: ${response.status}`,
        detail: errText.slice(0, 300)
      });
    }

    const data = await response.json();
    const raw = data.content.map(b => b.text || '').join('');
    return res.status(200).json({ text: raw });

  } catch (err) {
    console.error('analyze handler error:', err);
    return res.status(500).json({ error: 'Internal error', detail: err.message });
  }
}
