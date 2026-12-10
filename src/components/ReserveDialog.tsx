import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

type Props = {
  onClose: () => void
  /** Event name, e.g. 'THAPONG THURSDAYS'. */
  title: string
  /** Phone numbers as shown, e.g. '+267 71 689 421'. */
  numbers: string[]
}

/** WhatsApp chat link with the booking message filled in. */
const whatsapp = (num: string, title: string) =>
  `https://wa.me/${num.replace(/\D/g, '')}?text=${encodeURIComponent(
    `Hi, I'd like to book a table for ${title}. I found you on the MBO official website.`,
  )}`

// Botswana mobiles start with 7 after +267; anything else is a landline with no WhatsApp.
// shortcut: guessed from the number, since a site can't check WhatsApp; list a landline that has WhatsApp Business here if one turns up.
const isMobile = (num: string) => /^2677\d{7}$/.test(num.replace(/\D/g, ''))

/** Table booking numbers in the drinks menu's overlay. Mobiles open a WhatsApp chat; landlines start a call. */
export default function ReserveDialog({ onClose, title, numbers }: Props) {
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
          Reserve a table<span className="menu-deck-event"> · {title}</span>
        </p>
        <button ref={closeRef} className="btn ghost menu-deck-close" onClick={onClose}>
          Close
        </button>
      </div>
      <article className="menu-ticket reserve-ticket">
        <div className="menu-ticket-stub" aria-hidden>
          <span className="menu-ticket-num">{String(numbers.length).padStart(2, '0')}</span>
          <span className="menu-ticket-of">lines</span>
          <span className="menu-ticket-side">Tables</span>
        </div>
        <div className="menu-ticket-body">
          <h2 className="menu-ticket-title">Book your table</h2>
          <p className="reserve-ticket-lede">Tap a line. WhatsApp lines open with your message ready to send.</p>
          <ul>
            {numbers.map((num) => {
              const wa = isMobile(num)
              return (
                <li key={num}>
                  <a
                    className="reserve-line"
                    href={wa ? whatsapp(num, title) : `tel:${num.replace(/\s/g, '')}`}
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
          </ul>
        </div>
      </article>
    </div>,
    document.body,
  )
}

const ChatIcon = () => (
  <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4">
    <path d="M2.5 13.5l.9-2.7A5.8 5.8 0 1 1 5.6 13l-3.1.5Z" />
  </svg>
)

const PhoneIcon = () => (
  <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4">
    <path d="M3.5 1.5h2.2l1.1 3-1.5 1a8 8 0 0 0 4.2 4.2l1-1.5 3 1.1v2.2a1.5 1.5 0 0 1-1.6 1.5A11.5 11.5 0 0 1 2 3.1a1.5 1.5 0 0 1 1.5-1.6Z" />
  </svg>
)
