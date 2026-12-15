// Supabase Edge Function: saves a guest's VIP booking request, emails staff an
// alert and emails the guest that it was received.
//
// Called by guests (no login). The booking goes through the create_booking SQL
// function with the anon key, so validation and rate limits live in SQL and no
// service-role key is needed. Both emails are best-effort: if Resend fails, the
// booking is still saved and shows in /admin/bookings.
//
// Deploy without JWT checks (guests have no login):
//   supabase functions deploy create-booking --no-verify-jwt
//
// Secrets (supabase secrets set KEY=value):
//   RESEND_API_KEY      required (shared with send-invoice)
//   INVOICE_FROM        required, sender (shared with send-invoice)
//   BOOKING_ALERT_TO    required, comma-separated staff emails
//   INVOICE_REPLY_TO    optional, where guest replies go (shared with send-invoice)
//   INVOICE_BUSINESS    optional (default "MBO Nights")
//   ALLOWED_ORIGIN      optional, same as send-invoice
//   SITE_URL            optional, for the dashboard link (default https://morebandsontheway.com)

import { createClient } from 'npm:@supabase/supabase-js@2'

type Booking = {
  ref: string
  title: string
  name: string
  phone: string
  email: string
  partySize: number
  note: string | null
}

const LIVE_ORIGIN = Deno.env.get('ALLOWED_ORIGIN')?.trim() || 'https://www.morebandsontheway.com'
// Local dev servers may call it too: this endpoint is public anyway (CORS only limits browsers).
const isAllowed = (o: string) => o === LIVE_ORIGIN || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)

const corsFor = (req: Request) => {
  const origin = req.headers.get('Origin') ?? ''
  return {
    'Access-Control-Allow-Origin': isAllowed(origin) ? origin : LIVE_ORIGIN,
    Vary: 'Origin',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  }
}

const reply = (cors: Record<string, string>) => (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const env = (k: string, fallback = '') => Deno.env.get(k)?.trim() || fallback

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

async function alertStaff(b: Booking) {
  const apiKey = env('RESEND_API_KEY')
  const from = env('INVOICE_FROM')
  const to = env('BOOKING_ALERT_TO').split(',').map((s) => s.trim()).filter(Boolean)
  if (!apiKey || !from || to.length === 0) {
    console.error('[create-booking] alert skipped: RESEND_API_KEY / INVOICE_FROM / BOOKING_ALERT_TO not set')
    return
  }
  const site = env('SITE_URL', 'https://morebandsontheway.com').replace(/\/$/, '')
  const lines = [
    `Event: ${b.title}`,
    `Name: ${b.name}`,
    `Phone: +267 ${b.phone}`,
    `Email: ${b.email}`,
    `Party size: ${b.partySize}`,
    ...(b.note ? [`Note: ${b.note}`] : []),
    '',
    `Answer it: ${site}/admin/bookings`,
  ]
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': `booking-${b.ref}`,
    },
    body: JSON.stringify({
      from,
      to,
      subject: `New VIP request ${b.ref}: ${b.name}, ${b.partySize} people`,
      text: lines.join('\n'),
      html: `<p>${lines.map(esc).join('<br>')}</p>`,
    }),
  })
  if (!res.ok) console.error('[create-booking] resend', res.status, await res.text().catch(() => ''))
}

/** Anyone can type any address here, so the email carries no guest-written text (name, note). */
async function emailGuest(b: Booking) {
  const apiKey = env('RESEND_API_KEY')
  const from = env('INVOICE_FROM')
  if (!apiKey || !from) {
    console.error('[create-booking] guest email skipped: RESEND_API_KEY / INVOICE_FROM not set')
    return
  }
  const replyTo = env('INVOICE_REPLY_TO')
  const lines = [
    'Hi,',
    '',
    `We received your VIP request for ${b.title}.`,
    `Reference: ${b.ref}`,
    `Party size: ${b.partySize}`,
    '',
    'Please note: 1 bottle allows 4 people inside VIP.',
    '',
    'Your space is not confirmed yet. We’ll contact you with an answer.',
    '',
    env('INVOICE_BUSINESS', 'MBO Nights'),
  ]
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': `booking-${b.ref}-received`,
    },
    body: JSON.stringify({
      from,
      to: [b.email],
      ...(replyTo ? { reply_to: replyTo } : {}),
      subject: `VIP request ${b.ref} received · ${b.title}`,
      text: lines.join('\n'),
      html: `<p>${lines.map(esc).join('<br>')}</p>`,
    }),
  })
  if (!res.ok) console.error('[create-booking] resend guest', res.status, await res.text().catch(() => ''))
}

Deno.serve(async (req) => {
  const cors = corsFor(req)
  const json = reply(cors)
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405)

  let body: Record<string, unknown> = {}
  try {
    body = (await req.json()) ?? {}
  } catch {
    return json({ error: 'Bad request.' }, 400)
  }

  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), { auth: { persistSession: false } })
  const { data, error } = await db.rpc('create_booking', {
    p_event: String(body.eventId ?? ''),
    p_name: String(body.name ?? ''),
    p_phone: String(body.phone ?? ''),
    p_email: String(body.email ?? ''),
    p_party: Number(body.partySize) || 0,
    p_note: String(body.note ?? ''),
  })
  if (error) {
    // P0001 = a message raised on purpose by our SQL; safe to show.
    if (error.code === 'P0001') return json({ error: error.message }, 400)
    console.error('[create-booking] rpc', error)
    return json({ error: 'Something went wrong. Try again.' }, 500)
  }

  const booking = data as Booking
  // Settled, not all: one email failing must not stop the other or lose the booking reply.
  for (const sent of await Promise.allSettled([alertStaff(booking), emailGuest(booking)])) {
    if (sent.status === 'rejected') console.error('[create-booking] email', sent.reason)
  }
  return json({ booking })
})
