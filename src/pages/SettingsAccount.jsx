import { useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { deleteAccountAndData, usesPassword } from '../lib/deleteAccount'
import SubPage from '../components/SubPage'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Sheet from '../components/Sheet'
import DeletingOverlay from '../components/DeletingOverlay'

export default function SettingsAccount() {
  const { user, requestLogout } = useAuth()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const withPassword = usesPassword(user)

  async function handleDelete(e) {
    e.preventDefault()
    if (withPassword && !password) return
    setDeleteError('')
    setConfirming(true)
    try {
      await deleteAccountAndData(user, password, {
        // the big animation only starts once the identity is confirmed
        onConfirmed: () => setDeleting(true),
        beforeAuthDelete: () => new Promise((resolve) => setTimeout(resolve, 4400)),
      })
    } catch (err) {
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setDeleteError(withPassword ? 'Falsches Passwort.' : 'Bestätigung fehlgeschlagen. Versuch es nochmal.')
      } else if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        setDeleteError('Google-Fenster geschlossen. Es wurde nichts gelöscht.')
      } else if (err.code === 'auth/popup-blocked') {
        setDeleteError('Dein Browser hat das Google-Fenster blockiert. Erlaube Pop-ups und versuch es nochmal.')
      } else if (err.code === 'auth/user-mismatch') {
        setDeleteError('Das war ein anderes Google-Konto. Nimm das Konto, mit dem du angemeldet bist.')
      } else {
        setDeleteError('Löschen fehlgeschlagen. Versuch es nochmal.')
      }
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <>
      <SubPage title="Account">
        <Card className="!p-4">
          <p className="mb-4 text-sm text-[var(--color-ink-dim)]">{user?.email}</p>
          <Button variant="secondary" onClick={requestLogout} className="w-full">
            Abmelden
          </Button>
        </Card>

        <div className="mt-8">
        <h2 className="mb-3 text-lg font-bold text-[#ff6b81]">Gefahrenzone</h2>
        <Card className="!p-4 !border-[#ff6b8140]">
          <p className="mb-4 text-sm text-[var(--color-ink-dim)]">
            Löscht deinen Account und alle Daten (Stundenplan, Hausaufgaben, Notizen, Tests) unwiderruflich.
          </p>
          <Button
            onClick={() => setDeleteOpen(true)}
            className="w-full !bg-none"
            style={{ background: '#ff6b81', color: '#0a0a0f' }}
          >
            Account löschen
          </Button>
        </Card>
        </div>

      <Sheet open={deleteOpen} onClose={() => !confirming && setDeleteOpen(false)} title="Account wirklich löschen?">
        <p className="mb-5 text-sm text-[var(--color-ink-dim)]">
          Das kann nicht rückgängig gemacht werden.{' '}
          {withPassword ? 'Gib dein Passwort ein, um endgültig zu löschen.' : 'Bestätige zum Löschen kurz mit deinem Google-Konto.'}
        </p>
        <form onSubmit={handleDelete} className="flex flex-col gap-4">
          {withPassword && (
            <Input
              type="password"
              autoFocus
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Dein Passwort"
            />
          )}
          {deleteError && <p className="text-sm text-[#ff6b81]">{deleteError}</p>}
          <div className="flex gap-3">
            <Button variant="secondary" type="button" onClick={() => setDeleteOpen(false)} disabled={confirming} className="flex-1">
              Abbrechen
            </Button>
            <Button type="submit" disabled={confirming} className="flex-1" style={{ background: '#ff6b81', color: '#0a0a0f' }}>
              {deleting ? 'Löscht…' : confirming ? 'Prüft…' : 'Endgültig löschen'}
            </Button>
          </div>
        </form>
      </Sheet>
      </SubPage>
      <AnimatePresence>{deleting && <DeletingOverlay />}</AnimatePresence>
    </>
  )
}
