import SubPage from '../components/SubPage'
import DesignPicker from '../components/DesignPicker'
import { useAuth } from '../context/AuthContext'
import { DESIGNS, applyDesign } from '../lib/design'
import { setNavStyle, useNavStyle } from '../lib/navStyle'

export default function SettingsDesign() {
  const { profile, updateUserProfile } = useAuth()
  const current = DESIGNS.some((d) => d.id === profile?.design) ? profile.design : 'glut'

  const navStyle = useNavStyle()

  function choose(id) {
    applyDesign(id)
    // not awaited: Firestore only answers once the server has the write, which never happens offline
    updateUserProfile({ design: id }).catch(() => {})
  }

  return (
    <SubPage title="Design">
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
      <DesignPicker current={current} onChoose={choose} name={(profile?.name || '').trim().split(' ')[0]} />

    </SubPage>
  )
}
