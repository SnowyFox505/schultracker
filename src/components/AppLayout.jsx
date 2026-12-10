import { useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Link, Outlet, useLocation } from 'react-router-dom'
import BottomNav from './BottomNav'
import SideNav from './SideNav'
import IntroReveal from './IntroReveal'
import LoggingOutOverlay from './LoggingOutOverlay'
import Sheet from './Sheet'
import Button from './ui/Button'
import { BubbleIcon, SettingsIcon } from './navIcons'
import { UpdatedBurst } from './UpdateFx'
import UpdateBanner from './UpdateBanner'
import { useAuth } from '../context/AuthContext'
import { useSpinNavigate } from '../lib/useSpinNavigate'
import { useDesignSync } from '../lib/design'
import { useHomeLayout } from '../lib/homeLayout'

export default function AppLayout() {
  const location = useLocation()
  // the new Home layouts use the whole width of a big screen
  const roomy = useHomeLayout().preset !== 'original' && location.pathname === '/'
  // Remembering *which* page is scrolled resets this by itself on navigation.
  const [scrolledPath, setScrolledPath] = useState(null)
  const scrolled = scrolledPath === location.pathname
  const floating = `transition-all duration-200 ${scrolled ? 'invisible -translate-y-3 opacity-0' : ''}`
  const { profile, justOnboarded, clearJustOnboarded, logoutFlow, cancelLogout, beginLogout, logout } = useAuth()
  // right after the setup the chosen design waits until the welcome animation is over
  useDesignSync(justOnboarded ? null : profile?.design)
  const { spinning, trigger } = useSpinNavigate('/einstellungen')
  const [justUpdated, setJustUpdated] = useState(() => {
    try {
      const v = sessionStorage.getItem('justUpdated') === '1'
      sessionStorage.removeItem('justUpdated')
      return v
    } catch {
      return false
    }
  })

  useEffect(() => {
    if (!justUpdated) return
    const t = setTimeout(() => setJustUpdated(false), 3000)
    return () => clearTimeout(t)
  }, [justUpdated])

  return (
    <div className="gradient-warm flex h-[var(--app-height,100dvh)] w-full flex-col overflow-hidden desk:h-auto desk:min-h-dvh desk:flex-row desk:overflow-visible">
      <SideNav />
      <a
        href="/einstellungen"
        onClick={trigger}
        aria-label="Einstellungen"
        className={`fixed right-5 top-[calc(env(safe-area-inset-top)+1.25rem)] z-30 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-surface)]/80 text-[var(--color-ink-dim)] backdrop-blur-xl md:hidden ${floating}`}
      >
        <SettingsIcon spinning={spinning} />
      </a>
      <Link
        to="/bubble"
        aria-label="Bubble"
        className={`fixed right-[4.5rem] top-[calc(env(safe-area-inset-top)+1.25rem)] z-30 flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-xl md:hidden ${floating} ${
          location.pathname === '/bubble'
            ? 'bg-[var(--color-accent)] text-black'
            : 'bg-[var(--color-surface)]/80 text-[var(--color-ink-dim)]'
        }`}
      >
        <BubbleIcon />
      </Link>
      <div
        onScroll={(e) => setScrolledPath(e.currentTarget.scrollTop > 24 ? location.pathname : null)}
        className="flex min-w-0 flex-1 flex-col overflow-y-auto desk:overflow-visible"
      >
        <div className={`mx-auto w-full max-w-md px-5 pb-[calc(5.5rem+var(--nav-gap))] pt-[calc(env(safe-area-inset-top)+1.5rem)] md:max-w-3xl md:px-10 desk:pb-16 md:pt-[calc(env(safe-area-inset-top)+3rem)] lg:max-w-5xl ${roomy ? 'xl:max-w-[98rem]' : 'xl:max-w-6xl'}`}>
          <AnimatePresence mode="wait">
            <div key={location.pathname}>
              <Outlet />
            </div>
          </AnimatePresence>
        </div>
      </div>
      <BottomNav />

      <AnimatePresence>
        {justOnboarded && (
          <IntroReveal
            name={justOnboarded.name}
            subjects={justOnboarded.subjects}
            customColors={profile?.customColors || []}
            onDone={clearJustOnboarded}
          />
        )}
      </AnimatePresence>

      <Sheet open={logoutFlow === 'confirm'} onClose={cancelLogout} title="Wirklich abmelden?">
        <p className="mb-5 text-sm text-[var(--color-ink-dim)]">
          Du wirst ausgeloggt und musst dich beim nächsten Mal wieder anmelden.
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" type="button" onClick={cancelLogout} className="flex-1">
            Abbrechen
          </Button>
          <Button type="button" onClick={beginLogout} className="flex-1">
            Ja, abmelden
          </Button>
        </div>
      </Sheet>

      <AnimatePresence>{justUpdated && <UpdatedBurst />}</AnimatePresence>

      {!justUpdated && <UpdateBanner />}

      <AnimatePresence>
        {logoutFlow === 'running' && <LoggingOutOverlay name={profile?.name} onDone={logout} />}
      </AnimatePresence>
    </div>
  )
}
