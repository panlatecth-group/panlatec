// Supabase Edge Function: public RFQ intake, protected by Cloudflare Turnstile.
// Deploy with JWT verification OFF because customers do not sign in.
// Configure TURNSTILE_SECRET in Edge Function Secrets before publishing.
// Keep SUPABASE_SERVICE_ROLE_KEY / RESEND_API_KEY strictly server-side.
import { createClient } from 'npm:@supabase/supabase-js@2.57.0';

const ORIGIN = 'https://panlatecth-group.github.io';
const TO_EMAIL = 'panlatecth@gmail.com';
const allowedKeys = ['company','contact','email','phone','service','part','qty','due','detail'] as const;

function reply(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': ORIGIN,
      'Vary': 'Origin',
      'Cache-Control': 'no-store',
    },
  });
}
function val(x: unknown, max: number): string {
  return typeof x === 'string' ? x.trim().slice(0, max + 1) : '';
}
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': ORIGIN,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'content-type',
      'Access-Control-Max-Age': '600',
      'Vary': 'Origin',
    },
  });
  if (req.method !== 'POST') return reply({ ok: false, error: 'Method not allowed' }, 405);
  if (req.headers.get('origin') !== ORIGIN) return reply({ ok: false, error: 'Origin not allowed' }, 403);
  if (!req.headers.get('content-type')?.toLowerCase().startsWith('application/json'))
    return reply({ ok: false, error: 'Expected JSON' }, 415);
  const size = Number(req.headers.get('content-length') || 0);
  if (size > 12000) return reply({ ok: false, error: 'Request too large' }, 413);
  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 12000) return reply({ ok: false, error: 'Request too large' }, 413);
    body = JSON.parse(raw);
    if (!body || Array.isArray(body) || typeof body !== 'object') throw Error('Bad payload');
  } catch (_) { return reply({ ok: false, error: 'Invalid request' }, 400); }
  if (body.website) return reply({ ok: false, error: 'Rejected' }, 400);
  const company = val(body.company, 200), contact = val(body.contact, 200);
  const email = val(body.email, 320).toLowerCase(), detail = val(body.detail, 3000);
  const phone = val(body.phone, 60), part = val(body.part, 300);
  const service = val(body.service, 30), due = val(body.due, 10), qty = val(body.qty, 8);
  const token = val(body.request_token, 36), captcha = val(body.captcha_token, 4096);
  if (!company || company.length > 200 || !contact || contact.length > 200
      || !email || email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || !detail || detail.length > 3000 || !['Basic','Standard','Premium'].includes(service)
      || phone.length > 60 || part.length > 300
      || (qty && (!/^\d{1,8}$/.test(qty) || Number(qty) < 1))
      || (due && !/^\d{4}-\d{2}-\d{2}$/.test(due))
      || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(token))
    return reply({ ok: false, error: 'กรุณาตรวจสอบข้อมูลที่กรอก' }, 400);

  const turnstileSecret = Deno.env.get('TURNSTILE_SECRET');
  const sbUrl = Deno.env.get('SUPABASE_URL');
  // Prefer the legacy JWT service-role key while it is available. The Supabase
  // JS client can send that JWT as Authorization when calling the REST API.
  // New sb_secret_* keys must only be used with the apikey header; they are NOT JWTs.
  let serverKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  let useSecretHeader = false;
  if (!serverKey) {
    const secretKeys = Deno.env.get('SUPABASE_SECRET_KEYS');
    if (secretKeys) {
      try {
        const parsed = JSON.parse(secretKeys);
        if (typeof parsed.default === 'string' && parsed.default.startsWith('sb_secret_')) {
          serverKey = parsed.default;
          useSecretHeader = true;
        }
      } catch (_) { console.error('Invalid secret key environment configuration'); }
    }
  }
  if (!turnstileSecret || !sbUrl || !serverKey) {
    console.error('Required server configuration missing');
    return reply({ ok: false, error: 'ระบบยังไม่พร้อมใช้งาน' }, 503);
  }
  if (!captcha) return reply({ ok: false, error: 'กรุณายืนยันการป้องกันสแปม' }, 400);
  try {
    const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: turnstileSecret, response: captcha }),
    });
    const verdict = await verification.json();
    if (!verification.ok || !verdict.success || verdict.hostname !== 'panlatecth-group.github.io')
      return reply({ ok: false, error: 'การยืนยันความปลอดภัยไม่สำเร็จ กรุณาลองใหม่' }, 403);
  } catch (_) { return reply({ ok: false, error: 'ระบบยืนยันความปลอดภัยขัดข้อง' }, 503); }

  const db = createClient(sbUrl, serverKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    ...(useSecretHeader ? {
      global: { fetch: (input: RequestInfo | URL, init?: RequestInit) => {
        const headers = new Headers(init?.headers);
        headers.set('apikey', serverKey!);
        headers.delete('Authorization');
        return fetch(input, { ...init, headers });
      } }
    } : {})
  });
  const record = { request_token: token, company, contact, email, phone, service, part,
    qty: qty ? Number(qty) : null, due: due || null, detail };
  const { data, error } = await db.from('rfq_requests').insert(record).select('id').single();
  if (error) {
    if (error.code === '23505') {
      const existing = await db.from('rfq_requests').select('id').eq('request_token', token).maybeSingle();
      if (existing.data?.id) return reply({ ok: true, id: existing.data.id, duplicate: true });
    }
    console.error('RFQ insert failed', error.code);
    return reply({ ok: false, error: 'บันทึกคำขอไม่สำเร็จ กรุณาลองใหม่' }, 500);
  }
  const id = data.id;
  let emailStatus = 'Pending';
  const resendKey = Deno.env.get('RESEND_API_KEY');
  const resendFrom = Deno.env.get('RESEND_FROM');
  if (resendKey && resendFrom) {
    try {
      const mail = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: resendFrom, to: [TO_EMAIL], reply_to: email,
          subject: `PanlaTEC RFQ - ${service} - ${id.slice(0, 8)}`,
          text: `RFQ ID: ${id}\n` + allowedKeys.map(k => `${k}: ${String(record[k as keyof typeof record] ?? '-')}`).join('\n'),
        }),
      });
      emailStatus = mail.ok ? 'Sent' : 'Failed';
      if (!mail.ok) console.error('Resend rejected email', mail.status);
    } catch (_) { emailStatus = 'Failed'; }
    const update = await db.from('rfq_requests').update({email_status: emailStatus}).eq('id', id);
    if (update.error) console.error('Could not update email status', update.error.code);
  }
  return reply({ ok: true, id, email_status: emailStatus }, 201);
});
