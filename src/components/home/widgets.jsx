import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { HeroCard, StatChip, UpcomingTile, Section, EmptyNote, shortDue } from './pieces'
import { TaskIcon, ClockIcon, GridIcon } from '../navIcons'
import { NAV_ITEMS } from '../../lib/navItems'
import { SketchThumbnail, strokesFromFirestore } from '../SketchPad'
import { subjectColor } from '../../lib/constants'
import { daysUntil, progress } from '../../lib/projects'
import { isoDay } from '../../lib/useHomeData'
import { TILE, PRESS } from '../../lib/tile'

const label = 'text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-faint)]'
const soft = (c) => `color-mix(in srgb, ${c} 16%, transparent)`
// Subject colours can be very dark (custom colours); mixed with the text colour they stay readable.
const ink = (c) => `color-mix(in srgb, ${c} 52%, var(--color-ink))`
const ACCENT = 'var(--color-accent)'
const colorOf = (data, name, fallback = ACCENT) => subjectColor(name, data.subjects, data.customColors)?.bg || fallback
const dayMonth = (iso) => new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })
const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

function Box({ title, to, children, className = '' }) {
  return (
    <section className={`p-5 ${TILE} ${className}`}>
      {title && (
        <h2 className={`mb-3 flex items-center justify-between ${label}`}>
          {title}
          {to && (
            <Link to={to} aria-label={`${title} öffnen`} className="-m-2 p-2 text-lg leading-none">
              ›
            </Link>
          )}
        </h2>
      )}
      {children}
    </section>
  )
}

const Nothing = ({ children }) => <p className="text-sm text-[var(--color-ink-faint)]">{children}</p>

function Hero({ data }) {
  return (
    // HeroCard brings its own bottom margin for the classic layout; the grid does the spacing here
    <div className="[&>*]:!mb-0">
      <HeroCard
        hero={data.hero}
        periodRange={data.periodRange}
        hasPlan={Object.keys(data.lessons).length > 0}
        notOverYet={data.notOverYet}
        todayEnd={data.todayEnd}
        customColors={data.customColors}
        loading={data.scheduleLoading}
      />
    </div>
  )
}

function Stats({ data }) {
  return (
    <div className="grid grid-cols-3 gap-2.5">
      <StatChip to="/hausaufgaben" i={0} color="var(--color-accent)" icon={TaskIcon} label="Hausaufgaben" value={String(data.openHomework.length)} />
      <StatChip
        to="/pruefungen"
        i={1}
        color="#60c7ff"
        icon={ClockIcon}
        label="Nächster Test"
        value={data.nextTest ? shortDue(daysUntil(data.nextTest.date)) : '—'}
      />
      <StatChip i={2} color="#5be0a0" icon={GridIcon} label="Diese Woche" value={String(data.weekCount)} />
    </div>
  )
}

function Quick() {
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {[
        ['Aufgabe', '/hausaufgaben'],
        ['Test', '/pruefungen'],
        ['Notiz', '/notizen'],
      ].map(([text, to]) => (
        <Link key={to} to={`${to}?neu=1`} className={`flex min-h-12 items-center justify-center gap-1 text-sm font-semibold ${TILE} ${PRESS}`}>
          <span className="text-[var(--color-accent)]">+</span>
          {text}
        </Link>
      ))}
    </div>
  )
}

const TASK_ROWS = { s: 3, m: 6, l: 14 }

function Tasks({ data, size }) {
  const sorted = [...data.openHomework].sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
  const shown = sorted.slice(0, TASK_ROWS[size])
  return (
    <Box title="Offene Aufgaben" to="/hausaufgaben">
      {shown.length === 0 && <Nothing>Alles erledigt. 🎉</Nothing>}
      <AnimatePresence initial={false}>
        {shown.map((hw) => (
          <TaskRow key={hw.id} hw={hw} data={data} />
        ))}
      </AnimatePresence>
      {sorted.length > shown.length && (
        <Link to="/hausaufgaben" className="mt-1 block text-sm font-semibold text-[var(--color-accent)]">
          + {sorted.length - shown.length} weitere
        </Link>
      )}
    </Box>
  )
}

function TaskRow({ hw, data }) {
  const [ticked, setTicked] = useState(false)
  const color = colorOf(data, hw.subject)
  const d = hw.dueDate ? daysUntil(hw.dueDate) : null
  const due = d === null ? '' : d < 0 ? `seit ${dayMonth(hw.dueDate)} fällig` : shortDue(d)

  function tick() {
    if (ticked) return
    setTicked(true)
    // let the tick be seen before the row disappears
    setTimeout(() => {
      data.onCheckOff(hw)
      // if it was brought back with "Rückgängig" the row stays mounted, so untick it
      setTimeout(() => setTicked(false), 400)
    }, 450)
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-3 overflow-hidden">
      <button type="button" onClick={tick} aria-label={`${hw.title || 'Skizze'} abhaken`} className="shrink-0 py-2 pl-0.5 pr-1">
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold text-black transition-colors ${
            ticked ? 'border-[var(--color-accent)] bg-[var(--color-accent)]' : 'border-[var(--color-ink-faint)]'
          }`}
        >
          {ticked ? '✓' : ''}
        </span>
      </button>
      <Link to="/hausaufgaben" className="block min-w-0 flex-1 py-2">
        {hw.sketch?.length > 0 ? (
          <SketchThumbnail strokes={strokesFromFirestore(hw.sketch)} className="h-6 w-20" />
        ) : (
          <span className={`block truncate text-[15px] font-medium ${ticked ? 'text-[var(--color-ink-faint)] line-through' : ''}`}>{hw.title}</span>
        )}
        <span className="block truncate text-xs text-[var(--color-ink-faint)]">
          <span style={{ color: ink(color) }}>{hw.subject || 'Allgemein'}</span>
          {due && ` · ${due}`}
        </span>
      </Link>
    </motion.div>
  )
}

const UPCOMING_ROWS = { s: 4, m: 8, l: 14 }
const TILE_COLUMNS = { 1: 'grid-cols-2', 2: 'grid-cols-4', 3: 'grid-cols-5' }

function Upcoming({ data, size, width, hasTasks }) {
  // homework already has its own list when that widget is on the page, so it isn't shown twice
  const list = (hasTasks ? data.upcoming.filter((i) => i.kind !== 'homework') : data.upcoming).slice(0, UPCOMING_ROWS[size])
  return (
    <Section title="Steht an">
      {list.length === 0 ? (
        <EmptyNote text={hasTasks ? 'Keine Tests oder Termine in Sicht.' : 'Nichts Dringendes in Sicht.'} />
      ) : (
        <div className={`grid gap-2.5 ${TILE_COLUMNS[width]}`}>
          {list.map((entry, i) => (
            <UpcomingTile
              key={entry.id}
              item={entry}
              i={i}
              wide={i === 0 || (width === 1 && i === list.length - 1 && list.length % 2 === 0)}
              color={subjectColor(entry.subjectName, data.subjects, data.customColors)}
            />
          ))}
        </div>
      )}
    </Section>
  )
}

const WEEK_DAYS = { s: 5, m: 7, l: 14 }

function Week({ data, size }) {
  const today = new Date(data.now.getFullYear(), data.now.getMonth(), data.now.getDate())
  const todayIso = isoDay(today)
  // after school with nothing left for today, start with tomorrow
  const busyToday = [...data.tests.map((t) => t.date), ...data.openHomework.map((h) => h.dueDate), ...data.projects.map((p) => p.dueDate)].includes(todayIso)
  const first = data.doneForToday && !busyToday ? 1 : 0
  const days = Array.from({ length: WEEK_DAYS[size] }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + first + i))

  const chips = (iso) => {
    const list = data.tests
      .filter((t) => t.date === iso)
      .map((t) => {
        const text = t.kind === 'termin' ? t.topic || t.subject || 'Termin' : `${t.subject ? `${t.subject} ` : ''}Test`
        return { key: t.id, text, color: colorOf(data, t.subject, '#60c7ff') }
      })
    const tasks = data.openHomework.filter((h) => h.dueDate === iso).length
    if (tasks) list.push({ key: 'tasks', text: `${tasks} ${tasks === 1 ? 'Aufgabe' : 'Aufgaben'}`, color: ACCENT })
    data.projects.filter((p) => !p.archived && p.dueDate === iso).forEach((p) => list.push({ key: p.id, text: p.name, color: '#a78bfa' }))
    return list
  }

  return (
    <Box title={`Nächste ${WEEK_DAYS[size]} Tage`}>
      {days.map((day) => {
        const iso = isoDay(day)
        const list = chips(iso)
        return (
          <div key={iso} className="flex items-center gap-3 border-b border-[var(--color-border)] py-2 last:border-0 last:pb-0">
            <span className="w-14 shrink-0 text-sm font-semibold">
              {iso === todayIso ? 'Heute' : day.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '')}{' '}
              {iso !== todayIso && <span className="text-[var(--color-ink-faint)]">{day.getDate()}</span>}
            </span>
            <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
              {list.length ? (
                list.map((c) => (
                  <span key={c.key} className="max-w-full truncate rounded-full px-2.5 py-1 text-xs font-semibold" style={{ background: soft(c.color), color: ink(c.color) }}>
                    {c.text}
                  </span>
                ))
              ) : (
                <span className="py-1 text-xs text-[var(--color-ink-faint)]">frei</span>
              )}
            </div>
          </div>
        )
      })}
    </Box>
  )
}

const ROW = { s: 'py-1.5', m: 'py-2.5', l: 'py-4' }

function Timeline({ data, size }) {
  const plan = data.planDay
  if (data.scheduleLoading) {
    return (
      <Box title="Tagesplan">
        <Nothing>Lädt deinen Stundenplan …</Nothing>
      </Box>
    )
  }
  if (!plan) {
    return (
      <Box title="Tagesplan">
        <Nothing>Dein Stundenplan ist noch leer.</Nothing>
        <Link to="/stundenplan" className="mt-2 block text-sm font-semibold text-[var(--color-accent)]">
          Stundenplan eintragen
        </Link>
      </Box>
    )
  }

  const lessons = data.lessonsOf(plan.key)
  const iso = isoDay(plan.date)
  const due = data.tests.filter((t) => t.date === iso)
  const subjects = new Set(lessons.map((l) => l.subject))
  // Entries without a lesson that day (e.g. "Allgemein") become all-day events on top.
  const allDay = [
    ...due
      .filter((t) => !t.subject || !subjects.has(t.subject))
      .map((t) => ({
        key: t.id,
        to: '/pruefungen',
        kind: t.kind === 'termin' ? 'Termin' : 'Test',
        text: t.topic ? (t.subject ? `${t.subject}: ${t.topic}` : t.topic) : t.subject || (t.kind === 'termin' ? 'Termin' : 'Test'),
        color: colorOf(data, t.subject),
      })),
    ...data.projects
      .filter((p) => !p.archived && p.dueDate === iso)
      .map((p) => ({ key: p.id, to: `/projekte/${p.id}`, kind: 'Abgabe', text: p.name, color: '#a78bfa' })),
  ]

  const first = lessons[0].period
  const last = lessons[lessons.length - 1].period
  const rows = data.periods.filter((p) => p.period >= first && p.period <= last)
  const title = plan.today
    ? 'Heute'
    : plan.label === 'Morgen'
      ? `Morgen, ${plan.date.toLocaleDateString('de-DE', { weekday: 'long' })}`
      : `${plan.label}, ${plan.date.toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })}`

  return (
    <Box title={title} to="/stundenplan">
      {allDay.map((e) => (
        <div key={e.key} className="mb-2 flex gap-3">
          <span className="w-11 shrink-0 pt-2.5 text-[10px] uppercase text-[var(--color-ink-faint)]">Ganzt.</span>
          <Link
            to={e.to}
            className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border px-3.5 py-2"
            style={{ background: soft(e.color), borderColor: soft(e.color) }}
          >
            <span className="truncate text-sm font-semibold">{e.text}</span>
            <span className="shrink-0 text-xs text-[var(--color-ink-faint)]">{e.kind}</span>
          </Link>
        </div>
      ))}
      {rows.map((p, i) => {
        const lesson = lessons.find((l) => l.period === p.period)
        const color = lesson ? colorOf(data, lesson.subject, '#94a3b8') : null
        const running = plan.today && data.nowMin >= p.startMin && data.nowMin < p.endMin
        const over = plan.today && data.nowMin >= p.endMin
        const marks = lesson ? due.filter((t) => t.subject === lesson.subject) : []
        const pause = size !== 's' && rows[i + 1] && rows[i + 1].startMin > p.endMin
        return (
          <div key={p.period} className={over ? 'opacity-45' : ''}>
            <div className="flex gap-3">
              <span className="w-11 shrink-0 pt-1.5 text-xs tabular-nums text-[var(--color-ink-faint)]">{p.start}</span>
              {lesson ? (
                <div
                  className={`mb-1.5 flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-3.5 ${ROW[size]}`}
                  style={{ background: soft(color), boxShadow: running ? `inset 0 0 0 1.5px ${color}` : undefined }}
                >
                  <span className="flex min-w-0 items-center gap-2 font-semibold" style={{ color: ink(color) }}>
                    <span className="truncate">{lesson.subject}</span>
                    {marks.map((t) => (
                      <span key={t.id} title={t.topic} className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold text-[var(--color-base)]" style={{ background: ink(color) }}>
                        {t.kind === 'termin' ? 'Termin' : 'Test'}
                      </span>
                    ))}
                  </span>
                  {lesson.room && <span className="shrink-0 text-xs text-[var(--color-ink-faint)]">{lesson.room}</span>}
                </div>
              ) : (
                <p className="mb-1.5 flex-1 pt-1.5 text-xs text-[var(--color-ink-faint)]">frei</p>
              )}
            </div>
            {pause && (
              <div className="mb-1.5 flex gap-3">
                <span className="w-11 shrink-0 text-xs tabular-nums text-[var(--color-ink-faint)]">{p.end}</span>
                <p className="flex-1 border-t border-dashed border-[var(--color-border)] pt-1 text-xs text-[var(--color-ink-faint)]">Pause</p>
              </div>
            )}
          </div>
        )
      })}
      <p className="mt-1 text-right text-xs tabular-nums text-[var(--color-ink-faint)]">bis {hhmm(rows[rows.length - 1].endMin)} Uhr</p>
    </Box>
  )
}

const PROJECT_ROWS = { s: 2, m: 4, l: 10 }

function Projects({ data, size }) {
  const list = data.projects.filter((p) => !p.archived).slice(0, PROJECT_ROWS[size])
  return (
    <Box title="Projekte" to="/projekte">
      {list.length === 0 && <Nothing>Noch keine Projekte.</Nothing>}
      {list.map((p) => {
        const { total, done, pct } = progress(p)
        return (
          <Link key={p.id} to={`/projekte/${p.id}`} className="mb-3 block last:mb-0">
            <div className="mb-1.5 flex justify-between gap-2 text-sm font-semibold">
              <span className="min-w-0 truncate">
                {p.emoji} {p.name}
              </span>
              <span className="shrink-0 tabular-nums text-[var(--color-ink-faint)]">{total ? `${done}/${total}` : '–'}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[var(--chip-bg)]">
              <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: p.color || '#a78bfa' }} />
            </div>
          </Link>
        )
      })}
    </Box>
  )
}

function Clock({ data }) {
  return (
    <Box className="text-center">
      <p className="text-6xl font-extrabold leading-none tabular-nums">{hhmm(data.nowMin)}</p>
      <p className="mt-2 text-sm font-semibold text-[var(--color-ink-dim)]">
        {data.now.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}
      </p>
    </Box>
  )
}

function Countdown({ data }) {
  const test = data.nextTest
  if (!test) {
    return (
      <Box title="Countdown">
        <Nothing>Kein Test eingetragen.</Nothing>
      </Box>
    )
  }
  const d = daysUntil(test.date)
  const color = colorOf(data, test.subject, '#60c7ff')
  return (
    <Box title="Countdown" to="/pruefungen">
      <div className="flex items-center gap-4">
        <p className={`font-extrabold leading-none tabular-nums ${d > 1 ? 'text-5xl' : 'text-3xl'}`} style={{ color: ink(color) }}>
          {d > 1 ? d : shortDue(d)}
        </p>
        <div className="min-w-0">
          <p className="truncate font-semibold">
            {d > 1 ? 'Tage bis ' : ''}
            {test.subject || 'Test'}
          </p>
          <p className="truncate text-xs text-[var(--color-ink-faint)]">{test.topic || dayMonth(test.date)}</p>
        </div>
      </div>
    </Box>
  )
}

function SchoolEnd({ data }) {
  const left = data.endsAt !== null && !data.doneForToday ? data.endsAt - data.nowMin : 0
  return (
    <Box title="Schulschluss">
      {left > 0 ? (
        <>
          <p className="text-4xl font-extrabold leading-none tabular-nums">{left >= 60 ? `${Math.floor(left / 60)} h ${left % 60} min` : `${left} min`}</p>
          <p className="mt-2 text-xs text-[var(--color-ink-faint)]">Heute um {hhmm(data.endsAt)} Uhr ist Schluss.</p>
        </>
      ) : (
        <p className="text-2xl font-extrabold">Schule aus 🎉</p>
      )}
    </Box>
  )
}

const NOTE_ROWS = { s: 2, m: 4, l: 8 }

function Notes({ data, size }) {
  const list = data.notes.slice(0, NOTE_ROWS[size])
  return (
    <Box title="Letzte Notizen" to="/notizen">
      {list.length === 0 && <Nothing>Noch keine Notizen.</Nothing>}
      {list.map((n) => (
        <Link key={n.id} to="/notizen" className="block border-b border-[var(--color-border)] py-2 first:pt-0 last:border-0 last:pb-0">
          {n.sketch?.length > 0 ? (
            <SketchThumbnail strokes={strokesFromFirestore(n.sketch)} className="h-8 w-24" />
          ) : (
            <p className="line-clamp-2 break-words text-sm">{n.text}</p>
          )}
          {n.subject && (
            <p className="text-xs" style={{ color: ink(colorOf(data, n.subject)) }}>
              {n.subject}
            </p>
          )}
        </Link>
      ))}
    </Box>
  )
}

function Shortcuts() {
  return (
    <Box title="Verknüpfungen">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-2">
        {NAV_ITEMS.filter((n) => n.to !== '/').map(({ to, label: text, icon: Icon }) => (
          <Link key={to} to={to} className={`flex min-w-0 flex-col items-center gap-1.5 rounded-2xl bg-[var(--chip-bg)] px-1 py-3 ${PRESS}`}>
            <span className="text-[var(--color-accent)]">
              <Icon />
            </span>
            <span className="w-full truncate text-center text-[11px] font-medium">{text.split(' /')[0]}</span>
          </Link>
        ))}
      </div>
    </Box>
  )
}

// Everything that can be put on Home. `sizes`: whether klein/mittel/groß makes a difference.
export const WIDGETS = {
  hero: { name: 'Nächste Stunde', hint: 'Was als Nächstes kommt', Component: Hero },
  stats: { name: 'Zahlen', hint: 'Aufgaben, nächster Test, diese Woche', Component: Stats },
  quick: { name: 'Schnell eintragen', hint: 'Neue Aufgabe, Test oder Notiz', Component: Quick },
  tasks: { name: 'Offene Aufgaben', hint: 'Hausaufgaben direkt abhaken', Component: Tasks, sizes: true },
  upcoming: { name: 'Steht an', hint: 'Tests, Termine und Abgaben', Component: Upcoming, sizes: true },
  week: { name: 'Nächste Tage', hint: 'Was an welchem Tag ansteht', Component: Week, sizes: true },
  timeline: { name: 'Tagesplan', hint: 'Dein Stundenplan als Zeitleiste', Component: Timeline, sizes: true },
  projects: { name: 'Projekte', hint: 'Fortschritt deiner Projekte', Component: Projects, sizes: true },
  schoolend: { name: 'Schulschluss', hint: 'Wie lange noch heute', Component: SchoolEnd },
  countdown: { name: 'Countdown', hint: 'Tage bis zum nächsten Test', Component: Countdown },
  clock: { name: 'Uhr', hint: 'Große Uhrzeit mit Datum', Component: Clock },
  notes: { name: 'Letzte Notizen', hint: 'Deine neuesten Notizen', Component: Notes, sizes: true },
  shortcuts: { name: 'Verknüpfungen', hint: 'Knöpfe zu allen Bereichen', Component: Shortcuts },
}
