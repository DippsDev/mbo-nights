import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { artistsFor, canBuy, getVenue, nights, type Night } from '../data'
import { endsAt, stubDate } from '../lib/date'
import { stockKey, useStock, type Stock } from '../lib/tickets'

// Coming-soon cards all look alike — no real title, teaser or price leaks early.
const SOON_TEASER = 'Next night locking in — lineup, room and date land here first.'

// After closing time a night moves from Upcoming to Past nights.
const hasEnded = (night: Night) => Date.now() >= endsAt(night.date, night.time, night.endsAt)

export default function HighlightReel() {
  // One stock call for every ticket; falls back to data.ts until it lands.
  const { stock } = useStock()
  const upcoming = nights.filter((n) => !hasEnded(n))
  const past = nights.filter(hasEnded)
  return (
    <section className="highlights">
      {[
        { label: 'Upcoming', list: upcoming },
        { label: 'Past nights', list: past },
      ].map(({ label, list }) =>
        list.length ? (
          <div key={label}>
            <p className="highlights-label">{label}</p>
            <div className="highlights-stack">
              {list.map((night) =>
                night.allWhite ? (
                  <AllWhiteTicket key={night.id} night={night} stock={stock} />
                ) : (
                  <EventTicket key={night.id} night={night} stock={stock} />
                ),
              )}
            </div>
          </div>
        ) : null,
      )}
    </section>
  )
}

/** All White: a light copy sits on top and fills in with white each time the ticket scrolls into view. */
function AllWhiteTicket({ night, stock }: { night: Night; stock: Stock | null }) {
  const ref = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return
        // Fill once a third is on screen; reset only when fully off screen, so it never snaps back in view.
        if (entry.intersectionRatio >= 0.35) setInView(true)
        else if (!entry.isIntersecting) setInView(false)
      },
      { threshold: [0, 0.35] },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} className={`all-white${inView ? ' is-filling' : ''}`}>
      <EventTicket night={night} stock={stock} />
      <EventTicket night={night} stock={stock} light />
    </div>
  )
}

function EventTicket({ night, stock, light }: { night: Night; stock: Stock | null; light?: boolean }) {
  const venue = getVenue(night.venueId)
  const names = artistsFor(night)
    .map((a) => a.name)
    .join(' · ')
  const { day, month, year, weekday } = stubDate(night.date)
  const href = `/events/${night.id}`
  // Live price/seats from the database when loaded; data.ts otherwise.
  const tiers = night.tiers.map((t) => {
    const live = stock?.[stockKey(night.id, t.id)]
    return {
      id: t.id,
      name: live?.name ?? t.name,
      price: live?.price ?? t.price,
      left: live ? live.remaining : null,
    }
  })
  const from = Math.min(...tiers.map((t) => t.price))
  // Free entry when every tier in data.ts is P0 — nothing to buy.
  const free = night.tiers.length > 0 && night.tiers.every((t) => t.price === 0)
  const allGone = tiers.length > 0 && tiers.every((t) => t.left === 0)
  // A slot with no details yet: no date, lineup, venue or prices, and no event page.
  const soon = Boolean(night.comingSoon)
  const buyable = canBuy(night) && !allGone
  // After closing time the button leads to the night's photos and videos instead.
  const ended = hasEnded(night)
  const status = soon ? 'Coming soon' : night.soldOut || allGone ? 'Sold out' : 'On sale soon'
  // Placeholder art is an inline SVG; real posters are files.
  const hasArt = !night.image.startsWith('data:')

  return (
    <article className={`event-ticket${buyable || ended ? '' : ' is-locked'}${soon ? ' is-soon' : ''}${light ? ' is-light' : ''}`}
      aria-hidden={light || undefined}
      inert={light || undefined}
    >
      <div className="event-ticket-stub">
        <span className="event-ticket-weekday">{soon ? 'Date' : weekday}</span>
        <span className="event-ticket-day">{soon ? 'TBA' : day}</span>
        {!soon && (
          <span className="event-ticket-month">
            {month} {year}
          </span>
        )}
        {!soon && !ended && <span className="event-ticket-time">{night.time}</span>}
      </div>

      <div className="event-ticket-body">
        <p className="kicker">{soon ? 'Next night · Gaborone' : `${venue?.type} · ${venue?.city}`}</p>
        <h2 className="display">{soon ? 'Coming soon' : <Link to={href}>{night.title}</Link>}</h2>
        <p className="serif">{soon ? SOON_TEASER : night.teaser}</p>
        <p className="event-ticket-meta">
          {soon ? 'Lineup, venue and tickets to be announced' : names}
          {!soon && venue?.name ? ` · ${venue.name}` : ''}
        </p>
        <div className="event-ticket-actions">
          {ended ? (
            <Link className="btn" to={`${href}/night`}>
              View the night
            </Link>
          ) : !buyable ? (
            <span className="btn" aria-disabled>
              {status}
            </span>
          ) : (
            <Link className="btn" to={href}>
              {free ? 'See the lineup' : 'Get tickets'}
            </Link>
          )}
          {!soon && Number.isFinite(from) && <span className="event-ticket-price">{free ? 'Free entry' : `From P${from}`}</span>}
        </div>
      </div>

      <div className={`event-ticket-art${hasArt ? ' has-art' : ''}`}>
        <img src={night.image} alt={soon ? 'Coming soon' : night.title} loading="lazy" decoding="async" />
        {night.ongoing ? <span className="event-ticket-flag">Ongoing</span> : !buyable && !ended && <span className="event-ticket-flag">{status}</span>}

        {/* Phones: the art area doubles as the ticket face — date and prices. */}
        <div className="event-ticket-face">
          <div className="face-date">
            <span className="face-day">{soon ? 'TBA' : day}</span>
            <span className="face-date-parts">
              <span>{soon ? 'Date' : weekday}</span>
              <span>{soon ? 'to be announced' : `${month} ${year}`}</span>
            </span>
            {!soon && !ended && (
              <span className="face-time">
                <ClockIcon />
                {night.time}
              </span>
            )}
          </div>
          <ul className="face-tiers">
            {soon ? (
              <li>
                <span className="face-tier-name">Tickets</span>
                <span className="face-tier-price">TBA</span>
              </li>
            ) : (
              tiers.map((t) => (
                <li key={t.id} className={t.left === 0 ? 'is-out' : undefined}>
                  <span className="face-tier-name">{t.name}</span>
                  <span className="face-tier-price">{free ? 'Free' : `P${t.price}`}</span>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </article>
  )
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.4">
      <circle cx="8" cy="8" r="6.2" />
      <path d="M8 4.5V8l2.4 1.6" />
    </svg>
  )
}
