import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminGate from "../components/AdminGate";
import {
  listBookings,
  setBookingStatus,
  signOut,
  TicketError,
  type Booking,
  type BookingStatus,
} from "../lib/tickets";

const LABEL: Record<BookingStatus, string> = {
  new: "New",
  confirmed: "Confirmed",
  declined: "Declined",
};

const time = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

/** Opens WhatsApp from the staff member's own device with a message for the booking's status. */
const whatsappLink = (b: Booking, status: BookingStatus = b.status) => {
  const hi = `Hi ${b.name.split(/\s+/)[0]}, this is MBO.`;
  const about = `${b.ref} for ${b.title} (${b.partySize} people${b.note ? `, ${b.note}` : ""})`;
  const text =
    status === "confirmed"
      ? `${hi} Your VIP request ${about} is accepted. Show this reference at the door. See you there!`
      : status === "declined"
        ? `${hi} Sorry, we can’t fit your VIP request ${about} this time.`
        : `${hi} We got your VIP request ${about}. A fee must be paid to secure your space. We’ll send the amount and how to pay here, and let you know once it’s accepted or declined.`;
  return `https://wa.me/267${b.phone}?text=${encodeURIComponent(text)}`;
};

export default function AdminBookingsPage() {
  return (
    <AdminGate>
      <AdminBookings />
    </AdminGate>
  );
}

function AdminBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const refresh = useCallback(() => {
    listBookings()
      .then(setBookings)
      .catch((err) =>
        setError(
          err instanceof TicketError ? err.message : "Couldn’t load bookings.",
        ),
      );
  }, []);

  useEffect(() => {
    refresh();
    const id = window.setInterval(refresh, 30_000);
    return () => window.clearInterval(id);
  }, [refresh]);

  /** Saves the status, then opens WhatsApp with the accept/decline message for the admin to send. */
  const set = async (b: Booking, status: BookingStatus) => {
    // Open the tab during the click so pop-up blockers allow it; point it at WhatsApp once saved.
    const tab = window.open("", "_blank");
    setBusy(b.ref);
    setError("");
    try {
      const { emailed } = await setBookingStatus(b.ref, status);
      if (!emailed) setError(`Saved, but no email reached ${b.ref}'s guest. Send the WhatsApp.`);
      if (tab) tab.location.href = whatsappLink(b, status);
      else window.location.href = whatsappLink(b, status);
    } catch (err) {
      tab?.close();
      setError(err instanceof TicketError ? err.message : "That didn’t work.");
    }
    setBusy("");
    refresh();
  };

  const fresh = bookings.filter((b) => b.status === "new").length;
  const shown = showAll ? bookings : bookings.filter((b) => b.status === "new");

  return (
    <main className="page shop-page orders-page">
      <header className="page-hero admin-hero">
        <p className="kicker">Administrator</p>
        <h1 className="display lg">VIP bookings</h1>
        <p className="serif">
          Requests from the event pages. Message guest sends a “request received” WhatsApp;
          Confirm or Decline saves it and opens WhatsApp with the answer to send. Updates every 30 seconds.
        </p>
        <div className="admin-actions admin-bar-row">
          <button className="btn ghost" onClick={refresh}>
            Refresh
          </button>
          <Link className="btn ghost" to="/admin/orders">
            Orders
          </Link>
          <button className="btn ghost" onClick={() => void signOut()}>
            Sign out
          </button>
        </div>
      </header>

      <section className="section shop-section orders-section">
        <div className="admin-filters" role="tablist">
          <button
            role="tab"
            aria-selected={!showAll}
            className={`btn ${showAll ? "ghost" : ""}`}
            onClick={() => setShowAll(false)}
          >
            New ({fresh})
          </button>
          <button
            role="tab"
            aria-selected={showAll}
            className={`btn ${showAll ? "" : "ghost"}`}
            onClick={() => setShowAll(true)}
          >
            All
          </button>
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        {shown.length === 0 ? (
          <p className="demo-note">Nothing here.</p>
        ) : (
          <div className="product-boxes admin-list">
            {shown.map((b) => (
              <article className="product-box admin-order booking-card" key={b.ref}>
                <div className="admin-order-head">
                  <strong>{b.ref}</strong>
                  <span className="tag">{LABEL[b.status]}</span>
                  <strong className="admin-amount">{b.partySize} ppl</strong>
                </div>
                <div className="demo-note booking-line">
                  <span className="booking-name">{b.name}</span>
                  <span className="booking-sep"> · </span>
                  <span>+267 {b.phone}</span>
                </div>
                <div className="demo-note booking-line">
                  <span>{b.title}</span>
                  <span className="booking-sep"> · </span>
                  <span>requested {time(b.createdAt)}</span>
                </div>
                {b.note && <div className="demo-note">“{b.note}”</div>}
                <div className="admin-actions">
                  <a
                    className="btn"
                    href={whatsappLink(b)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Message guest
                  </a>
                  {b.status !== "confirmed" && (
                    <button
                      className="btn ghost"
                      disabled={busy === b.ref}
                      onClick={() => void set(b, "confirmed")}
                    >
                      Confirm
                    </button>
                  )}
                  {b.status !== "declined" && (
                    <button
                      className="btn ghost"
                      disabled={busy === b.ref}
                      onClick={() => void set(b, "declined")}
                    >
                      Decline
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
