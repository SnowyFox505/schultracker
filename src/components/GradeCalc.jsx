import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Sheet from './Sheet'
import { CountUp } from './GradeRing'
import { SubjectChips } from './GradeSheet'
import { kindsOf, average, defaultWeight, kindLabel, fmt, needed, qualityColor, gradeTerm, gradeYear } from '../lib/grades'

let nextId = 1

// Probe-Rechner: nichts davon wird gespeichert.
export default function GradeCalc({ open, onClose, items, subjects, customColors, system, profile, year, scope }) {
  const [subject, setSubject] = useState('')
  const [extra, setExtra] = useState([])
  const [draft, setDraft] = useState(null)
  const [target, setTarget] = useState('')
  const kinds = kindsOf(profile)
  const [targetKind, setTargetKind] = useState('')
  const tk = kinds.find((k) => k.id === targetKind) || kinds[0]

  useEffect(() => {
    if (!open) return
    setSubject((s) => s || subjects[0]?.name || '')
    setExtra([])
    setDraft(null)
    setTarget('')
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const real = useMemo(
    () => items.filter((g) => g.subject === subject && gradeYear(g) === year && (scope === 'all' || gradeTerm(g) === Number(scope))),
    [items, subject, year, scope],
  )
  const hypo = extra.filter((e) => e.value !== '' && !Number.isNaN(Number(e.value))).map((e) => ({ value: Number(e.value), weight: e.weight }))
  const before = average(real)
  const after = average([...real, ...hypo])
  const diff = before != null && after != null ? after - before : null
  const better = diff != null && (system.id === 'note' ? diff < 0 : diff > 0)

  const t = Number(String(target).replace(',', '.'))
  const w = tk.weight
  const req = target !== '' && !Number.isNaN(t) && real.length + hypo.length > 0 ? needed([...real, ...hypo], t, w) : null
  const reachable = req != null && req >= system.min - 0.001 && req <= system.max + 0.001

  const draftOk = draft != null && draft.value !== '' && !Number.isNaN(Number(draft.value))
  function commit() {
    if (!draftOk) return
    setExtra((e) => [...e, { id: nextId++, value: draft.value, kindId: draft.kindId, weight: defaultWeight(draft.kindId, profile) }])
    setDraft(null)
  }

  return (
    <Sheet open={open} onClose={onClose} title="Probe-Rechner">
      <div className="flex flex-col gap-5">
        <p className="text-sm text-[var(--color-ink-dim)]">Spiel durch, was eine neue Note für deinen Schnitt bedeutet. Es wird nichts gespeichert.</p>
        <SubjectChips subjects={subjects} customColors={customColors} value={subject} onChange={(s) => { setSubject(s); setExtra([]); setDraft(null) }} />

        <div className="rounded-3xl bg-[var(--color-surface-2)] p-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-faint)]">Schnitt mit deinen Proben</p>
          <p className="mt-1 text-5xl font-extrabold" style={{ color: qualityColor(after, system), fontFamily: 'var(--font-display)' }}>
            <CountUp value={after} system={system} />
          </p>
          <p className="mt-1 h-5 text-sm text-[var(--color-ink-dim)]">
            {before == null ? 'Noch keine Noten in diesem Zeitraum.' : diff === 0 || diff == null ? `Jetzt: ${fmt(before, system)}` : (
              <span style={{ color: better ? '#6ee7a1' : '#ff8a9b' }}>
                {better ? '▲ besser' : '▼ schlechter'} als jetzt ({fmt(before, system)})
              </span>
            )}
          </p>
        </div>

        {real.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {real.map((g) => (
              <span key={g.id} className="rounded-full bg-[var(--chip-bg)] px-2.5 py-1 text-xs font-semibold" style={{ color: qualityColor(g.value, system) }}>
                {fmt(g.value, { id: 'punkte' })} <span className="text-[var(--color-ink-faint)]">{kindLabel(g, profile)}, Gewicht {g.weight}</span>
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-faint)]">Deine Proben</p>
          <div className="flex flex-wrap items-center gap-2">
            <AnimatePresence initial={false}>
              {extra.map((e) => {
                const k = kinds.find((x) => x.id === e.kindId)
                return (
                  <motion.div
                    key={e.id}
                    layout
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    className="flex items-center gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-2)] py-1.5 pl-3 pr-1.5"
                  >
                    <span className="text-lg font-extrabold leading-none" style={{ color: qualityColor(Number(e.value), system) }}>{fmt(Number(e.value), { id: 'punkte' })}</span>
                    <span className="text-[11px] leading-tight text-[var(--color-ink-dim)]">
                      {k?.label || 'Probe'}
                      <span className="block text-[var(--color-ink-faint)]">Gewicht {e.weight}</span>
                    </span>
                    <button type="button" onClick={() => setExtra((x) => x.filter((y) => y.id !== e.id))} className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--color-ink-faint)] active:scale-90" aria-label="Probe-Note entfernen">
                      ✕
                    </button>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>

          <AnimatePresence initial={false} mode="wait">
            {draft ? (
              <motion.div
                key="draft"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="flex flex-col gap-3 rounded-3xl border border-[var(--color-accent)] bg-[var(--color-surface-2)] p-3"
              >
                <input
                  inputMode="decimal"
                  value={draft.value}
                  onChange={(ev) => setDraft((d) => ({ ...d, value: ev.target.value.replace(',', '.') }))}
                  onKeyDown={(ev) => { if (ev.key === 'Enter') commit() }}
                  placeholder={system.id === 'note' ? 'Note, zum Beispiel 2' : 'Punkte, zum Beispiel 11'}
                  className="w-full rounded-xl bg-[var(--color-surface)] px-3 py-3 text-center text-[16px] font-bold text-[var(--color-ink)]"
                  autoFocus
                />
                <div className="grid grid-cols-2 gap-1.5">
                  {kinds.map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => setDraft((d) => ({ ...d, kindId: k.id }))}
                      className="rounded-xl px-2 py-2.5 text-xs font-semibold"
                      style={{
                        background: draft.kindId === k.id ? 'var(--color-accent)' : 'var(--color-surface)',
                        color: draft.kindId === k.id ? '#0a0a0f' : 'var(--color-ink-dim)',
                      }}
                    >
                      {k.label}
                      <span className="block text-[10px] font-medium opacity-70">zählt ×{defaultWeight(k.id, profile)}</span>
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setDraft(null)} className="rounded-xl px-4 py-3 text-sm font-semibold text-[var(--color-ink-dim)] active:scale-95">Abbrechen</button>
                  <button
                    type="button"
                    onClick={commit}
                    disabled={!draftOk}
                    className="flex-1 rounded-xl bg-[var(--color-accent)] py-3 text-sm font-extrabold text-[#0a0a0f] transition-opacity active:scale-[0.98] disabled:opacity-40"
                  >
                    Fertig
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.button
                key="add"
                type="button"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onClick={() => setDraft({ value: '', kindId: kinds[0].id })}
                className="rounded-2xl border border-dashed border-[var(--color-border)] py-3 text-sm font-semibold text-[var(--color-accent)] active:scale-[0.98]"
              >
                + Probe-Note hinzufügen
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        <div className="rounded-3xl bg-[var(--color-surface-2)] p-4">
          <p className="text-sm font-semibold">Welche Note brauche ich?</p>
          <div className="mt-3 flex items-center gap-3">
            <input
              inputMode="decimal"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="Ziel-Schnitt"
              className="w-28 rounded-xl bg-[var(--color-surface)] px-3 py-2.5 text-center text-[15px] font-bold text-[var(--color-ink)]"
            />
            <div className="flex flex-1 flex-wrap gap-1">
              {kinds.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setTargetKind(k.id)}
                  className="min-w-[4.5rem] flex-1 rounded-xl px-1 py-2.5 text-xs font-semibold"
                  style={{ background: tk.id === k.id ? 'var(--color-accent)' : 'var(--color-surface)', color: tk.id === k.id ? '#0a0a0f' : 'var(--color-ink-dim)' }}
                >
                  {k.label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 min-h-[4.5rem] rounded-2xl bg-[var(--color-surface)] px-4 py-3 text-center">
            {req == null ? (
              <p className="py-2 text-sm text-[var(--color-ink-dim)]">Gib deinen Wunsch-Schnitt ein.</p>
            ) : reachable ? (
              <>
                <p className="text-sm text-[var(--color-ink-dim)]">In der nächsten {tk.label} brauchst du {system.id === 'note' ? 'mindestens eine' : 'mindestens'}</p>
                <p className="mt-1 text-5xl font-extrabold leading-none" style={{ color: qualityColor(req, system), fontFamily: 'var(--font-display)' }}>
                  {fmt(system.id === 'note' ? Math.floor(req * 10) / 10 : Math.ceil(req), { id: 'punkte' })}
                </p>
                {system.id === 'note' && <p className="mt-1 text-xs text-[var(--color-ink-faint)]">oder besser</p>}
              </>
            ) : (
              <p className="py-2 text-base font-semibold" style={{ color: (system.id === 'note' ? req > system.max : req < system.min) ? '#6ee7a1' : '#ff8a9b' }}>
                {(system.id === 'note' ? req > system.max : req < system.min)
                  ? 'Das Ziel hast du schon sicher erreicht.'
                  : 'Mit einer einzelnen Note ist das Ziel nicht mehr zu schaffen.'}
              </p>
            )}
          </div>
        </div>
      </div>
    </Sheet>
  )
}
