// Supabase Edge Function: saves an admin's accept/decline on a VIP booking, then
// emails the guest the answer via Resend.
//
// Called from /admin/bookings with the admin's login. The status change runs AS
// that admin (their JWT) through admin_set_booking, so is_admin() guards it and no
// service-role key is needed. The email is best-effort: if it fails, the status is
// still saved and the response says emailed: false.
//
// Secrets (shared with send-invoice):
//   RESEND_API_KEY      required
//   INVOICE_FROM        required, sender
//   INVOICE_REPLY_TO    optional, where guest replies go
//   INVOICE_BUSINESS    optional (default "MBO Nights")
//   ALLOWED_ORIGIN      optional, browser origin allowed by CORS
// SUPABASE_URL and SUPABASE_ANON_KEY are provided automatically.

import { createClient } from 'npm:@supabase/supabase-js@2'

type Booking = {
  ref: string
  title: string
  name: string
  email: string | null
  partySize: number
  note: string | null
  status: 'new' | 'confirmed' | 'declined'
}

const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN')?.trim() || 'https://www.morebandsontheway.com',
  Vary: 'Origin',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const env = (k: string, fallback = '') => Deno.env.get(k)?.trim() || fallback

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** Plain lines of the accept/decline email; same wording as the admin's WhatsApp message. */
function lines(b: Booking) {
  const about = `${b.ref} for ${b.title} (${b.partySize} people${b.note ? `, ${b.note}` : ''})`
  return [
    `Hi ${b.name.split(/\s+/)[0]},`,
    '',
    b.status === 'confirmed'
      ? `Your VIP request ${about} is accepted. Show this reference at the door. See you there!`
      : `Sorry, we can’t fit your VIP request ${about} this time.`,
    '',
    env('INVOICE_BUSINESS', 'MBO Nights'),
  ]
}

async function emailGuest(b: Booking) {
  const apiKey = env('RESEND_API_KEY')
  const from = env('INVOICE_FROM')
  if (!apiKey || !from || !b.email) return false
  const replyTo = env('INVOICE_REPLY_TO')
  const body = lines(b)
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      // Same booking + same answer = one email, even on a double click.
      'Idempotency-Key': `booking-${b.ref}-${b.status}`,
    },
    body: JSON.stringify({
      from,
      to: [b.email],
      ...(replyTo ? { reply_to: replyTo } : {}),
      subject: `VIP request ${b.ref} ${b.status === 'confirmed' ? 'accepted' : 'declined'} · ${b.title}`,
      text: body.join('\n'),
      html: `<p>${body.map(esc).join('<br>')}</p>`,
    }),
  })
  if (!res.ok) console.error('[set-booking] resend', res.status, await res.text().catch(() => ''))
  return res.ok
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405)

  const auth = req.headers.get('Authorization') ?? ''
  if (!auth.startsWith('Bearer ')) return json({ error: 'Sign in again.' }, 401)

  let ref = ''
  let status = ''
  try {
    const body = await req.json()
    ref = String(body?.ref ?? '').trim()
    status = String(body?.status ?? '')
  } catch {
    /* fall through */
  }
  if (!ref || !status) return json({ error: 'Missing booking reference or status.' }, 400)

  // Runs as the signed-in admin; admin_set_booking refuses anyone else.
  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  })
  const { data, error } = await db.rpc('admin_set_booking', { p_ref: ref, p_status: status })
  if (error) {
    // P0001 = a message raised on purpose by our SQL; safe to show.
    if (error.code === 'P0001') return json({ error: error.message }, 400)
    console.error('[set-booking] rpc', error)
    return json({ error: 'Something went wrong. Try again.' }, 500)
  }

  const booking = data as Booking
  let emailed = false
  if (booking.status !== 'new') {
    try {
      emailed = await emailGuest(booking)
    } catch (err) {
      console.error('[set-booking] email', err)
    }
  }
  return json({ booking, emailed })
})
