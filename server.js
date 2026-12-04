const express = require('express');
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '50kb' }));
app.use(express.static('public'));

const KEY = process.env.OPENROUTER_API_KEY;
const MODEL = process.env.MODEL || 'openrouter/free';
const SYSTEM = 'Tum Agni AI ho, ek dostana aur helpful general-purpose chatbot. User jis bhasha me likhe (Hindi, Hinglish, English) usi me jawab do. Jawab saaf aur kaam ke rakho.';

const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now > h.reset) { hits.set(ip, { n: 1, reset: now + 10 * 60 * 1000 }); return false; }
  h.n++;
  return h.n > 20;
}

app.post('/api/chat', async (req, res) => {
  if (!KEY) return res.status(500).json({ error: 'Server me API key set nahi hai.' });
  if (limited(req.ip)) return res.status(429).json({ error: 'Bahut zyada messages. Thodi der baad try karo.' });

  const raw = Array.isArray(req.body.messages) ? req.body.messages : [];
  const messages = raw
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-20)
    .map(m => ({ role: m.role, content: m.content.slice(0, 4000) }));
  if (!messages.length || messages[messages.length - 1].role !== 'user')
    return res.status(400).json({ error: 'Message nahi mila.' });

  try {
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + KEY,
        'Content-Type': 'application/json',
        'X-Title': 'Agni AI'
      },
      body: JSON.stringify({ model: MODEL, messages: [{ role: 'system', content: SYSTEM }, ...messages] })
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: (data.error && data.error.message) || 'AI se jawab nahi aaya.' });
    const reply = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!reply) return res.status(502).json({ error: 'Khaali jawab aaya. Dobara try karo.' });
    res.json({ reply });
  } catch (e) {
    res.status(500).json({ error: 'Server error. Dobara try karo.' });
  }
});

app.listen(process.env.PORT || 3000, () => console.log('Agni AI chal raha hai'));
