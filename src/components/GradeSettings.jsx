import { useState } from 'react'
import Sheet from './Sheet'
import { SYSTEMS, kindsOf } from '../lib/grades'
import { useAuth } from '../context/AuthContext'

// Notensystem und Standard-Gewichtung pro Art.
export default function GradeSettings({ open, onClose, hidden }) {
  const { profile, updateUserProfile } = useAuth()
  const current = profile?.gradeSystem || 'note'

  const kinds = kindsOf(profile)
  const save = (next) => updateUserProfile({ gradeKinds: next })
  const setWeight = (id, w) => save(kinds.map((k) => (k.id === id ? { ...k, weight: Math.min(10, Math.max(0.5, Math.round(w * 2) / 2)) } : k)))
  // Gibt den übernommenen Namen zurück; leere oder doppelte Namen werden abgelehnt (altes Label bleibt).
  const rename = (id, label) => {
    const old = kinds.find((k) => k.id === id)?.label
    const name = label.trim().slice(0, 24)
    const taken = kinds.some((k) => k.id !== id && k.label.toLowerCase() === name.toLowerCase())
    if (!name || taken) return old
    if (name !== old) save(kinds.map((k) => (k.id === id ? { ...k, label: name } : k)))
    return name
  }
  const remove = (id) => kinds.length > 1 && save(kinds.filter((k) => k.id !== id))
  const [fresh, setFresh] = useState(null)
  function addKind() {
    const id = `k${Date.now().toString(36)}`
    setFresh(id)
    save([...kinds, { id, label: 'Neue Art', weight: 1 }])
  }

  return (
    <Sheet open={open} onClose={onClose} title="Noten-Einstellungen">
      <div className="flex flex-col gap-6">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-faint)]">Notensystem</p>
          <div className="flex gap-1 rounded-full bg-[var(--color-surface-2)] p-1">
            {Object.values(SYSTEMS).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => updateUserProfile({ gradeSystem: s.id })}
                className={`flex-1 rounded-full py-2.5 text-sm font-semibold transition-colors ${current === s.id ? 'bg-[var(--color-accent)] text-black' : 'text-[var(--color-ink-faint)]'}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-[var(--color-ink-faint)]">
            Noten im anderen System bleiben gespeichert, werden aber nicht mitgerechnet{hidden > 0 ? ` (aktuell ${hidden} ausgeblendet)` : ''}.
          </p>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-faint)]">Arten und Gewichtung</p>
          <div className="flex flex-col gap-2">
            {kinds.map((k) => (
              <div key={k.id} className="flex items-center gap-2 rounded-2xl bg-[var(--color-surface-2)] py-2 pl-4 pr-2">
                <input
                  key={k.label}
                  defaultValue={k.label}
                  autoFocus={k.id === fresh}
                  onFocus={(e) => k.id === fresh && e.target.select()}
                  onBlur={(e) => { e.target.value = rename(k.id, e.target.value) }}
                  maxLength={24}
                  aria-label="Name der Art"
                  className="min-w-0 flex-1 bg-transparent text-[16px] font-semibold text-[var(--color-ink)] outline-none"
                />
                <button type="button" onClick={() => setWeight(k.id, k.weight - 0.5)} className="h-9 w-9 shrink-0 rounded-full bg-[var(--color-surface)] text-lg font-bold active:scale-90" aria-label="weniger">
                  −
                </button>
                <span className="w-11 shrink-0 text-center text-lg font-extrabold">×{String(k.weight).replace('.', ',')}</span>
                <button type="button" onClick={() => setWeight(k.id, k.weight + 0.5)} className="h-9 w-9 shrink-0 rounded-full bg-[var(--color-surface)] text-lg font-bold active:scale-90" aria-label="mehr">
                  +
                </button>
                <button type="button" onClick={() => remove(k.id)} disabled={kinds.length <= 1} className="h-9 w-9 shrink-0 text-[var(--color-ink-faint)] disabled:opacity-25 active:text-[#ff6b81]" aria-label={`${k.label} löschen`}>
                  ✕
                </button>
              </div>
            ))}
            <button type="button" onClick={addKind} className="rounded-2xl border border-dashed border-[var(--color-border)] py-3 text-sm font-semibold text-[var(--color-accent)] active:scale-[0.98]">
              + Eigene Art hinzufügen
            </button>
          </div>
          <p className="mt-2 text-xs text-[var(--color-ink-faint)]">
            Namen antippen zum Umbenennen (gilt auch für schon eingetragene Noten), ✕ zum Löschen. Gelöschte Arten bleiben bei alten Noten mit ihrem Namen stehen. Die Gewichtung eingetragener Noten ändert sich nie.
          </p>
        </div>
      </div>
    </Sheet>
  )
}
