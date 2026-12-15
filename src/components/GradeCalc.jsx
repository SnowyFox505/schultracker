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
  const [target, setTarget] = useState('')
  const kinds = kindsOf(profile)
  const [targetKind, setTargetKind] = useState('')
  const tk = kinds.find((k) => k.id === targetKind) || kinds[0]

  useEffect(() => {
    if (!open) return
    setSubject((s) => s || subjects[0]?.name || '')
    setExtra([])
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

  function add() {
    setExtra((e) => [...e, { id: nextId++, value: '', weight: kinds[0].weight }])
  }
  const patch = (id, p) => setExtra((e) => e.map((x) => (x.id === id ? { ...x, ...p } : x)))

  return (
    <Sheet open={open} onClose={onClose} title="Probe-Rechner">
      <div className="flex flex-col gap-5">
        <p className="text-sm text-[var(--color-ink-dim)]">Spiel durch, was eine neue Note für deinen Schnitt bedeutet. Es wird nichts gespeichert.</p>
        <SubjectChips subjects={subjects} customColors={customColors} value={subject} onChange={(s) => { setSubject(s); setExtra([]) }} />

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

        <div className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {extra.map((e) => (
              <motion.div key={e.id} layout initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} className="flex items-center gap-2">
                <input
                  inputMode="decimal"
                  value={e.value}
                  onChange={(ev) => patch(e.id, { value: ev.target.value.replace(',', '.') })}
                  placeholder={system.id === 'note' ? 'Note' : 'Punkte'}
                  className="w-24 rounded-xl bg-[var(--color-surface-2)] px-3 py-2.5 text-center text-lg font-bold text-[var(--color-ink)]"
                  autoFocus
                />
                <div className="flex flex-1 flex-wrap gap-1">
                  {kinds.map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => patch(e.id, { weight: defaultWeight(k.id, profile) })}
                      className="min-w-[4.5rem] flex-1 rounded-xl px-1 py-2.5 text-xs font-semibold"
                      style={{
                        background: e.weight === defaultWeight(k.id, profile) ? 'var(--color-accent)' : 'var(--color-surface-2)',
                        color: e.weight === defaultWeight(k.id, profile) ? '#0a0a0f' : 'var(--color-ink-dim)',
                      }}
                    >
                      {k.label}
                      <span className="block text-[10px] font-medium opacity-70">×{defaultWeight(k.id, profile)}</span>
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => setExtra((x) => x.filter((y) => y.id !== e.id))} className="p-2 text-[var(--color-ink-faint)]" aria-label="Entfernen">
                  ✕
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
          <button type="button" onClick={add} className="rounded-2xl border border-dashed border-[var(--color-border)] py-3 text-sm font-semibold text-[var(--color-accent)] active:scale-[0.98]">
            + Probe-Note hinzufügen
          </button>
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
          <p className="mt-3 min-h-6 text-sm text-[var(--color-ink-dim)]">
            {req == null
              ? 'Gib deinen Wunsch-Schnitt ein.'
              : reachable
                ? <>Du brauchst in der nächsten {tk.label} {system.id === 'note' ? 'mindestens eine' : 'mindestens'} <b style={{ color: qualityColor(req, system) }}>{fmt(system.id === 'note' ? Math.floor(req * 10) / 10 : Math.ceil(req), { id: 'punkte' })}</b>{system.id === 'note' ? ' (oder besser)' : ''}.</>
                : (system.id === 'note' ? req > system.max : req < system.min)
                  ? 'Das Ziel hast du schon sicher erreicht.'
                  : 'Mit einer einzelnen Note ist das Ziel nicht mehr zu schaffen.'}
          </p>
        </div>
      </div>
    </Sheet>
  )
}
