// Vercel serverless function: receives the quote form and emails it to Thomas through Resend.
// Needs three environment variables in Vercel (Project > Settings > Environment Variables):
//   RESEND_API_KEY   - from resend.com > API Keys
//   QUOTE_TO_EMAIL   - where requests go, e.g. ThomasCreasman32101@icloud.com
//   QUOTE_FROM_EMAIL - a sender on the domain verified in Resend, e.g.
//                      "Creasman Website <quotes@creasmanexcavation.net>"

const MAX_PHOTOS = 6;

const esc = (s) =>
  String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (v, max) => String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').trim().slice(0, max);

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const key = process.env.RESEND_API_KEY;
  const to = process.env.QUOTE_TO_EMAIL;
  const from = process.env.QUOTE_FROM_EMAIL;
  if (!key || !to || !from) {
    console.error('Quote form: RESEND_API_KEY, QUOTE_TO_EMAIL or QUOTE_FROM_EMAIL is not set.');
    return res.status(500).json({ error: 'Email is not set up yet.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  body = body || {};

  // Spam trap: real visitors never see or fill the hidden "company" field.
  if (body.company) return res.status(200).json({ ok: true });

  const name = clean(body.name, 120);
  const phone = clean(body.phone, 40);
  const email = clean(body.email, 160);
  const address = clean(body.address, 240);
  const county = clean(body.county, 60);
  const when = clean(body.when, 60);
  const details = String(body.details == null ? '' : body.details).trim().slice(0, 4000);
  const types = (Array.isArray(body.types) ? body.types : []).map((t) => clean(t, 60)).filter(Boolean).slice(0, 20);

  if (!name || !phone || !address || !types.length) {
    return res.status(400).json({ error: 'Missing required fields.' });
  }
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const photos = (Array.isArray(body.photos) ? body.photos : [])
    .filter((p) => p && typeof p.content === 'string' && /^[A-Za-z0-9+/=]+$/.test(p.content))
    .slice(0, MAX_PHOTOS)
    .map((p, i) => ({
      filename: (clean(p.filename, 80).replace(/[^\w.\- ]/g, '_') || `photo-${i + 1}.jpg`).replace(/(\.jpe?g)?$/i, '.jpg'),
      content: p.content,
    }));

  const rows = [
    ['Name', name],
    ['Phone', phone],
    ['Email', email || 'Not given'],
    ['Property address', address],
    ['County', county || 'Not given'],
    ['When to start', when || 'Not given'],
    ['Work needed', types.join(', ')],
  ];
  const html =
    `<h2 style="margin:0 0 12px;font-family:Arial,sans-serif">New quote request from the website</h2>` +
    `<table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:15px">` +
    rows.map(([k, v]) => `<tr><td style="font-weight:bold;vertical-align:top">${esc(k)}</td><td>${esc(v)}</td></tr>`).join('') +
    `</table>` +
    `<p style="font-family:Arial,sans-serif;font-size:15px"><strong>About the project</strong><br>${details ? esc(details).replace(/\n/g, '<br>') : 'No details given.'}</p>` +
    `<p style="font-family:Arial,sans-serif;font-size:15px">${photos.length ? `${photos.length} site photo${photos.length === 1 ? '' : 's'} attached.` : 'No photos attached.'}</p>` +
    `<p style="font-family:Arial,sans-serif;font-size:13px;color:#666">Call them back at <a href="tel:${esc(phone.replace(/[^\d+]/g, ''))}">${esc(phone)}</a>${validEmail ? ' or just reply to this email' : ''}.</p>`;
  const text =
    'New quote request from the website\n\n' +
    rows.map(([k, v]) => `${k}: ${v}`).join('\n') +
    `\n\nAbout the project:\n${details || 'No details given.'}\n\n` +
    (photos.length ? `${photos.length} site photo(s) attached.\n` : 'No photos attached.\n');

  const payload = {
    from,
    to: to.split(',').map((s) => s.trim()).filter(Boolean),
    subject: `Quote request: ${types.slice(0, 3).join(', ')}${types.length > 3 ? '…' : ''} – ${name}`,
    html,
    text,
  };
  if (validEmail) payload.reply_to = email;
  if (photos.length) payload.attachments = photos;

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!r.ok) {
      console.error('Resend error', r.status, await r.text());
      return res.status(502).json({ error: 'Could not send the request.' });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Quote form send failed', err);
    return res.status(502).json({ error: 'Could not send the request.' });
  }
};
