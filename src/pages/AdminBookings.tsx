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

/** Opens WhatsApp from the staff member's own device to reply to the guest. */
const whatsappLink = (b: Booking) =>
  `https://wa.me/267${b.phone}?text=${encodeURIComponent(
    `Hi ${b.name.split(/\s+/)[0]}, this is MBO about your VIP request ${b.ref} for ${b.title} (${b.partySize} people).`,
  )}`;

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

  const set = async (ref: string, status: BookingStatus) => {
    setBusy(ref);
    setError("");
    try {
      await setBookingStatus(ref, status);
    } catch (err) {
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
          Requests from the event pages. Contact the guest, then mark the request
          confirmed or declined. Updates every 30 seconds.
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
              <article className="product-box admin-order" key={b.ref}>
                <div className="admin-order-head">
                  <strong>{b.ref}</strong>
                  <span className="tag">{LABEL[b.status]}</span>
                  <strong className="admin-amount">{b.partySize} ppl</strong>
                </div>
                <div className="demo-note">
                  {b.name} · +267 {b.phone}
                </div>
                <div className="demo-note">
                  {b.title} · requested {time(b.createdAt)}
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
                      onClick={() => void set(b.ref, "confirmed")}
                    >
                      Confirm
                    </button>
                  )}
                  {b.status !== "declined" && (
                    <button
                      className="btn ghost"
                      disabled={busy === b.ref}
                      onClick={() => void set(b.ref, "declined")}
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
