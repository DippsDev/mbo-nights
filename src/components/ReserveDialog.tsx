import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

type Props = {
  onClose: () => void
  /** Event name, e.g. 'THAPONG THURSDAYS'. */
  title: string
  /** Phone numbers as shown, e.g. '+267 71 689 421'. */
  numbers: string[]
  /** Book VIP spaces instead of tables. */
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
export default function ReserveDialog({ onClose, title, numbers, vip, date, time, venue, onMenu }: Props) {
  const what = vip ? 'a VIP space' : 'a table'
  const closeRef = usePassDialog(onClose)

  // Portal to <body> so it sits above the fixed site nav.
  return createPortal(
    <div
      className="menu-deck reserve-dialog"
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
          <div className="reserve-pass-bottom">
            <h2 className="reserve-pass-label">{vip ? 'Book your VIP space' : 'Book your table'}</h2>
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
        <span aria-hidden>✓✓</span> WhatsApp opens with your message ready to send
      </p>
    </div>,
    document.body,
  )
}

const ChatIcon = () => (
  <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4">
    <path d="M2.5 13.5l.9-2.7A5.8 5.8 0 1 1 5.6 13l-3.1.5Z" />
  </svg>
)

const MenuIcon = () => (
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
