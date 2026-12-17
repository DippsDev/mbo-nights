import { animate, motion, useDragControls, useMotionValue, useTransform, type PanInfo } from 'motion/react'
import { useEffect, useImperativeHandle, useRef, useState, type PointerEvent, type ReactNode, type Ref } from 'react'

/*
 * Swipeable card stack, adapted from React Bits "Stack" (reactbits.dev).
 * Drag the top card sideways past `sensitivity` px, or click it, to send it to the back.
 * On touch, a list that scrolls only scrolls: swipe from the rest of the card instead.
 * The last card in `order` is the one on top.
 */

// Touch screens swipe; mouse users drag or click.
export const TOUCH = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

export type StackCard = { id: string; content: ReactNode }
export type StackHandle = { next: () => void; prev: () => void; bringToTop: (id: string) => void }

type Props = {
  cards: StackCard[]
  width: string
  height: string
  /** Drag distance (px) that sends the top card to the back. */
  sensitivity?: number
  /** Called with the id of the card now on top. */
  onTopChange?: (id: string) => void
  ref?: Ref<StackHandle>
}

export default function Stack({ cards, width, height, sensitivity = 90, onTopChange, ref }: Props) {
  // First card in `cards` starts on top.
  const [order, setOrder] = useState(() => [...cards].reverse().map((c) => c.id))

  const apply = (next: string[]) => {
    setOrder(next)
    onTopChange?.(next[next.length - 1])
  }
  const sendToBack = () => apply([order[order.length - 1], ...order.slice(0, -1)])
  const bringBack = () => apply([...order.slice(1), order[0]])

  const bringToTop = (id: string) => {
    if (order[order.length - 1] !== id) apply([...order.filter((x) => x !== id), id])
  }

  useImperativeHandle(ref, () => ({ next: sendToBack, prev: bringBack, bringToTop }))

  return (
    <div className="stack" style={{ width, height }}>
      {/* Fixed DOM order, stacked by z-index: moving the nodes would cut their animations short. */}
      {cards.map((card) => {
        const id = card.id
        const index = order.indexOf(id)
        const depth = order.length - index - 1
        const top = depth === 0
        // Cards past the sixth share its spot, so a long deck doesn't fan out or shrink away.
        const fan = Math.min(depth, 5)
        return (
          <DragCard key={id} active={top} zIndex={index} sensitivity={sensitivity} onSendToBack={sendToBack}>
            <motion.div
              className="stack-card"
              aria-hidden={!top}
              data-buried={depth > 5 || undefined}
              initial={false}
              // Every card fans out from its bottom edge. Clockwise, so the fan opens
              // to the right, away from the category tabs on the left.
              animate={{
                rotateZ: fan * 3,
                scale: 1 - fan * 0.05,
                y: fan * 10,
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              style={{ transformOrigin: '50% 100%' }}
            >
              {card.content}
            </motion.div>
          </DragCard>
        )
      })}
    </div>
  )
}

function DragCard({
  active,
  zIndex,
  sensitivity,
  onSendToBack,
  children,
}: {
  active: boolean
  zIndex: number
  sensitivity: number
  onSendToBack: () => void
  children: ReactNode
}) {
  const x = useMotionValue(0)
  // Gentle tilt so the text stays readable while dragging.
  const rotateY = useTransform(x, [-120, 120], [-18, 18])
  const dragged = useRef(false)
  const controls = useDragControls()
  const el = useRef<HTMLDivElement>(null)
  // Read when the fly-out ends: a tab may have changed the top card by then.
  const latest = useRef({ active, onSendToBack })
  useEffect(() => {
    latest.current = { active, onSendToBack }
  })

  const onPointerDown = (e: PointerEvent) => {
    const list = (e.target as Element).closest('ul')
    // A thumb scrolling the list drifts sideways, which would swipe the card away.
    if (e.pointerType !== 'mouse' && list && list.scrollHeight > list.clientHeight + 1) return
    controls.start(e)
  }

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) > Math.max(sensitivity, Math.abs(info.offset.y))) {
      // Clear the deck first, then slide back in behind it.
      animate(x, Math.sign(info.offset.x) * (el.current?.offsetWidth ?? 320) * 1.05, {
        duration: 0.18,
        ease: 'easeOut',
        onComplete: () => {
          if (latest.current.active) latest.current.onSendToBack()
          animate(x, 0, { type: 'spring', stiffness: 260, damping: 30 })
        },
      })
    }
    // Shorter drags spring back to the drag constraints.
  }

  return (
    <motion.div
      ref={el}
      className="stack-drag"
      style={{ x, rotateY, zIndex, pointerEvents: active ? 'auto' : 'none' }}
      drag={active ? 'x' : false}
      dragListener={false}
      dragControls={controls}
      onPointerDown={active ? onPointerDown : undefined}
      dragConstraints={{ right: 0, left: 0 }}
      dragElastic={1}
      whileTap={active ? { cursor: 'grabbing' } : undefined}
      onDragStart={() => {
        dragged.current = true
      }}
      onDragEnd={onDragEnd}
      onClick={() => {
        // A short drag that snaps back still ends in a click; ignore it.
        if (dragged.current) {
          dragged.current = false
          return
        }
        // On touch, a tap is often a finger stopping the scroll.
        if (active && !TOUCH) onSendToBack()
      }}
    >
      {children}
    </motion.div>
  )
}
