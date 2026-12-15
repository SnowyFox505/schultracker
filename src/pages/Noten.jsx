import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { useFeedback } from '../lib/useFeedback'
import { colorFor } from '../lib/constants'
import { TILE, PRESS } from '../lib/tile'
import {
  defaultWeight,
  kindLabel,
  fmt,
  qualityColor,
  gradeYear,
  schoolYearOf,
  termOf,
  summarize,
  todayISO,
  useGrades,
  yearLabel,
} from '../lib/grades'
import PageTransition from '../components/PageTransition'
import PageTitle from '../components/PageTitle'
import Fab from '../components/Fab'
import ActionToast from '../components/ActionToast'
import EmptyState from '../components/EmptyState'
import GradeRing, { CountUp } from '../components/GradeRing'
import GradeSheet from '../components/GradeSheet'
import GradeCalc from '../components/GradeCalc'
import GradeSettings from '../components/GradeSettings'

const iconProps = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
const CalcIcon = () => (
  <svg {...iconProps}>
    <rect x="5" y="3" width="14" height="18" rx="3" />
    <path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" />
  </svg>
)
const SlidersIcon = () => (
  <svg {...iconProps}>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
  </svg>
)

const SCOPES = [
  { id: '1', label: '1. Halbjahr' },
  { id: '2', label: '2. Halbjahr' },
  { id: 'all', label: 'Gesamtjahr' },
]
// Wort zum Durchschnitt, nur bei Noten (1 bis 6).
function gradeWord(v, system) {
  if (v == null || system.id !== 'note') return ''
  const r = Math.round(v)
  return ['', 'sehr gut', 'gut', 'befriedigend', 'ausreichend', 'mangelhaft', 'ungenügend'][Math.min(6, Math.max(1, r))]
}

const readLS = (k, d) => {
  try {
    return localStorage.getItem(k) || d
  } catch {
    return d
  }
}

export default function Noten() {
  const { profile } = useAuth()
  const { items, hidden, system, add, update, remove, restore } = useGrades()
  const { toast, guard, removeWithUndo } = useFeedback()
  const subjects = profile?.subjects || []
  const customColors = profile?.customColors || []

  const nowYear = schoolYearOf(todayISO())
  // merkt sich Schuljahr und Zeitraum vom letzten Besuch, sonst das aktuelle Halbjahr
  const [year, setYearState] = useState(() => Number(readLS('gradesYear', nowYear)) || nowYear)
  const [scope, setScopeState] = useState(() => readLS('gradesScope', String(termOf(todayISO()))))
  const remember = (k, v) => {
    try {
      localStorage.setItem(k, String(v))
    } catch {
      /* egal */
    }
  }
  const setYear = (v) => {
    setYearState(v)
    remember('gradesYear', v)
  }
  const setScope = (v) => {
    setScopeState(v)
    remember('gradesScope', v)
  }
  const [sheet, setSheet] = useState(null) // { grade?, subject? }
  const [calc, setCalc] = useState(false)
  const [settings, setSettings] = useState(false)
  const [openSubject, setOpenSubject] = useState(null)

  const years = useMemo(() => {
    const set = new Set([nowYear, ...items.map((g) => gradeYear(g))])
    return [...set].sort((a, b) => b - a)
  }, [items, nowYear])
  const yi = years.indexOf(year)

  const { rows, total } = useMemo(() => summarize(items, subjects, year, scope), [items, subjects, year, scope])
  const colorOf = (name) => {
    const s = subjects.find((x) => x.name === name)
    return s ? colorFor(s.color, customColors) : { bg: 'var(--color-accent)', soft: 'var(--color-accent-soft)' }
  }

  function save(data, id) {
    if (id) guard(update(id, data))
    else guard(add(data))
    setSheet(null)
  }
  const del = (g) => {
    setSheet(null)
    removeWithUndo('Note gelöscht', () => remove(g.id), () => restore(g))
  }

  return (
    <>
      <PageTransition>
        <PageTitle className="mb-5">Noten</PageTitle>

        {/* Schuljahr */}
        <div className="mb-3 flex items-center justify-between">
          <button type="button" disabled={yi >= years.length - 1} onClick={() => setYear(years[yi + 1])} className="p-2 text-xl text-[var(--color-ink-dim)] disabled:opacity-25" aria-label="Früheres Schuljahr">
            ‹
          </button>
          <span className="text-sm font-semibold text-[var(--color-ink-dim)]">Schuljahr {yearLabel(year)}</span>
          <button type="button" disabled={yi <= 0} onClick={() => setYear(years[yi - 1])} className="p-2 text-xl text-[var(--color-ink-dim)] disabled:opacity-25" aria-label="Späteres Schuljahr">
            ›
          </button>
        </div>

        {/* Halbjahr / Gesamtjahr */}
        <div className="mb-5 flex gap-1 rounded-full bg-[var(--color-surface-2)] p-1">
          {SCOPES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setScope(s.id)}
              className="relative flex-1 rounded-full py-2 text-[13px] font-semibold"
              style={{ color: scope === s.id ? '#0a0a0f' : 'var(--color-ink-faint)' }}
            >
              {scope === s.id && (
                <motion.span layoutId="gradeScope" className="absolute inset-0 rounded-full bg-[var(--color-accent)]" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
              )}
              <span className="relative">{s.label}</span>
            </button>
          ))}
        </div>

        {/* Kopf: Gesamtschnitt */}
        <div className="mb-6">
          <GradeRing value={total} system={system} label="Schnitt" />
          <p className="mt-3 text-center text-xs text-[var(--color-ink-faint)]">
            Je voller der Ring, desto besser ({system.id === 'note' ? 'voll = 1,0' : 'voll = 15 Punkte'}).
          </p>
        </div>

        <div className="mb-5 flex gap-2">
          <button type="button" onClick={() => setCalc(true)} className={`flex flex-1 items-center justify-center gap-2 rounded-2xl py-3 text-[15px] font-semibold ${TILE} ${PRESS}`}>
            <CalcIcon />
            Probe-Rechner
          </button>
          <button type="button" onClick={() => setSettings(true)} className={`flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-[15px] font-semibold ${TILE} ${PRESS}`}>
            <SlidersIcon />
            Einstellungen
          </button>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            className="mt-4"
            text={items.length === 0 ? 'Noch keine Noten. Trag deine erste ein, dann rechne ich den Schnitt aus.' : 'In diesem Zeitraum gibt es noch keine Noten.'}
            actionLabel="Note eintragen"
            onAction={() => setSheet({})}
          />
        ) : (
          <div className="flex flex-col gap-2.5">
            {rows.map((r, i) => (
              <SubjectCard
                key={r.name}
                row={r}
                i={i}
                system={system}
                color={colorOf(r.name)}
                profile={profile}
                open={openSubject === r.name}
                onToggle={() => setOpenSubject(openSubject === r.name ? null : r.name)}
                onEdit={(g) => setSheet({ grade: g })}
                onAdd={() => setSheet({ subject: r.name })}
              />
            ))}
          </div>
        )}

        {hidden > 0 && (
          <div className="mt-4 rounded-2xl bg-[var(--color-accent-soft)] p-4 text-sm text-[var(--color-ink-dim)]">
            <p>
              <b className="text-[var(--color-ink)]">{hidden} {hidden === 1 ? 'Note' : 'Noten'}</b> im anderen Notensystem ({system.id === 'note' ? 'Punkte' : 'Noten 1 bis 6'}) sind gespeichert, aber hier ausgeblendet. Es ist nichts verloren.
            </p>
            <button type="button" onClick={() => setSettings(true)} className="mt-2 font-semibold text-[var(--color-accent)]">
              Notensystem ändern
            </button>
          </div>
        )}

      </PageTransition>

      <ActionToast toast={toast} />
      <Fab onClick={() => setSheet({})} label="Note eintragen" />

      <GradeSheet
        open={!!sheet}
        onClose={() => setSheet(null)}
        grade={sheet?.grade}
        presetSubject={sheet?.subject}
        defaultTerm={scope === 'all' ? termOf(todayISO()) : Number(scope)}
        defaultYear={year}
        subjects={subjects}
        customColors={customColors}
        system={system}
        profile={profile}
        onSave={save}
        onDelete={del}
      />
      <GradeCalc open={calc} onClose={() => setCalc(false)} items={items} subjects={subjects} customColors={customColors} system={system} profile={profile} year={year} scope={scope} />
      <GradeSettings open={settings} onClose={() => setSettings(false)} hidden={hidden} />
    </>
  )
}

// Eine Note als runde Marke in ihrer Güte-Farbe, darunter die Art ausgeschrieben.
function GradeDot({ g, system, profile, onEdit }) {
  const c = qualityColor(g.value, system)
  const name = kindLabel(g, profile)
  const odd = g.weight !== defaultWeight(g.kind, profile)
  return (
    <button type="button" onClick={() => onEdit(g)} className="group flex w-[4.75rem] shrink-0 flex-col items-center gap-1 text-center active:scale-95" aria-label={`${fmt(g.value, { id: 'punkte' })} in ${name}, bearbeiten`}>
      <span
        className="flex h-11 w-11 items-center justify-center rounded-full text-[15px] font-extrabold"
        style={{ color: c, background: `color-mix(in srgb, ${c} 16%, transparent)`, border: `1.5px solid color-mix(in srgb, ${c} 55%, transparent)` }}
      >
        {fmt(g.value, { id: 'punkte' })}
      </span>
      <span className="max-w-full text-[11px] font-medium leading-none text-[var(--color-ink-dim)]">{name}</span>
      {odd && <span className="-mt-0.5 text-[10px] leading-none text-[var(--color-ink-faint)]">Gewicht {String(g.weight).replace('.', ',')}</span>}
    </button>
  )
}

// Karte pro Fach: Fachname mit Farbpunkt, Durchschnitt rechts, darunter die einzelnen Noten.
function SubjectCard({ row, i, system, color, profile, onEdit, onAdd }) {
  const c = qualityColor(row.avg, system)
  const grades = [...row.list].sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.04, type: 'spring', stiffness: 300, damping: 26 }}
      className={`p-4 ${TILE}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: color.bg }} />
          <div className="min-w-0">
            <h2 className="truncate text-[17px] font-bold leading-tight">{row.name}</h2>
            <p className="text-xs text-[var(--color-ink-faint)]">
              {row.list.length} {row.list.length === 1 ? 'Note' : 'Noten'}
            </p>
          </div>
        </div>
        <div className="text-right">
          <CountUp value={row.avg} system={system} className="font-[var(--font-display)] text-[1.75rem] font-extrabold leading-none" />
          <p className="mt-1 text-[11px] font-medium leading-none" style={{ color: c }}>
            {gradeWord(row.avg, system)}
          </p>
        </div>
      </div>
      {/* eine Reihe: „Neue Note“ bleibt links, danach die neueste Note zuerst, ältere rutschen nach rechts und blenden aus */}
      <div
        className="-mx-4 mt-4 flex items-start gap-1 overflow-x-auto px-4 pb-1 pr-14 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{
          WebkitMaskImage: 'linear-gradient(to right, #000 calc(100% - 3.5rem), transparent)',
          maskImage: 'linear-gradient(to right, #000 calc(100% - 3.5rem), transparent)',
        }}
      >
        <button
          type="button"
          onClick={onAdd}
          className="flex w-[4.75rem] shrink-0 flex-col items-center gap-1 text-center active:scale-95"
          aria-label={`Note in ${row.name} eintragen`}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-dashed border-[var(--color-accent)] text-lg text-[var(--color-accent)]">+</span>
          <span className="text-[11px] font-medium leading-none text-[var(--color-ink-dim)]">Neue Note</span>
        </button>
        {grades.map((g) => (
          <GradeDot key={g.id} g={g} system={system} profile={profile} onEdit={onEdit} />
        ))}
      </div>
    </motion.div>
  )
}
