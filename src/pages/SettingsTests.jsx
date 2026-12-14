import { useAuth } from '../context/AuthContext'
import SubPage from '../components/SubPage'
import Card from '../components/ui/Card'
import GlassSwitch from '../components/ui/GlassSwitch'
import { KEEP_DAYS } from '../lib/useTests'

export default function SettingsTests() {
  const { profile, updateUserProfile } = useAuth()
  const on = profile?.autoDeleteTests !== false

  return (
    <SubPage title="Alte Tests" back="/einstellungen/app" backLabel="App">
      <Card className="!p-4">
        <div className="flex w-full items-center gap-4">
          <span className="min-w-0 flex-1 text-[15px] font-semibold">Automatisch löschen</span>
          <GlassSwitch on={on} onChange={(v) => updateUserProfile({ autoDeleteTests: v })} label="Automatisch löschen" />
        </div>
        <p className="mt-3 text-sm text-[var(--color-ink-dim)]">
          Tests und Termine verschwinden {KEEP_DAYS} Tage nach ihrem Datum, sobald du die App öffnest. Eigene Einträge werden samt
          Fotos endgültig gelöscht. Einträge aus der Bubble werden nur bei dir ausgeblendet.
        </p>
      </Card>
    </SubPage>
  )
}
