export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const pass = process.env.IRIS_PASSWORD;
  if (!pass || decodeURIComponent(req.headers['x-iris-pass'] || '') !== pass) return res.status(401).end();
  const part = p => p.type === 'image'
    ? { inline_data: { mime_type: p.source.media_type, data: p.source.data } }
    : { text: p.text };
  const contents = req.body.messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: typeof m.content === 'string' ? [{ text: m.content }] : m.content.map(part)
  }));
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({ contents })
  });
  const data = await r.json();
  if (!r.ok) { console.error(data); return res.status(r.status).end(); }
  const text = (data.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
  if (!text) { console.error(data); return res.status(502).end(); }
  res.json({ text });
}
