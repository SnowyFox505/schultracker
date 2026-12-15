import { useEffect, useState } from 'react'
import Sheet from './Sheet'
import Button from './ui/Button'
import { colorFor } from '../lib/constants'
import { defaultWeight, kindsOf, fmt, gradeTerm, gradeYear, qualityColor, schoolYearOf, termOf, todayISO, yearLabel } from '../lib/grades'

const round1 = (v) => Math.round(v * 10) / 10

// Notenwahl: große Zahlen zum Antippen, bei Noten zusätzlich fein in Zehnteln.
export function ValuePicker({ value, onChange, system }) {
  if (system.id === 'punkte') {
    return (
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: 16 }, (_, i) => i).map((n) => {
          const on = value === n
          return (
            <button
              key={n}
              type="button"
              onClick={() => onChange(n)}
              className="rounded-xl py-3 text-[16px] font-bold transition-transform active:scale-90"
              style={{
                background: on ? qualityColor(n, system) : 'var(--color-surface-2)',
                color: on ? '#0a0a0f' : 'var(--color-ink-dim)',
              }}
            >
              {n}
            </button>
          )
        })}
      </div>
    )
  }
  const set = (v) => onChange(Math.min(6, Math.max(1, round1(v))))
  return (
    <div>
      <div className="grid grid-cols-6 gap-1.5">
        {[1, 2, 3, 4, 5, 6].map((n) => {
          const on = Math.floor(value) === n || value === n
          return (
            <button
              key={n}
              type="button"
              onClick={() => onChange(n)}
              className="rounded-xl py-3 text-lg font-extrabold transition-transform active:scale-90"
              style={{
                background: on ? qualityColor(n, system) : 'var(--color-surface-2)',
                color: on ? '#0a0a0f' : 'var(--color-ink-dim)',
              }}
            >
              {n}
            </button>
          )
        })}
      </div>
      <div className="mt-2.5 flex items-center justify-center gap-4">
        <button type="button" onClick={() => set((value ?? 3) - 0.1)} className="h-10 w-10 rounded-full bg-[var(--color-surface-2)] text-xl font-bold active:scale-90" aria-label="Zehntel besser">
          −
        </button>
        <span className="min-w-16 text-center font-[var(--font-display)] text-2xl font-extrabold" style={{ color: qualityColor(value, system) }}>
          {value == null ? '–' : fmt(value, { id: 'punkte' })}
        </span>
        <button type="button" onClick={() => set((value ?? 3) + 0.1)} className="h-10 w-10 rounded-full bg-[var(--color-surface-2)] text-xl font-bold active:scale-90" aria-label="Zehntel schlechter">
          +
        </button>
      </div>
    </div>
  )
}

// Fach-Chips in den Fachfarben.
export function SubjectChips({ subjects, customColors, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {subjects.map((s) => {
        const col = colorFor(s.color, customColors)
        const on = value === s.name
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onChange(s.name)}
            className="rounded-full px-3.5 py-2 text-sm font-medium transition-transform active:scale-95"
            style={{ background: on ? col.bg : col.soft, color: on ? '#0a0a0f' : col.bg }}
          >
            {s.name}
          </button>
        )
      })}
    </div>
  )
}

export default function GradeSheet({ open, onClose, grade, subjects, customColors, system, profile, onSave, onDelete, presetSubject, defaultTerm, defaultYear }) {
  const [subject, setSubject] = useState('')
  const [value, setValue] = useState(null)
  const kinds = kindsOf(profile)
  const [kind, setKind] = useState(kinds[0].id)
  const [weight, setWeight] = useState(2)
  const [customW, setCustomW] = useState(false)
  const [note, setNote] = useState('')
  const [date, setDate] = useState('') // leer = heute
  const [term, setTerm] = useState(1)
  const [more, setMore] = useState(false)

  useEffect(() => {
    if (!open) return
    if (grade) {
      setSubject(grade.subject)
      setValue(grade.value)
      setKind(grade.kind || kinds[0].id)
      setWeight(grade.weight || 1)
      setCustomW(grade.weight !== defaultWeight(grade.kind, profile))
      setNote(grade.note || '')
      setDate(grade.date || '')
      setTerm(gradeTerm(grade))
      setMore(!!(grade.note || grade.weight !== defaultWeight(grade.kind, profile)))
    } else {
      setSubject(presetSubject || subjects[0]?.name || '')
      setValue(null)
      setKind(kinds[0].id)
      setWeight(kinds[0].weight)
      setCustomW(false)
      setNote('')
      setDate('')
      setTerm(defaultTerm || termOf(todayISO()))
      setMore(false)
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  function pickKind(id) {
    setKind(id)
    if (!customW) setWeight(defaultWeight(id, profile))
  }

  function pickDate(v) {
    setDate(v)
    if (v) setTerm(termOf(v))
  }

  function submit(e) {
    e.preventDefault()
    if (value == null || !subject) return
    const day = date || grade?.date || todayISO()
    // ohne eigenes Datum zählt die Note im gerade gewählten Schuljahr und Halbjahr
    const year = date ? schoolYearOf(date) : grade ? gradeYear(grade) : defaultYear ?? schoolYearOf(day)
    onSave({ subject, value, kind, kindLabel: kinds.find((k) => k.id === kind)?.label || grade?.kindLabel || '', weight, note: note.trim(), date: day, system: system.id, term, year }, grade?.id)
  }

  return (
    <Sheet open={open} onClose={onClose} title={grade ? 'Note bearbeiten' : 'Note eintragen'}>
      <form onSubmit={submit} className="flex flex-col gap-5">
        {subjects.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-dim)]">Lege zuerst unter Einstellungen → Fächer und Farben ein Fach an.</p>
        ) : (
          <SubjectChips subjects={subjects} customColors={customColors} value={subject} onChange={setSubject} />
        )}

        <ValuePicker value={value} onChange={setValue} system={system} />

        <div className="flex flex-wrap gap-2">
          {kinds.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => pickKind(k.id)}
              className="rounded-full px-3.5 py-2 text-sm font-medium"
              style={{
                background: kind === k.id ? 'var(--color-accent)' : 'var(--color-surface-2)',
                color: kind === k.id ? '#0a0a0f' : 'var(--color-ink-dim)',
              }}
            >
              {k.label} · ×{defaultWeight(k.id, profile)}
            </button>
          ))}
        </div>

        <button type="button" onClick={() => setMore((m) => !m)} className="-my-1 self-start text-sm font-semibold text-[var(--color-accent)]">
          {more ? '− Weniger' : '+ Mehr: Halbjahr, Datum, Gewichtung, Notiz'}
        </button>

        {more && (
          <div className="flex flex-col gap-4">
            <div className="flex gap-1 rounded-full bg-[var(--color-surface-2)] p-1">
              {[1, 2].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTerm(t)}
                  className={`flex-1 rounded-full py-2 text-sm font-semibold ${term === t ? 'bg-[var(--color-accent)] text-black' : 'text-[var(--color-ink-faint)]'}`}
                >
                  {t}. Halbjahr
                </button>
              ))}
            </div>
            <label className="text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-faint)]">
              Datum (sonst heute{defaultYear != null ? `, Schuljahr ${yearLabel(defaultYear)}` : ''})
              <input
                type="date"
                value={date}
                onChange={(e) => pickDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl bg-[var(--color-surface-2)] px-3 py-2.5 text-[15px] normal-case tracking-normal text-[var(--color-ink)]"
              />
            </label>
            <label className="flex items-center gap-3 text-sm text-[var(--color-ink-dim)]">
              <input
                type="checkbox"
                checked={customW}
                onChange={(e) => {
                  setCustomW(e.target.checked)
                  if (!e.target.checked) setWeight(defaultWeight(kind, profile))
                }}
              />
              Eigene Gewichtung
              {customW && (
                <input
                  type="number"
                  min="0.1"
                  max="10"
                  step="0.5"
                  value={weight}
                  onChange={(e) => setWeight(Math.max(0.1, Number(e.target.value) || 1))}
                  className="ml-auto w-20 rounded-xl bg-[var(--color-surface-2)] px-3 py-2 text-right text-[var(--color-ink)]"
                />
              )}
            </label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={80}
              placeholder="Notiz (optional), zum Beispiel Thema"
              className="rounded-xl bg-[var(--color-surface-2)] px-3.5 py-3 text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-faint)]"
            />
          </div>
        )}

        <div className="flex gap-3">
          {grade && (
            <Button variant="secondary" onClick={() => onDelete(grade)} className="!text-[#ff6b81]">
              Löschen
            </Button>
          )}
          <Button type="submit" disabled={value == null || !subject} className="flex-1">
            {grade ? 'Speichern' : 'Eintragen'}
          </Button>
        </div>
      </form>
    </Sheet>
  )
}
