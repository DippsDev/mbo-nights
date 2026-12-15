import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { requestBooking, TicketError, type Booking } from '../lib/tickets'

type Props = {
  onClose: () => void
  /** Event name, e.g. 'THAPONG THURSDAYS'. */
  title: string
  /** Event id, for VIP requests. */
  eventId: string
  /** Table phone numbers as shown, e.g. '+267 71 689 421'. Unused for VIP. */
  numbers?: string[]
  /** Book VIP spaces through a request form (goes to /admin/bookings) instead of phone numbers. */
  vip?: boolean
  /** Shown on the pass, e.g. '18 Dec 2026', '18:00', 'Red Room'. */
  date?: string
  time?: string
  venue?: string
  /** Opens the drinks menu; shown as the last line when set. */
  onMenu?: () => void
}

/** WhatsApp chat link with the booking message filled in. */
const whatsapp = (num: string, title: string, what: string) =>
  `https://wa.me/${num.replace(/\D/g, '')}?text=${encodeURIComponent(
    `Hi, I'd like to book ${what} for ${title}. I found you on the MBO official website.`,
  )}`

// Botswana mobiles start with 7 after +267; anything else is a landline with no WhatsApp.
// shortcut: guessed from the number, since a site can't check WhatsApp; list a landline that has WhatsApp Business here if one turns up.
const isMobile = (num: string) => /^2677\d{7}$/.test(num.replace(/\D/g, ''))

/** Table booking numbers in the drinks menu's overlay. Mobiles open a WhatsApp chat; landlines start a call. */
export default function ReserveDialog({ onClose, title, eventId, numbers = [], vip, date, time, venue, onMenu }: Props) {
  const what = vip ? 'a VIP space' : 'a table'
  const closeRef = usePassDialog(onClose)

  // Portal to <body> so it sits above the fixed site nav.
  return createPortal(
    <div
      className={`menu-deck reserve-dialog${vip ? ' reserve-dialog-vip' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reserve-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="menu-deck-head">
        <p className="kicker" id="reserve-title">
          Reserve {what}<span className="menu-deck-event"> · {title}</span>
        </p>
        <button ref={closeRef} className="btn ghost menu-deck-close" onClick={onClose}>
          Close
        </button>
      </div>
      {/* Boarding-pass card: route header and details above the tear line, booking lines below. */}
      <div className="reserve-pass-stack">
        <article className="reserve-pass">
          <div className="reserve-pass-top">
            <p className="reserve-pass-route" aria-hidden>
              <span>MBO</span>
              <span className="reserve-pass-arrow">→</span>
              <span>{vip ? 'VIP' : 'TABLE'}</span>
            </p>
            <p className="reserve-pass-sub">
              MBO Nights<span aria-hidden> • </span>
              {venue ?? 'Gaborone'}
            </p>
            <dl className="reserve-pass-field">
              <dt>Event</dt>
              <dd>{title}</dd>
            </dl>
            <div className="reserve-pass-grid">
              {date && (
                <dl className="reserve-pass-field">
                  <dt>Date</dt>
                  <dd>{date}</dd>
                </dl>
              )}
              {time && (
                <dl className="reserve-pass-field">
                  <dt>Doors</dt>
                  <dd>{time}</dd>
                </dl>
              )}
              <dl className="reserve-pass-field">
                <dt>Class</dt>
                <dd>{vip ? 'VIP' : 'Table'}</dd>
              </dl>
            </div>
          </div>
          <div className={`reserve-pass-bottom${vip ? ' reserve-pass-flip' : ''}`}>
            {!vip && <h2 className="reserve-pass-label">Book your table</h2>}
          {vip && <VipForm eventId={eventId} />}
          <ul>
            {numbers.map((num) => {
              const wa = isMobile(num)
              return (
                <li key={num}>
                  <a
                    className="reserve-line"
                    href={wa ? whatsapp(num, title, what) : `tel:${num.replace(/\s/g, '')}`}
                    target={wa ? '_blank' : undefined}
                    rel={wa ? 'noopener noreferrer' : undefined}
                    aria-label={wa ? `Message ${num} on WhatsApp` : `Call ${num}`}
                  >
                    <span className="reserve-line-icon" aria-hidden>
                      {wa ? <ChatIcon /> : <PhoneIcon />}
                    </span>
                    <span className="reserve-line-text">
                      <span className="reserve-line-num">{num}</span>
                      <small>{wa ? 'WhatsApp' : 'Call'}</small>
                    </span>
                    <span className="reserve-line-go" aria-hidden>
                      →
                    </span>
                  </a>
                </li>
              )
            })}
            {onMenu && (
              <li>
                <button type="button" className="reserve-line reserve-line-menu" onClick={onMenu}>
                  <span className="reserve-line-icon" aria-hidden>
                    <MenuIcon />
                  </span>
                  <span className="reserve-line-text">
                    <span className="reserve-line-num">Drinks menu</span>
                    <small>See prices</small>
                  </span>
                  <span className="reserve-line-go" aria-hidden>
                    →
                  </span>
                </button>
              </li>
            )}
          </ul>
          </div>
        </article>
      </div>
      <p className="reserve-pass-foot">
        {vip ? (
          'We reply on the number you give us'
        ) : (
          <>
            <span aria-hidden>✓✓</span> WhatsApp opens with your message ready to send
          </>
        )}
      </p>
    </div>,
    document.body,
  )
}

/** VIP request form: saved for staff in /admin/bookings, who get an email alert. */
function VipForm({ eventId }: { eventId: string }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [partySize, setPartySize] = useState('2')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState<Booking | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      setSent(await requestBooking({ eventId, name, phone, email, partySize: Number(partySize), note }))
    } catch (err) {
      setError(err instanceof TicketError ? err.message : 'Couldn’t send your request. Try again.')
    }
    setBusy(false)
  }

  if (sent) {
    return (
      <p className="serif" role="status">
        Request sent. Your reference is <strong>{sent.ref}</strong>. We’ll contact you on +267 {sent.phone} to confirm. Please note: 1 bottle allows 4 people inside VIP.
      </p>
    )
  }

  return (
    <form className="form" onSubmit={submit}>
      <label className="field">
        <span>Name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" minLength={2} maxLength={80} required />
      </label>
      <label className="field">
        <span>Cell number</span>
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="71 234 567" required />
      </label>
      <label className="field">
        <span>Party size</span>
        <input type="number" inputMode="numeric" min={1} max={30} value={partySize} onChange={(e) => setPartySize(e.target.value)} required />
      </label>
      <label className="field">
        <span>Email</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={200} required />
      </label>
      <label className="field">
        <span>Bottle</span>
        {/* A bottle purchase is required to book; the choice is saved in the booking's note. */}
        <select value={note} onChange={(e) => setNote(e.target.value)} required>
          <option value="" disabled>
            Choose a bottle
          </option>
          <option>Hennessy VS</option>
          <option>Hennessy VSOP</option>
        </select>
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Sending…' : 'Request VIP space'}
      </button>
    </form>
  )
}

const ChatIcon = () => (
  <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4">
    <path d="M2.5 13.5l.9-2.7A5.8 5.8 0 1 1 5.6 13l-3.1.5Z" />
  </svg>
)

export const MenuIcon = () => (
  <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4">
    <path d="M4 1.5v5a1.5 1.5 0 0 0 3 0v-5M5.5 1.5v13" />
    <path d="M11.5 14.5v-13c-1.7.8-2.5 2.6-2.5 5v2.5h2.5" />
  </svg>
)

const PhoneIcon = () => (
  <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4">
    <path d="M3.5 1.5h2.2l1.1 3-1.5 1a8 8 0 0 0 4.2 4.2l1-1.5 3 1.1v2.2a1.5 1.5 0 0 1-1.6 1.5A11.5 11.5 0 0 1 2 3.1a1.5 1.5 0 0 1 1.5-1.6Z" />
  </svg>
)

/** Scroll lock, Escape to close, and focus in/out for pass popups. Returns the close button's ref. */
export function usePassDialog(onClose: () => void) {
  const closeRef = useRef<HTMLButtonElement>(null)
  // Read through a ref so a new onClose from a parent re-render doesn't re-run the open effect.
  const closeCb = useRef(onClose)
  useEffect(() => {
    closeCb.current = onClose
  }, [onClose])

  useEffect(() => {
    const html = document.documentElement
    const prevOverflow = html.style.overflow
    html.style.overflow = 'hidden'
    const before = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCb.current()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      html.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
      before?.focus()
    }
  }, [])
  return closeRef
}
