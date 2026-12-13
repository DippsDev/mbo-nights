import { lazy, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { CartProvider } from './cart'
import { TICKETS_ENABLED } from './lib/flags'
import { SoundProvider } from './sound'
import Layout from './components/Layout'
import Home from './pages/Home'
import { artists, team } from './data'
// Home ships in the main bundle; everything else loads on first visit.
const About = lazy(() => import('./pages/About'))
const Artists = lazy(() => import('./pages/Artists'))
const Shop = lazy(() => import('./pages/Shop'))
const Product = lazy(() => import('./pages/Product'))
const VenueDetail = lazy(() => import('./pages/VenueDetail'))
const ComingSoon = lazy(() => import('./pages/ComingSoon'))
const EventDetail = lazy(() => import('./pages/EventDetail'))
const ViewTheNight = lazy(() => import('./pages/ViewTheNight'))
const Bag = lazy(() => import('./pages/Bag'))
const Checkout = lazy(() => import('./pages/Checkout'))
const Order = lazy(() => import('./pages/Order'))
const MyTickets = lazy(() => import('./pages/MyTickets'))
const AdminOrders = lazy(() => import('./pages/AdminOrders'))
const AdminScan = lazy(() => import('./pages/AdminScan'))
const AdminSales = lazy(() => import('./pages/AdminSales'))
const AdminBookings = lazy(() => import('./pages/AdminBookings'))
const Help = lazy(() => import('./pages/Help'))
const Legal = lazy(() => import('./pages/Legal'))
const NotFound = lazy(() => import('./pages/NotFound'))

// Fetch the public pages' code once the browser is idle, so the first tap on a
// link opens the page instantly instead of waiting for its download. Admin pages stay on demand.
if (typeof window !== 'undefined') {
  const warm = () => {
    for (const load of [
      () => import('./pages/EventDetail'),
      () => import('./pages/Artists'),
      () => import('./pages/About'),
      () => import('./pages/Shop'),
      () => import('./pages/VenueDetail'),
      () => import('./pages/MyTickets'),
      () => import('./pages/Help'),
      () => import('./pages/Bag'),
      () => import('./pages/ComingSoon'),
    ]) void load().catch(() => undefined)
    // Same for the Artists and About photos, so those pages open with them already cached.
    for (const src of [...artists, ...team].map((x) => x.image)) {
      if (src.startsWith('data:')) continue
      const img = new Image()
      img.decoding = 'async'
      img.src = src
    }
  }
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback
  window.addEventListener('load', () => (idle ? idle(warm) : window.setTimeout(warm, 1500)), { once: true })
}

// Buying (event pages, bag, checkout) opens in `npm run dev`, or in a build with
// VITE_TICKETS_LIVE=true. Order links, ticket lookup and admin always work, so
// tickets can be issued and scanned before public sales open.
const soon = <ComingSoon label="Tickets" tickets />
const live = (page: ReactNode) => (TICKETS_ENABLED ? page : soon)

export default function App() {
  return (
    <SoundProvider>
      <CartProvider>
        <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/events" element={<Navigate to="/" replace />} />
            {/* Always shown so announced nights can be found in search; buying stays locked until tickets go live. */}
            <Route path="/events/:id" element={<EventDetail />} />
            {/* Photos from a finished night on a spinning globe. */}
            <Route path="/events/:id/night" element={<ViewTheNight />} />
            <Route path="/artists" element={<Artists />} />
            <Route path="/artists/:id" element={<Navigate to="/artists" replace />} />
            <Route path="/tickets" element={<MyTickets />} />
            <Route path="/help" element={<Help />} />
            <Route path="/checkout" element={live(<Checkout />)} />
            <Route path="/order/:token" element={<Order />} />
            <Route path="/admin/orders" element={<AdminOrders />} />
            <Route path="/admin/scan" element={<AdminScan />} />
            <Route path="/admin/sales" element={<AdminSales />} />
            <Route path="/admin/bookings" element={<AdminBookings />} />
            <Route path="/venues" element={<Navigate to="/" replace />} />
            <Route path="/venues/:id" element={<VenueDetail />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/shop/:id" element={<Product />} />
            <Route path="/about" element={<About />} />
            <Route path="/legal" element={<Navigate to="/legal/terms" replace />} />
            <Route path="/legal/:slug" element={<Legal />} />
            <Route path="/bag" element={TICKETS_ENABLED ? <Bag /> : <ComingSoon label="Bag" />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
        </BrowserRouter>
      </CartProvider>
    </SoundProvider>
  )
}
