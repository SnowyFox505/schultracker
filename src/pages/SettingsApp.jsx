import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import SubPage from '../components/SubPage'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import { UpdatingOverlay } from '../components/UpdateFx'
import { refreshApp } from '../lib/refreshApp'
import { useAuth } from '../context/AuthContext'
import { TILE, PRESS } from '../lib/tile'

export default function SettingsApp() {
  const [refreshing, setRefreshing] = useState(false)
  const { profile } = useAuth()
  const rows = [
    ['/einstellungen/neuigkeiten', 'Was ist neu', `Version ${__APP_VERSION__}`],
    ['/einstellungen/tests', 'Alte Tests', profile?.autoDeleteTests !== false ? 'Werden automatisch gelöscht' : 'Bleiben in der Liste'],
  ]

  function handleRefresh() {
    setRefreshing(true)
    refreshApp()
  }

  return (
    <>
      <SubPage title="App">
        <Card className="!p-4">
          <p className="mb-4 text-sm text-[var(--color-ink-dim)]">
            Holt die neueste Version: leert den Zwischenspeicher und lädt die App neu. Deine Daten bleiben erhalten.
          </p>
          <Button variant="secondary" onClick={handleRefresh} disabled={refreshing} className="w-full">
            {refreshing ? 'Lädt neu…' : 'App aktualisieren'}
          </Button>
        </Card>
        {rows.map(([to, title, hint]) => (
          <Link key={to} to={to} className={`mt-2.5 flex items-center gap-3 p-4 ${TILE} ${PRESS}`}>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">{title}</span>
              <span className="block text-xs text-[var(--color-ink-faint)]">{hint}</span>
            </span>
            <span aria-hidden="true" className="text-[var(--color-ink-faint)]">›</span>
          </Link>
        ))}
      </SubPage>
      <AnimatePresence>{refreshing && <UpdatingOverlay />}</AnimatePresence>
    </>
  )
}
