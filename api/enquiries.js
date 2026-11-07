export default function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { return res.status(400).json({ error: 'Invalid JSON body.' }); }
  }
  body = body || {};

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const contact = typeof body.contact === 'string' ? body.contact.trim() : '';
  const type = typeof body.type === 'string' ? body.type.trim() : '';

  if (!name || !contact) {
    return res.status(400).json({ error: 'Please provide your name and contact details.' });
  }

  const reference = 'MQ-' + Math.random().toString(36).slice(2, 8).toUpperCase();

  return res.status(200).json({
    ok: true,
    reference,
    message: 'Thank you. Your enquiry has reached Metechq.'
  });
}
