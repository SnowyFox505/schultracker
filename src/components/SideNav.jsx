import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { NAV_ITEMS, SETTINGS_ITEM } from '../lib/navItems'
import { useSpinNavigate } from '../lib/useSpinNavigate'
import { useNavStyle } from '../lib/navStyle'
import { SettingsIcon } from './navIcons'

// every place that can carry the glass strip, in the order they appear from top to bottom
const ITEMS = [...NAV_ITEMS, SETTINGS_ITEM]
const SETTINGS = ITEMS.length - 1

const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

function indexForPath(path) {
  return ITEMS.findIndex((item) => (item.to === '/' ? path === '/' : path.startsWith(item.to)))
}

// The sidebar's glass strip marks the current page and can be dragged up and down, like the
// bubble in the phone's BottomNav: it follows the finger and snaps in on release.
export default function SideNav() {
  const { profile, requestLogout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const { spinning, trigger } = useSpinNavigate(SETTINGS_ITEM.to)
  const active = indexForPath(location.pathname)
  const navStyle = useNavStyle() // measured again when the sidebar comes back

  const links = useRef([])
  const pointerId = useRef(null)
  const lastGo = useRef({ index: -1, at: 0 })
  const placed = useRef(false)
  const [hover, setHover] = useState(null) // item under the finger while pressing
  const [box, setBox] = useState(null) // left/width/height of an item, measured

  const target = useMotionValue(0) // top of the strip in px
  const y = useSpring(target, { stiffness: 520, damping: 40, mass: 0.8 })
  const lift = useSpring(1, { stiffness: 480, damping: 26 })
  const speed = useVelocity(y)
  const stretch = useTransform(speed, (v) => (reduceMotion ? 0 : Math.min(Math.abs(v) / 2600, 0.22)))
  const scaleY = useTransform([lift, stretch], ([l, s]) => l * (1 + s))
  const scaleX = useTransform([lift, stretch], ([l, s]) => l * (1 - s * 0.25))

  function moveTo(index, jump) {
    const el = links.current[index]
    if (!el) return
    setBox({ left: el.offsetLeft, width: el.offsetWidth, height: el.offsetHeight })
    target.set(el.offsetTop)
    if (jump || reduceMotion) y.jump(el.offsetTop)
  }

  useLayoutEffect(() => {
    if (pointerId.current !== null) return
    if (active < 0) {
      placed.current = false
      return
    }
    moveTo(active, !placed.current)
    placed.current = navStyle === 'side'
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, navStyle])

  // the settings entry hangs at the bottom, so its place depends on the window height
  useEffect(() => {
    const onResize = () => active >= 0 && moveTo(active, true)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  })

  const center = (el) => el.offsetTop + el.offsetHeight / 2

  function follow(e) {
    const pointerY = e.clientY - e.currentTarget.getBoundingClientRect().top
    let index = 0
    links.current.forEach((el, i) => {
      if (Math.abs(center(el) - pointerY) < Math.abs(center(links.current[index]) - pointerY)) index = i
    })
    const first = links.current[0]
    const last = links.current[SETTINGS]
    target.set(clamp(pointerY - first.offsetHeight / 2, first.offsetTop - 6, last.offsetTop + 6))
    setHover(index)
    return index
  }

  function handlePointerDown(e) {
    // only presses on a menu entry; the rest of the sidebar (and "Abmelden") stays untouched
    if (pointerId.current !== null || e.button !== 0 || !e.target.closest('[data-nav]')) return
    pointerId.current = e.pointerId
    e.currentTarget.setPointerCapture(e.pointerId)
    const index = follow(e)
    if (active < 0) moveTo(index, true)
    if (!reduceMotion) lift.set(1.05)
  }

  function handlePointerMove(e) {
    if (e.pointerId === pointerId.current) follow(e)
  }

  function release(index) {
    pointerId.current = null
    setHover(null)
    lift.set(1)
    if (index === null) {
      if (active >= 0) moveTo(active)
      return
    }
    moveTo(index)
    go(index)
  }

  function go(index) {
    const now = Date.now()
    if (lastGo.current.index === index && now - lastGo.current.at < 500) return
    lastGo.current = { index, at: now }
    if (index === SETTINGS) trigger({ preventDefault() {} })
    else if (location.pathname !== ITEMS[index].to) navigate(ITEMS[index].to)
  }

  const shown = hover ?? active

  // touch and mouse are handled by the sidebar; the links stay for keyboard and screen readers
  const linkProps = (index) => ({
    ref: (el) => (links.current[index] = el),
    'data-nav': true,
    draggable: false,
    onClick: (e) => {
      e.preventDefault()
      if (e.detail === 0) go(index)
    },
    style: { WebkitTouchCallout: 'none' },
    className: 'relative flex touch-none items-center gap-3 rounded-2xl px-3.5 py-3',
  })

  const content = (index, Icon, label, iconProps) => (
    <>
      <motion.span
        key={active === index ? 'active' : 'inactive'}
        initial={active === index ? { scale: 0.6, y: 3 } : false}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 14 }}
        className={shown === index ? 'text-[var(--color-accent)]' : 'text-[var(--color-ink-faint)]'}
      >
        <span className={`block transition-transform duration-200 ${hover === index ? 'scale-[1.18]' : ''}`}>
          <Icon {...iconProps} />
        </span>
      </motion.span>
      <span className={`text-[15px] font-medium ${shown === index ? 'text-[var(--color-ink)]' : 'text-[var(--color-ink-dim)]'}`}>
        {label}
      </span>
    </>
  )

  return (
    <nav
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => e.pointerId === pointerId.current && release(follow(e))}
      onPointerCancel={(e) => e.pointerId === pointerId.current && release(null)}
      // if a release ever gets lost, don't leave the strip stuck
      onLostPointerCapture={(e) => e.pointerId === pointerId.current && release(null)}
      onContextMenu={(e) => e.preventDefault()}
      className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)]/40 px-4 pb-8 pt-[calc(env(safe-area-inset-top)+2rem)] desk:flex lg:w-72"
    >
      {box && (active >= 0 || hover !== null) && (
        <motion.div
          aria-hidden
          style={{ y, scaleX, scaleY, ...box }}
          className={`glass-bubble pointer-events-none absolute top-0 rounded-2xl ${hover !== null ? 'glass-bubble-pressed' : ''}`}
        />
      )}

      <div className="mb-10 px-2">
        <p className="font-[var(--font-display)] text-xl font-extrabold">Schultracker</p>
        {profile?.name && <p className="mt-0.5 text-sm text-[var(--color-ink-faint)]">Hey, {profile.name.split(' ')[0]}</p>}
      </div>

      <ul className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }, i) => (
          <li key={to}>
            <NavLink to={to} end={to === '/'} {...linkProps(i)}>
              {content(i, Icon, label)}
            </NavLink>
          </li>
        ))}
      </ul>

      <a href={SETTINGS_ITEM.to} {...linkProps(SETTINGS)}>
        {content(SETTINGS, SettingsIcon, SETTINGS_ITEM.label, { spinning })}
      </a>

      <button
        onClick={requestLogout}
        className="flex items-center gap-3 rounded-2xl px-3.5 py-3 text-[15px] font-medium text-[var(--color-ink-faint)] transition-colors hover:text-[var(--color-ink)]"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16,17 21,12 16,7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
        Abmelden
      </button>
    </nav>
  )
}
