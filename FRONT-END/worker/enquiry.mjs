// "Start a project": the answers go straight to the business inbox. Cloudflare Turnstile keeps bots out.
// It is at /enquiry/send, not under /api/: on mediagroots.com that belongs to another system (Frappe).
//   GET   tells the form whether sending works, with the public Turnstile key
//   POST  { name, organisation, service, phone, email, token }
// Until it is set up (README.md) the form opens the visitor's own email app, as it did before.
const FIELDS = { name: 80, organisation: 120, service: 80, phone: 20, email: 120 };
const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function enquiry(request, env) {
  const ready = env.EMAIL && env.TURNSTILE_SITEKEY && env.TURNSTILE_SECRET;
  if (request.method === 'GET') return reply({ sitekey: ready ? env.TURNSTILE_SITEKEY : null });
  if (request.method !== 'POST') return reply({ error: 'Not found.' }, 404);
  if (!ready) return reply({ error: 'Sending is not set up.' }, 503);
  if (Number(request.headers.get('Content-Length')) > 10000) return reply({ error: 'Too long.' }, 413);

  const d = await request.json().catch(() => null), v = {};
  for (const [field, max] of Object.entries(FIELDS)) {
    // One line each: a line break could pass for another field or a mail header.
    v[field] = typeof d?.[field] === 'string' ? d[field].replace(/[\x00-\x1f\x7f]+/g, ' ').trim() : '';
    if (!v[field] || v[field].length > max) return reply({ error: 'Please fill in every field.' }, 400);
  }
  if (!/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(v.email)) return reply({ error: 'Please check the email address.' }, 400);

  try {
    const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: String(d.token || ''), remoteip: request.headers.get('CF-Connecting-IP') || undefined }),
    });
    if (!(await check.json()).success) return reply({ error: 'The check that you are not a robot did not pass. Please try again.' }, 403);
    await env.EMAIL.send({
      to: env.ENQUIRY_TO, from: { email: env.ENQUIRY_FROM, name: 'MediaGroots website' }, replyTo: v.email,
      subject: `Project enquiry: ${v.organisation}`,
      text: `New project enquiry\n\nName: ${v.name}\nOrganisation: ${v.organisation}\nService: ${v.service}\nPhone: ${v.phone}\nEmail: ${v.email}\n\nReply to this email to answer ${v.name}.`,
    });
    return reply({ sent: true });
  } catch (e) {
    console.error('enquiry not sent:', e.code || '', e.message);
    return reply({ error: 'It could not be sent.' }, 502);
  }
}
