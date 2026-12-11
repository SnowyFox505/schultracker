import { Link } from 'react-router-dom'
import SubPage from '../components/SubPage'
import DesignPicker from '../components/DesignPicker'
import { useAuth } from '../context/AuthContext'
import { DESIGNS, applyDesign, setOwnDesign, useOwnDesign } from '../lib/design'
import { TILE, PRESS } from '../lib/tile'
import { setNavStyle, useNavStyle } from '../lib/navStyle'

export default function SettingsDesign() {
  const { profile, updateUserProfile } = useAuth()
  const shared = DESIGNS.some((d) => d.id === profile?.design) ? profile.design : 'glut'
  const own = useOwnDesign()
  const current = own || shared

  const navStyle = useNavStyle()

  function setScope(device) {
    setOwnDesign(device ? current : null)
    if (!device) applyDesign(shared)
  }

  function choose(id) {
    applyDesign(id)
    if (own) return setOwnDesign(id)
    // not awaited: Firestore only answers once the server has the write, which never happens offline
    updateUserProfile({ design: id }).catch(() => {})
  }

  return (
    <SubPage title="Aussehen">
      {/* phones always use the bottom bar */}
      <section className="mb-8 hidden md:block">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-faint)]">Navigationsleiste</h2>
        <div className="flex max-w-md gap-1 rounded-full bg-[var(--color-surface-2)] p-1">
          {[
            ['side', 'Links'],
            ['bottom', 'Unten'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={navStyle === id}
              onClick={() => setNavStyle(id)}
              className={`flex-1 rounded-full py-2.5 text-sm font-semibold transition-colors ${
                navStyle === id ? 'bg-[var(--color-accent)] text-black' : 'text-[var(--color-ink-faint)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-[var(--color-ink-faint)]">„Unten“ ist die Glas-Leiste wie auf dem Handy. Gilt nur für dieses Gerät.</p>
      </section>
      <section className="mb-6">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-faint)]">Design gilt für</h2>
        <div className="flex max-w-md gap-1 rounded-full bg-[var(--color-surface-2)] p-1">
          {[
            [false, 'Alle Geräte'],
            [true, 'Nur dieses'],
          ].map(([device, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={Boolean(own) === device}
              onClick={() => setScope(device)}
              className={`flex-1 rounded-full py-2.5 text-sm font-semibold transition-colors ${
                Boolean(own) === device ? 'bg-[var(--color-accent)] text-black' : 'text-[var(--color-ink-faint)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <DesignPicker current={current} onChoose={choose} name={(profile?.name || '').trim().split(' ')[0]} />

      <Link to="/?anpassen=1" className={`mt-8 flex items-center gap-3 p-4 ${TILE} ${PRESS}`}>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">Startseite anpassen</span>
          <span className="block text-xs text-[var(--color-ink-faint)]">Gilt nur für dieses Gerät</span>
        </span>
        <span aria-hidden="true" className="text-[var(--color-ink-faint)]">›</span>
      </Link>

    </SubPage>
  )
}
