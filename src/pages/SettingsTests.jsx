import { useAuth } from '../context/AuthContext'
import SubPage from '../components/SubPage'
import Card from '../components/ui/Card'
import { KEEP_DAYS } from '../lib/useTests'

export default function SettingsTests() {
  const { profile, updateUserProfile } = useAuth()
  const on = profile?.autoDeleteTests !== false

  return (
    <SubPage title="Alte Tests" back="/einstellungen/app" backLabel="App">
      <Card className="!p-4">
        <button
          type="button"
          role="switch"
          aria-checked={on}
          onClick={() => updateUserProfile({ autoDeleteTests: !on })}
          className="flex w-full items-center gap-4 text-left"
        >
          <span className="min-w-0 flex-1 text-[15px] font-semibold">Automatisch löschen</span>
          <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? 'bg-[var(--color-accent)]' : 'bg-[var(--color-surface-2)]'}`}>
            <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-[#fff] shadow transition-all ${on ? 'left-[1.375rem]' : 'left-0.5'}`} />
          </span>
        </button>
        <p className="mt-3 text-sm text-[var(--color-ink-dim)]">
          Tests und Termine verschwinden {KEEP_DAYS} Tage nach ihrem Datum, sobald du die App öffnest. Eigene Einträge werden samt
          Fotos endgültig gelöscht. Einträge aus der Bubble werden nur bei dir ausgeblendet.
        </p>
      </Card>
    </SubPage>
  )
}
