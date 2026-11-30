import { Navigate, useParams } from 'react-router-dom'
import DomeGallery from '../components/DomeGallery'
import { getNight, getVenue } from '../data'
import ComingSoon from './ComingSoon'

// Settings match the reference gallery (la-vida-loca.vercel.app/gallery).
export default function ViewTheNight() {
  const { id } = useParams()
  const night = id ? getNight(id) : undefined
  if (!night || night.comingSoon) return <Navigate to="/" replace />
  if (!night.gallery?.length) return <ComingSoon label="View the night" />

  const venue = getVenue(night.venueId)
  const images = night.gallery.map((src, i) => ({ src, alt: `${night.title}, photo ${i + 1}` }))

  return (
    <main className="page night-gallery">
      <DomeGallery
        images={images}
        fit={0.8}
        minRadius={600}
        segments={34}
        enlargeTransitionMs={380}
        grayscale={false}
        overlayBlurColor="#070707"
        openedImageWidth="min(80vw, 400px)"
        openedImageHeight="min(72svh, 711px)"
        autoSpinSpeedDeg={5}
        sprite={night.gallerySprite}
      />
      <header className="night-gallery-copy">
        <p className="kicker">View the night</p>
        <h1 className="display lg">{night.title}</h1>
        <p className="serif">
          {night.date}
          {venue ? ` · ${venue.name}` : ''}
        </p>
        <p className="night-gallery-hint">Tap a photo to open it.</p>
      </header>
    </main>
  )
}
