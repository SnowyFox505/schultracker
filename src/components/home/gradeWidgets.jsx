import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import GradeRing, { CountUp } from '../GradeRing'
import Sheet from '../Sheet'
import GradeSheet from '../GradeSheet'
import ActionToast from '../ActionToast'
import { useFeedback } from '../../lib/useFeedback'
import { Box, Nothing, label, ink, colorOf, dayMonth } from './widgetBits'
import { fmt, gradeWord, kindLabel, quality, qualityColor, schoolYearOf, summarize, termOf, todayISO, useGrades } from '../../lib/grades'
import { baseId, setWidgetConfig, useWidgetConfigs } from '../../lib/homeLayout'
import { TILE, PRESS } from '../../lib/tile'

// Noten-Widgets für die Startseite. Jedes kann mehrfach vorkommen und hat eigene Einstellungen
// (siehe WidgetSettings unten); die Einstellungen liegen pro Gerät in lib/homeLayout.js.

const DEFAULTS = {
  gradetotal: { scope: 'term', view: 'ring' },
  gradesubject: { subject: '', scope: 'term', view: 'ring' },
  gradelast: { subject: '' },
  gradeall: { scope: 'term' },
}

function useCfg(id) {
  const all = useWidgetConfigs()
  return { ...DEFAULTS[baseId(id)], ...all[id] }
}

// Noten, Schnitte und Zeitraum eines Widgets: "term" = aktuelles Halbjahr, "year" = ganzes Schuljahr.
function useGradeData(cfg) {
  const { profile } = useAuth()
  const { items, system } = useGrades()
  const subjects = profile?.subjects
  const today = todayISO()
  const year = schoolYearOf(today)
  const term = termOf(today)
  const scope = cfg.scope === 'year' ? 'all' : String(term)
  const sum = useMemo(() => summarize(items, subjects || [], year, scope), [items, subjects, year, scope])
  return { items, system, profile, sum, scopeLabel: cfg.scope === 'year' ? `Schuljahr ${year}/${String(year + 1).slice(2)}` : `${term}. Halbjahr` }
}

const newestFirst = (a, b) => (b.date || '').localeCompare(a.date || '')
const oneDecimal = { id: 'punkte' }

// A single line: the small size.
function Line({ title, value, color }) {
  return (
    <Link to="/noten" className={`flex min-h-14 items-center justify-between gap-3 px-5 ${TILE} ${PRESS}`}>
      <span className={`shrink-0 ${label}`}>{title}</span>
      <span className="min-w-0 truncate text-right text-lg font-extrabold tabular-nums" style={color && { color: ink(color) }}>
        {value}
      </span>
    </Link>
  )
}

// Der Schnitt als Ring, große Zahl oder Balken.
function AvgView({ value, system, view, big }) {
  const color = qualityColor(value, system)
  const word = gradeWord(value, system)
  if (view === 'number') {
    return (
      <div className="py-1 text-center" style={{ color }}>
        <CountUp value={value} system={system} className={`font-[var(--font-display)] font-extrabold leading-none ${big ? 'text-7xl' : 'text-6xl'}`} />
        {word && <p className="mt-2 text-sm font-semibold">{word}</p>}
      </div>
    )
  }
  if (view === 'bar') {
    return (
      <div>
        <div className="flex items-baseline justify-between gap-3" style={{ color }}>
          <CountUp value={value} system={system} className={`font-[var(--font-display)] font-extrabold leading-none ${big ? 'text-6xl' : 'text-5xl'}`} />
          {word && <span className="text-sm font-semibold">{word}</span>}
        </div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-[var(--color-surface-2)]">
          <motion.div
            className="h-full rounded-full"
            style={{ background: color }}
            initial={{ width: 0 }}
            animate={{ width: `${Math.max(4, quality(value, system) * 100)}%` }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      </div>
    )
  }
  return <GradeRing value={value} system={system} label="Schnitt" size={big ? 172 : 140} />
}

const Caption = ({ children }) => <p className="mt-3 text-center text-xs text-[var(--color-ink-faint)]">{children}</p>

// Eine Note als runde Marke in ihrer Güte-Farbe.
function Dot({ g, system, size = 'h-10 w-10 text-sm' }) {
  const c = qualityColor(g.value, system)
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-extrabold tabular-nums ${size}`}
      style={{ color: c, background: `color-mix(in srgb, ${c} 16%, transparent)`, border: `1.5px solid color-mix(in srgb, ${c} 55%, transparent)` }}
    >
      {fmt(g.value, oneDecimal)}
    </span>
  )
}

// Alle Fächer als Balken, die besten oben.
function SubjectBars({ rows, system, data, max }) {
  const sorted = [...rows].filter((r) => r.avg != null).sort((a, b) => quality(b.avg, system) - quality(a.avg, system))
  return (
    <ul className="flex flex-col gap-3">
      {sorted.slice(0, max).map((r) => {
        const c = qualityColor(r.avg, system)
        return (
          <li key={r.name} className="grid grid-cols-[minmax(0,6.5rem)_1fr_2.75rem] items-center gap-3">
            <span className="flex min-w-0 items-center gap-2 text-sm font-semibold">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colorOf(data, r.name) }} />
              <span className="truncate">{r.name}</span>
            </span>
            <span className="h-2 overflow-hidden rounded-full bg-[var(--color-surface-2)]">
              <motion.span
                className="block h-full rounded-full"
                style={{ background: c }}
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(6, quality(r.avg, system) * 100)}%` }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              />
            </span>
            <span className="text-right text-sm font-extrabold tabular-nums" style={{ color: c }}>
              {fmt(r.avg, system)}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function GradeTotal({ id, data, size }) {
  const cfg = useCfg(id)
  const { sum, system, scopeLabel } = useGradeData(cfg)
  if (size === 's') return <Line title="Schnitt" value={fmt(sum.total, system)} color={sum.total != null ? qualityColor(sum.total, system) : null} />
  return (
    <Box title="Notenschnitt" to="/noten">
      {sum.total == null ? (
        <Nothing>Noch keine Noten in diesem Zeitraum.</Nothing>
      ) : (
        <>
          <AvgView value={sum.total} system={system} view={cfg.view} big={size === 'l'} />
          <Caption>
            {scopeLabel} · {sum.count} {sum.count === 1 ? 'Note' : 'Noten'}
          </Caption>
          {size === 'l' && sum.rows.length > 0 && (
            <div className="mt-5 border-t border-white/[0.07] pt-4">
              <SubjectBars rows={sum.rows} system={system} data={data} max={6} />
            </div>
          )}
        </>
      )}
    </Box>
  )
}

function GradeSubject({ id, data, size }) {
  const cfg = useCfg(id)
  const { sum, system, scopeLabel } = useGradeData(cfg)
  // nothing chosen yet: show the first subject that has grades
  const name = cfg.subject || sum.rows[0]?.name
  const row = sum.rows.find((r) => r.name === name)
  if (size === 's') return <Line title={name || 'Fach'} value={fmt(row?.avg ?? null, system)} color={row ? qualityColor(row.avg, system) : null} />
  const title = name ? (
    <span className="flex min-w-0 items-center gap-2">
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colorOf(data, name) }} />
      <span className="truncate">{name}</span>
    </span>
  ) : (
    'Fach-Schnitt'
  )
  const grades = row ? [...row.list].sort(newestFirst).slice(0, size === 'l' ? 8 : 5) : []
  return (
    <Box title={title} aria={name || 'Fach-Schnitt'} to="/noten">
      {!row ? (
        <Nothing>{name ? 'In diesem Zeitraum gibt es hier noch keine Noten.' : 'Wähle in den Einstellungen des Widgets ein Fach.'}</Nothing>
      ) : (
        <>
          <AvgView value={row.avg} system={system} view={cfg.view} big={size === 'l'} />
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {grades.map((g) => (
              <Dot key={g.id} g={g} system={system} />
            ))}
          </div>
          <Caption>
            {scopeLabel} · {row.list.length} {row.list.length === 1 ? 'Note' : 'Noten'}
          </Caption>
        </>
      )}
    </Box>
  )
}

function GradeLast({ id, data, size }) {
  const cfg = useCfg(id)
  const { items, system, profile } = useGradeData(cfg)
  const list = useMemo(() => items.filter((g) => !cfg.subject || g.subject === cfg.subject).sort(newestFirst), [items, cfg.subject])
  if (size === 's') {
    const g = list[0]
    return <Line title="Letzte Note" value={g ? `${g.subject} · ${fmt(g.value, oneDecimal)}` : '–'} color={g ? qualityColor(g.value, system) : null} />
  }
  return (
    <Box title={cfg.subject ? `Letzte Noten · ${cfg.subject}` : 'Letzte Noten'} to="/noten">
      {list.length === 0 ? (
        <Nothing>Noch keine Noten eingetragen.</Nothing>
      ) : (
        <ul className="-my-1.5">
          {list.slice(0, size === 'l' ? 6 : 3).map((g) => (
            <li key={g.id}>
              <Link to="/noten" className="flex items-center gap-3 py-2">
                <Dot g={g} system={system} size="h-11 w-11 text-[15px]" />
                <span className="min-w-0">
                  {/* with one subject chosen, its name would repeat on every row: the kind leads instead */}
                  <span className="block truncate font-semibold" style={cfg.subject ? undefined : { color: ink(colorOf(data, g.subject)) }}>
                    {cfg.subject ? kindLabel(g, profile) : g.subject}
                  </span>
                  <span className="block truncate text-xs text-[var(--color-ink-faint)]">
                    {cfg.subject ? dayMonth(g.date) : `${kindLabel(g, profile)} · ${dayMonth(g.date)}`}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Box>
  )
}

function GradeAll({ id, data, size }) {
  const cfg = useCfg(id)
  const { sum, system, scopeLabel } = useGradeData(cfg)
  if (size === 's') return <Line title="Fächer" value={`${sum.rows.length} mit Noten`} />
  return (
    <Box title="Fächer im Überblick" to="/noten">
      {sum.rows.length === 0 ? (
        <Nothing>Noch keine Noten in diesem Zeitraum.</Nothing>
      ) : (
        <>
          <SubjectBars rows={sum.rows} system={system} data={data} max={size === 'l' ? 10 : 5} />
          <Caption>{scopeLabel}</Caption>
        </>
      )}
    </Box>
  )
}

const PlusIcon = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
)

// Schnell eintragen: öffnet das gleiche Blatt wie die Notenseite, ohne dass man dorthin wechseln muss.
function GradeNew({ data, size }) {
  const { profile } = useAuth()
  const { system, add } = useGrades()
  const { toast, guard } = useFeedback()
  const [open, setOpen] = useState(null) // { subject? }
  const subjects = profile?.subjects || []
  const sheet = (
    <>
      <GradeSheet
        open={!!open}
        onClose={() => setOpen(null)}
        presetSubject={open?.subject}
        subjects={subjects}
        customColors={profile?.customColors || []}
        system={system}
        profile={profile}
        onSave={(values) => {
          guard(add(values))
          setOpen(null)
        }}
        onDelete={() => setOpen(null)}
      />
      <ActionToast toast={toast} />
    </>
  )
  if (size === 's') {
    return (
      <>
        <button type="button" onClick={() => setOpen({})} className={`flex min-h-14 w-full items-center justify-between gap-3 px-5 text-left ${TILE} ${PRESS}`}>
          <span className={label}>Neue Note</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-dashed border-[var(--color-accent)] text-[var(--color-accent)]">
            <PlusIcon size={16} />
          </span>
        </button>
        {sheet}
      </>
    )
  }
  return (
    <>
      <section className={`p-5 ${TILE}`}>
        <button type="button" onClick={() => setOpen({})} className={`flex w-full items-center gap-4 text-left ${PRESS}`}>
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
            <PlusIcon size={26} />
          </span>
          <span className="min-w-0">
            <span className="block text-lg font-bold leading-tight">Neue Note</span>
            <span className="mt-1 block text-xs text-[var(--color-ink-faint)]">Eintragen, der Schnitt rechnet sich von selbst.</span>
          </span>
        </button>
        {size === 'l' && subjects.length > 0 && (
          <div className="mt-4 border-t border-white/[0.07] pt-4">
            <p className={`mb-2.5 ${label}`}>Gleich in ein Fach</p>
            <div className="flex flex-wrap gap-2">
              {subjects.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => setOpen({ subject: s.name })}
                  className="flex min-h-10 items-center gap-2 rounded-full bg-[var(--color-surface-2)] px-4 text-sm font-semibold active:scale-95"
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorOf(data, s.name) }} />
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
      {sheet}
    </>
  )
}

export const GRADE_WIDGETS = {
  gradetotal: { name: 'Notenschnitt', hint: 'Gesamtschnitt als Ring, Zahl oder Balken', Component: GradeTotal, sizes: true, multi: true, fields: ['scope', 'view'] },
  gradesubject: { name: 'Fach-Schnitt', hint: 'Schnitt und letzte Noten eines Fachs', Component: GradeSubject, sizes: true, multi: true, fields: ['subject', 'scope', 'view'] },
  gradelast: { name: 'Letzte Noten', hint: 'Die neuesten Noten mit Fach und Datum', Component: GradeLast, sizes: true, multi: true, fields: ['subject'] },
  gradenew: { name: 'Neue Note', hint: 'Schnell eine Note eintragen', Component: GradeNew, sizes: true },
  gradeall: { name: 'Fächer im Überblick', hint: 'Alle Schnitte als Balken', Component: GradeAll, sizes: true, fields: ['scope'] },
}

// ---- settings --------------------------------------------------------------------

function Pills({ name, value, options, onChange }) {
  return (
    <div role="group" aria-label={name} className="flex flex-wrap gap-1.5">
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`min-h-10 rounded-full px-4 text-sm font-semibold transition-colors ${
            value === key ? 'bg-[var(--color-accent)] text-black' : 'bg-[var(--color-surface-2)] text-[var(--color-ink-dim)]'
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

const Field = ({ title, children }) => (
  <div className="mb-5">
    <p className={`mb-2 ${label}`}>{title}</p>
    {children}
  </div>
)

// The options of a grade widget (what the settings window and the preview before adding both show).
export function SettingsFields({ id }) {
  const { profile } = useAuth()
  const cfg = useCfg(id)
  const fields = GRADE_WIDGETS[baseId(id)]?.fields || []
  const subjects = (profile?.subjects || []).map((s) => s.name)
  const set = (values) => setWidgetConfig(id, values)
  const anyOf = baseId(id) === 'gradelast'
  return (
    <>
      {fields.includes('subject') && (
        <Field title="Fach">
          <Pills name="Fach" value={cfg.subject} onChange={(subject) => set({ subject })} options={[...(anyOf ? [['', 'Alle Fächer']] : []), ...subjects.map((n) => [n, n])]} />
          {subjects.length === 0 && <p className="text-sm text-[var(--color-ink-faint)]">Du hast noch keine Fächer. Leg sie in den Einstellungen an.</p>}
        </Field>
      )}
      {fields.includes('scope') && (
        <Field title="Zeitraum">
          <Pills name="Zeitraum" value={cfg.scope} onChange={(scope) => set({ scope })} options={[['term', 'Aktuelles Halbjahr'], ['year', 'Ganzes Schuljahr']]} />
        </Field>
      )}
      {fields.includes('view') && (
        <Field title="Darstellung">
          <Pills name="Darstellung" value={cfg.view} onChange={(view) => set({ view })} options={[['ring', 'Ring'], ['number', 'Zahl'], ['bar', 'Balken']]} />
        </Field>
      )}
    </>
  )
}

// The little settings window of a grade widget: opens from the gear in the editor and right after adding one.
export function WidgetSettings({ id, onClose }) {
  const def = id ? GRADE_WIDGETS[baseId(id)] : null
  return (
    <Sheet open={!!def} onClose={onClose} title={def?.name || ''}>
      {def && (
        <div>
          <SettingsFields id={id} />
          <p className="mb-4 text-xs text-[var(--color-ink-faint)]">Die Größe stellst du direkt am Widget ein.</p>
          <button type="button" onClick={onClose} className="min-h-12 w-full rounded-full bg-[var(--color-accent)] text-sm font-bold text-black">
            Fertig
          </button>
        </div>
      )}
    </Sheet>
  )
}
