import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from 'framer-motion'
import { NAV_ITEMS, SETTINGS_ITEM } from '../lib/navItems'
import { useMediaQuery } from '../lib/useMediaQuery'

// Phones: five places, the rest sits at the top of the screen and on Home. Tablets have room for all.
const PHONE_ITEMS = NAV_ITEMS.filter((item) => item.to !== '/bubble' && item.to !== '/projekte')
const TABLET_ITEMS = [...NAV_ITEMS, SETTINGS_ITEM]
const TABLET = '(width >= 48rem) and (pointer: coarse)'

const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

function indexForPath(items, path) {
  return items.findIndex((item) => (item.to === '/' ? path === '/' : path.startsWith(item.to)))
}

// Floating glass bar. The bubble marks the current page and can be dragged:
// it follows the finger, stretches with its speed and snaps in on release.
export default function BottomNav() {
  const location = useLocation()
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const tablet = useMediaQuery(TABLET)
  const ITEMS = tablet ? TABLET_ITEMS : PHONE_ITEMS
  const LAST = ITEMS.length - 1
  const active = indexForPath(ITEMS, location.pathname)

  const trackRef = useRef(null)
  const pointerId = useRef(null)
  const wasHidden = useRef(active < 0)
  const lastGo = useRef({ to: null, at: 0 })
  const [hover, setHover] = useState(null) // item under the finger while pressing

  // bubble position in item widths (0 = first item)
  const target = useMotionValue(Math.max(active, 0))
  const position = useSpring(target, { stiffness: 520, damping: 40, mass: 0.8 })
  const lift = useSpring(1, { stiffness: 480, damping: 26 })
  const speed = useVelocity(position)
  const x = useTransform(position, (v) => `${v * 100}%`)
  const stretch = useTransform(speed, (v) => (reduceMotion ? 0 : Math.min(Math.abs(v) / 32, 0.28)))
  const scaleX = useTransform([lift, stretch], ([l, s]) => l * (1 + s))
  const scaleY = useTransform([lift, stretch], ([l, s]) => l * (1 - s * 0.45))

  useEffect(() => {
    if (pointerId.current !== null) return
    if (active < 0) {
      wasHidden.current = true
      return
    }
    target.set(active)
    if (wasHidden.current || reduceMotion) position.jump(active)
    wasHidden.current = false
  }, [active, reduceMotion, target, position])

  function follow(clientX) {
    const rect = trackRef.current.getBoundingClientRect()
    const raw = (clientX - rect.left) / (rect.width / ITEMS.length) - 0.5
    target.set(clamp(raw, -0.12, LAST + 0.12))
    const index = clamp(Math.round(raw), 0, LAST)
    setHover(index)
    return index
  }

  function handlePointerDown(e) {
    if (pointerId.current !== null || e.button !== 0) return
    pointerId.current = e.pointerId
    e.currentTarget.setPointerCapture(e.pointerId)
    // no bubble on screen yet: appear under the finger instead of flying in
    const index = follow(e.clientX)
    if (active < 0) position.jump(index)
    if (!reduceMotion) lift.set(1.16)
  }

  function handlePointerMove(e) {
    if (e.pointerId === pointerId.current) follow(e.clientX)
  }

  function release(index) {
    pointerId.current = null
    setHover(null)
    lift.set(1)
    if (index === null) {
      target.set(Math.max(active, 0))
      return
    }
    target.set(index)
    wasHidden.current = false
    go(index)
  }

  // Pointer-up and the click that follows both land here; the first one wins.
  // The click is the safety net for when a touch ends without a clean pointer-up.
  function go(index) {
    const to = ITEMS[index].to
    const now = Date.now()
    if (lastGo.current.to === to && now - lastGo.current.at < 500) return
    lastGo.current = { to, at: now }
    target.set(index)
    wasHidden.current = false
    if (location.pathname !== to) navigate(to)
  }

  function handleClick(e) {
    if (e.detail === 0) return // keyboard: handled by the link itself
    const rect = trackRef.current.getBoundingClientRect()
    go(clamp(Math.floor((e.clientX - rect.left) / (rect.width / ITEMS.length)), 0, LAST))
  }

  function handlePointerUp(e) {
    if (e.pointerId === pointerId.current) release(follow(e.clientX))
  }

  function handlePointerCancel(e) {
    if (e.pointerId === pointerId.current) release(null)
  }

  const shown = hover ?? active

  return (
    <nav className="pointer-events-none relative z-20 mt-[calc(-1*(4rem+var(--nav-gap)))] shrink-0 px-3 pb-[var(--nav-gap)] desk:hidden">
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        // if a release ever gets lost, don't leave the bar stuck
        onLostPointerCapture={handlePointerCancel}
        onClick={handleClick}
        onContextMenu={(e) => e.preventDefault()}
        className="glass-bar pointer-events-auto mx-auto h-16 max-w-md touch-none rounded-full p-1 md:max-w-2xl"
      >
        <div ref={trackRef} className="relative h-full">
          {(active >= 0 || hover !== null) && (
            <motion.div
              aria-hidden
              style={{ x, scaleX, scaleY, width: `${100 / ITEMS.length}%` }}
              className={`glass-bubble absolute inset-y-0 left-0 rounded-full ${hover !== null ? 'glass-bubble-pressed' : ''}`}
            />
          )}
          <ul className="relative flex h-full items-stretch">
            {ITEMS.map(({ to, label, icon: Icon }, i) => (
              <li key={to} className="min-w-0 flex-1">
                {/* touch and mouse are handled by the bar; the link stays for keyboard and screen readers */}
                <NavLink
                  to={to}
                  end={to === '/'}
                  draggable={false}
                  onClick={(e) => {
                    e.preventDefault()
                    if (e.detail === 0) go(i)
                  }}
                  style={{ WebkitTouchCallout: 'none' }}
                  className={`flex h-full flex-col items-center justify-center gap-0.5 rounded-full transition-colors duration-150 ${
                    shown === i ? 'text-[var(--color-accent)]' : 'text-[var(--color-ink-dim)]'
                  }`}
                >
                  <span className={`transition-transform duration-200 ${hover === i ? '-translate-y-0.5 scale-[1.18]' : ''}`}>
                    <Icon />
                  </span>
                  <span className="whitespace-pre-line text-center text-[10.5px] font-medium leading-[1.1]">{label.replace(' / ', '\n')}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </nav>
  )
}
