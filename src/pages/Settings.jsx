import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import Shine, { flyIn } from '../components/Shine'
import { NoteIcon, ProjectIcon } from '../components/navIcons'
import { useAuth } from '../context/AuthContext'
import PageTransition from '../components/PageTransition'
import PageTitle from '../components/PageTitle'
import { TILE, PRESS } from '../lib/tile'
import { DESIGNS, useOwnDesign } from '../lib/design'
import { BubbleIcon } from '../components/navIcons'

const svg = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }

const PaletteIcon = () => (
  <svg {...svg}>
    <path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-1.4-1.3-1.5-1.3-2.7 0-1 .8-1.5 1.8-1.5H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8Z" />
    <circle cx="7.5" cy="11" r="1" />
    <circle cx="11" cy="7" r="1" />
    <circle cx="16" cy="8.5" r="1" />
  </svg>
)
const BellIcon = () => (
  <svg {...svg}>
    <path d="M6 9a6 6 0 0 1 12 0c0 6 2 7.5 2 7.5H4S6 15 6 9Z" />
    <path d="M10 20a2 2 0 0 0 4 0" />
  </svg>
)
const RefreshIcon = () => (
  <svg {...svg}>
    <path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4" />
    <path d="M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4" />
  </svg>
)
const DesignIcon = () => (
  <svg {...svg}>
    <rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2" />
    <rect x="13" y="3.5" width="7.5" height="7.5" rx="2" />
    <rect x="3.5" y="13" width="7.5" height="7.5" rx="2" />
    <rect x="13" y="13" width="7.5" height="7.5" rx="2" />
  </svg>
)
export default function Settings() {
  const { user, profile } = useAuth()
  const subjectCount = (profile?.subjects || []).length
  const push = profile?.push || {}
  const pushLabel = push.enabled ? `An, ${push.homework?.time || '18:00'} Uhr` : 'Aus'
  const own = useOwnDesign()
  const designName = (DESIGNS.find((d) => d.id === (own || profile?.design)) || DESIGNS[1]).name
  const bubbleLabel = profile?.bubbleId ? `Code ${profile.bubbleId}` : 'Nicht beigetreten'

  return (
    <PageTransition>
      <PageTitle className="mb-6">Einstellungen</PageTitle>

      {/* the profile card is the way into the account page */}
      <motion.div {...flyIn(0)} className="mb-2.5">
        <Link to="/einstellungen/account" className={`relative flex items-center gap-3.5 overflow-hidden p-4 ${TILE} ${PRESS}`}>
          <Shine />
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--color-accent)] to-[var(--color-accent-2)] text-lg font-extrabold text-black">
            {(profile?.name || '?').charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-bold" style={{ color: 'var(--color-accent)' }}>{profile?.name || 'Du'}</span>
            <span className="block truncate text-sm text-[var(--color-ink-faint)]">{user?.email}</span>
            <span className="block text-xs text-[var(--color-ink-faint)]">Konto und Abmelden</span>
          </span>
          <span aria-hidden="true" className="text-xl text-[var(--color-ink-faint)]">›</span>
        </Link>
      </motion.div>

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <Row i={0} to="/einstellungen/design" icon={<DesignIcon />} title="Aussehen" hint={designName} />
        <Row i={0} to="/einstellungen/faecher" icon={<PaletteIcon />} title="Fächer und Farben" hint={`${subjectCount} ${subjectCount === 1 ? 'Fach' : 'Fächer'}`} />
        <Row i={1} to="/einstellungen/benachrichtigungen" icon={<BellIcon />} title={'Benach­richtigungen'} hint={pushLabel} badge="Beta" />
        <Row i={1} to="/einstellungen/app" icon={<RefreshIcon />} title="App" hint="Update, Neues, Aufräumen" />
      </div>

      <h2 className="mb-3 mt-7 text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-faint)]">Deine Bereiche</h2>
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 max-md:[&>*:last-child:nth-child(odd)]:col-span-2">
        <Row i={2} to="/notizen" icon={<NoteIcon />} title="Notizen" hint="Texte und Handschrift" />
        <Row i={2} to="/projekte" icon={<ProjectIcon />} title="Projekte" hint="Pro Schulprojekt" />
        <Row i={2} to="/bubble" icon={<BubbleIcon />} title="Bubble" hint={bubbleLabel} />
      </div>

      <p className="mt-10 text-center text-xs text-[var(--color-ink-faint)]">Developer: Leopold N.</p>
      <p className="mt-1 text-center text-[11px] text-[var(--color-ink-faint)]">Version {__APP_VERSION__} · {__BUILD_LABEL__}</p>
    </PageTransition>
  )
}

function Row({ to, icon, title, hint, badge, i = 0 }) {
  return (
    <motion.div {...flyIn(i + 1)} className="min-w-0">
    <Link to={to} className={`flex h-full flex-col p-3.5 ${TILE} ${PRESS}`}>
      <span className="flex items-start justify-between gap-2">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
          {icon}
        </span>
        {badge && <span className="rounded-full bg-[var(--color-accent)] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-black">{badge}</span>}
      </span>
      <span lang="de" className="mt-3 min-w-0">
        <span className="block hyphens-auto break-words text-[15px] font-semibold leading-tight">{title}</span>
        <span className="mt-1 block text-xs leading-snug text-[var(--color-ink-faint)]">{hint}</span>
      </span>
    </Link>
    </motion.div>
  )
}
