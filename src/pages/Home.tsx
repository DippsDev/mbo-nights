import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BRAND_TAGLINE,
  CAPABILITIES,
  nextOpenNight,
} from '../data'
import HighlightReel from '../components/HighlightReel'
import SectionVideo from '../components/SectionVideo'
import { softScrollReveal } from '../lib/motion'
import { useSound } from '../sound'
import { forceMuted, NO_INLINE_VIDEO, useMutedVideoRef } from '../lib/media'

// 0:50–1:09 of "Hero MATATA.mp4", cut to its own file so native loop is seamless.
// Browsers cache /video/ for 7 days: give a replacement a new file name (-v3, ...) or visitors see the old one first.
const HERO_CLIP_DESKTOP = '/video/HeroMatataLoop-v2.mp4'
const HERO_CLIP_MOBILE = '/video/MBOMobileLoop-v2.mp4'
const HERO_POSTER_DESKTOP = '/video/HeroMatata-v2.jpg'
const HERO_POSTER_MOBILE = '/video/MBOMobile-v2.jpg'
const HERO_MOBILE_MQ = '(max-width: 799px)'

function heroForViewport() {
  const mobile = typeof window !== 'undefined' && window.matchMedia(HERO_MOBILE_MQ).matches
  return mobile
    ? { src: HERO_CLIP_MOBILE, poster: HERO_POSTER_MOBILE }
    : { src: HERO_CLIP_DESKTOP, poster: HERO_POSTER_DESKTOP }
}

export default function Home() {
  const next = nextOpenNight()
  const { on, toggle } = useSound()
  const [videoRef, attachVideo] = useMutedVideoRef()
  const [hero, setHero] = useState(heroForViewport)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia(HERO_MOBILE_MQ)
    const sync = () => setHero(heroForViewport())
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  // After Enter, warm the next-night clip so the event page isn't cold.
  useEffect(() => {
    if (!next?.clips[0]) return
    if (!window.matchMedia(HERO_MOBILE_MQ).matches) return

    const src = next.clips[0]
    const poster = next.image
    let cancelled = false
    const warm = () => {
      if (cancelled) return
      void fetch(src, { credentials: 'same-origin' }).catch(() => undefined)
      if (poster) {
        const img = new Image()
        img.src = poster
      }
    }

    const onEntered = () => {
      window.setTimeout(warm, 1800)
    }
    window.addEventListener('mbo:entered', onEntered)
    // If splash already gone (HMR / revisit), warm after a beat.
    window.setTimeout(warm, 4000)

    return () => {
      cancelled = true
      window.removeEventListener('mbo:entered', onEntered)
    }
  }, [next])

  useEffect(() => {
    const video = videoRef.current
    if (!video || NO_INLINE_VIDEO) return

    forceMuted(video)
    const play = () => {
      forceMuted(video)
      void video.play().catch(() => undefined)
    }

    const markReady = () => setReady(true)

    const onVis = () => {
      if (document.visibilityState === 'visible') play()
    }

    const onEntered = () => {
      window.scrollTo(0, 0)
      play()
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return
        if (entry.isIntersecting && entry.intersectionRatio > 0.12) play()
        else video.pause()
      },
      { threshold: [0, 0.12, 0.5] },
    )
    io.observe(video)

    // First decoded frame is enough to swap off the still.
    video.addEventListener('loadeddata', markReady)
    video.addEventListener('playing', markReady)
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('pageshow', play)
    window.addEventListener('mbo:entered', onEntered)

    // Kick load immediately — don't wait for intro dismiss.
    if (video.readyState >= 2) {
      markReady()
      play()
    } else {
      video.addEventListener('loadeddata', play, { once: true })
      video.addEventListener('canplay', play, { once: true })
    }

    return () => {
      io.disconnect()
      video.removeEventListener('loadeddata', markReady)
      video.removeEventListener('playing', markReady)
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('pageshow', play)
      window.removeEventListener('mbo:entered', onEntered)
    }
  }, [hero, videoRef])

  useEffect(
    () =>
      softScrollReveal(
        '.home-immerse .event-ticket, .home-immerse .capability > div',
        '.home-immerse',
      ),
    [],
  )

  return (
    <main className="page home-immerse">
      <section className="hero spotlight-hero">
        <img
          className={`hero-still${ready ? ' is-hidden' : ''}`}
          // TikTok iOS: Safari plays an MP4 in <img> inline, muted and looping, with no fullscreen.
          src={NO_INLINE_VIDEO ? hero.src : hero.poster}
          alt=""
          aria-hidden
          fetchPriority="high"
          decoding="async"
        />
        <video
          key={hero.src}
          ref={attachVideo}
          className={`hero-clip${ready ? ' is-ready' : ''}`}
          src={hero.src}
          muted
          playsInline
          loop
          preload="auto"
          poster={hero.poster}
          aria-hidden
        />
        <div className="hero-copy">
          <h1 className="display xl stacked">
            <span>More Bands</span>
            <span>On the way</span>
          </h1>
          <p className="serif hero-lede">{BRAND_TAGLINE}</p>
          <div className="hero-meta">
            <button className="btn ghost" type="button" data-sound-toggle onPointerDown={toggle}>
              {on ? 'Mute' : 'Sound on'}
            </button>
            {next ? (
              <Link className="btn" to={`/events/${next.id}`}>
                Get tickets
              </Link>
            ) : (
              // No night on sale yet: keep the CTA visible but inert.
              <span className="btn" aria-disabled>
                Get tickets
              </span>
            )}
          </div>
        </div>
      </section>

      <HighlightReel />

      <section className="capabilities">
        {CAPABILITIES.map((item) => (
          <Link className="capability" key={item.id} to={item.to}>
            {item.video ? (
              <SectionVideo src={item.video} image={item.image} focus={item.focus} />
            ) : (
              <img
                src={item.image}
                alt=""
                loading="lazy"
                decoding="async"
                className={item.image.startsWith('data:') ? undefined : 'is-photo'}
                style={item.focus ? { objectPosition: item.focus } : undefined}
              />
            )}
            <div>
              <p className="kicker">{item.id}</p>
              <h2 className="display lg">{item.title}</h2>
              <p className="serif">{item.blurb}</p>
              <span className="link-arrow">Explore →</span>
            </div>
          </Link>
        ))}
      </section>
    </main>
  )
}
