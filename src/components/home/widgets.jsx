import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { HeroCard, StatChip, UpcomingTile, Section, EmptyNote, shortDue } from './pieces'
import { TaskIcon, ClockIcon, GridIcon } from '../navIcons'
import { NAV_ITEMS } from '../../lib/navItems'
import { SketchThumbnail, strokesFromFirestore } from '../SketchPad'
import { subjectColor, JS_DAY_TO_WEEKDAY } from '../../lib/constants'
import { Box, Nothing, label, soft, ink, ACCENT, colorOf, dayMonth, hhmm } from './widgetBits'
import { WeekPlan, Calendar } from './planWidgets'
import { daysUntil, progress } from '../../lib/projects'
import { isoDay } from '../../lib/useHomeData'
import { TILE, PRESS } from '../../lib/tile'
import { baseId } from '../../lib/homeLayout'
import { GRADE_WIDGETS } from './gradeWidgets'

// A single line: what the small size of several widgets looks like.
function Slim({ title, value, to, color }) {
  const inner = (
    <>
      <span className={`shrink-0 ${label}`}>{title}</span>
      <span className="min-w-0 truncate text-right text-lg font-extrabold tabular-nums" style={color && { color: ink(color) }}>
        {value}
      </span>
    </>
  )
  const className = `flex min-h-14 items-center justify-between gap-3 px-5 ${TILE}`
  return to ? (
    <Link to={to} className={`${className} ${PRESS}`}>
      {inner}
    </Link>
  ) : (
    <div className={className}>{inner}</div>
  )
}

function Hero({ data, size }) {
  const { hero } = data
  if (size === 's' && !data.scheduleLoading) {
    const title = !hero ? 'Nächste Stunde' : hero.kind === 'next' ? 'Gleich' : hero.kind === 'current' ? 'Jetzt' : hero.dayLabel
    const start = hero && data.periodRange(hero.lesson.period).start
    return <Slim to="/stundenplan" title={title} value={hero ? `${hero.lesson.subject} · ${start}` : '–'} color={hero && colorOf(data, hero.lesson.subject)} />
  }
  // large: also what follows after that lesson
  const later =
    size === 'l' && hero && data.planDay
      ? data.lessonsOf(data.planDay.key).filter((l, i, all) => l.period > hero.lesson.period && l.subject !== all[i - 1]?.subject && l.subject !== hero.lesson.subject).slice(0, 3)
      : []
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
      {later.length > 0 && (
        <div className={`mt-2 px-5 py-3 ${TILE}`}>
          <p className={`mb-1 ${label}`}>Danach</p>
          {later.map((l) => (
            <p key={l.period} className="flex justify-between gap-3 py-0.5 text-sm font-semibold">
              <span className="min-w-0 truncate" style={{ color: ink(colorOf(data, l.subject)) }}>
                {l.subject}
              </span>
              <span className="shrink-0 tabular-nums text-[var(--color-ink-faint)]">{data.periodRange(l.period).start}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

function Stats({ data, size }) {
  const next = data.nextTest ? shortDue(daysUntil(data.nextTest.date)) : '—'
  if (size === 's') {
    return (
      <div className={`grid grid-cols-3 px-2 py-3 text-center ${TILE}`}>
        {[
          ['/hausaufgaben', String(data.openHomework.length), 'Aufgaben'],
          ['/pruefungen', next, 'Test'],
          ['/pruefungen', String(data.weekCount), 'Woche'],
        ].map(([to, value, text]) => (
          <Link key={text} to={to} className="min-w-0">
            <span className="block truncate text-lg font-extrabold leading-tight tabular-nums">{value}</span>
            <span className="block truncate text-[11px] text-[var(--color-ink-faint)]">{text}</span>
          </Link>
        ))}
      </div>
    )
  }
  const week = data.upcoming.filter((i) => daysUntil(i.date) <= 6)
  const amount = (kind, one, many) => {
    const n = week.filter((i) => i.kind === kind).length
    return n ? `${n} ${n === 1 ? one : many}` : null
  }
  const summary = [amount('test', 'Test', 'Tests'), amount('homework', 'Aufgabe', 'Aufgaben'), amount('termin', 'Termin', 'Termine'), amount('project', 'Abgabe', 'Abgaben')].filter(Boolean)
  const tiles = (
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
  if (size !== 'l') return tiles
  return (
    <div>
      {tiles}
      <p className={`mt-2.5 px-5 py-3 text-sm text-[var(--color-ink-dim)] ${TILE}`}>
        <span className="font-semibold">In den nächsten 7 Tagen: </span>
        {summary.length ? summary.join(', ') : 'nichts'}
      </p>
    </div>
  )
}

function Quick({ size }) {
  const shape = { s: 'min-h-10 gap-1 rounded-full text-xs', m: 'min-h-12 gap-1 text-sm', l: 'min-h-24 flex-col gap-1 text-sm' }[size]
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {[
        ['Aufgabe', '/hausaufgaben'],
        ['Test', '/pruefungen'],
        ['Notiz', '/notizen'],
      ].map(([text, to]) => (
        <Link key={to} to={`${to}?neu=1`} className={`flex items-center justify-center font-semibold ${TILE} ${PRESS} ${shape}`}>
          <span className={`text-[var(--color-accent)] ${size === 'l' ? 'text-3xl leading-none' : ''}`}>+</span>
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
          <TaskRow key={hw.id} hw={hw} data={data} size={size} />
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

function TaskRow({ hw, data, size }) {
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
          <span className={`block text-[15px] font-medium ${size === 'l' ? 'break-words' : 'truncate'} ${ticked ? 'text-[var(--color-ink-faint)] line-through' : ''}`}>{hw.title}</span>
        )}
        {size !== 's' && (
          <span className="block truncate text-xs text-[var(--color-ink-faint)]">
            <span style={{ color: ink(color) }}>{hw.subject || 'Allgemein'}</span>
            {due && ` · ${due}`}
          </span>
        )}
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
        const open = size === 'l' ? (p.tasks || []).find((t) => !t.done) : null
        return (
          <Link key={p.id} to={`/projekte/${p.id}`} className={`block last:mb-0 ${size === 's' ? 'mb-2' : 'mb-3'}`}>
            <div className="mb-1.5 flex justify-between gap-2 text-sm font-semibold">
              <span className="min-w-0 truncate">
                {p.emoji} {p.name}
              </span>
              <span className="shrink-0 tabular-nums text-[var(--color-ink-faint)]">{total ? `${done}/${total}` : '–'}</span>
            </div>
            <div className={`overflow-hidden rounded-full bg-[var(--chip-bg)] ${size === 's' ? 'h-1' : 'h-2'}`}>
              <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: p.color || '#a78bfa' }} />
            </div>
            {size === 'l' && (p.dueDate || open) && (
              <p className="mt-1 truncate text-xs text-[var(--color-ink-faint)]">
                {[p.dueDate && `Abgabe ${dayMonth(p.dueDate)}`, open && `Als Nächstes: ${open.text}`].filter(Boolean).join(' · ')}
              </p>
            )}
          </Link>
        )
      })}
    </Box>
  )
}

function Clock({ data, size }) {
  const date = data.now.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })
  if (size === 's') return <Slim title={data.now.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' })} value={hhmm(data.nowMin)} />
  // calendar week: the week of the year that contains this week's Thursday
  const thursday = new Date(data.now.getFullYear(), data.now.getMonth(), data.now.getDate() + 3 - ((data.now.getDay() + 6) % 7))
  const kw = 1 + Math.floor((thursday - new Date(thursday.getFullYear(), 0, 1)) / 604800000)
  return (
    <Box className="text-center">
      <p className={`font-extrabold leading-none tabular-nums ${size === 'l' ? 'py-3 text-8xl' : 'text-6xl'}`}>{hhmm(data.nowMin)}</p>
      <p className="mt-2 text-sm font-semibold text-[var(--color-ink-dim)]">{date}</p>
      {size === 'l' && <p className="mt-1 text-xs text-[var(--color-ink-faint)]">Kalenderwoche {kw}</p>}
    </Box>
  )
}

function Countdown({ data, size }) {
  const test = data.nextTest
  if (size === 's') {
    return <Slim to="/pruefungen" title="Nächster Test" value={test ? `${test.subject || 'Test'} · ${shortDue(daysUntil(test.date))}` : '–'} color={test && colorOf(data, test.subject, '#60c7ff')} />
  }
  const more = size === 'l' && test ? data.tests.filter((t) => (t.kind || 'test') === 'test' && t.id !== test.id && daysUntil(t.date) >= 0).slice(0, 3) : []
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
      {more.length > 0 && (
        <div className="mt-3 border-t border-[var(--color-border)] pt-2">
          {more.map((t) => (
            <p key={t.id} className="flex justify-between gap-3 py-0.5 text-sm">
              <span className="min-w-0 truncate font-semibold" style={{ color: ink(colorOf(data, t.subject, '#60c7ff')) }}>
                {t.subject || 'Test'}
              </span>
              <span className="shrink-0 text-[var(--color-ink-faint)]">{shortDue(daysUntil(t.date))}</span>
            </p>
          ))}
        </div>
      )}
    </Box>
  )
}

function SchoolEnd({ data, size }) {
  const left = data.endsAt !== null && !data.doneForToday ? data.endsAt - data.nowMin : 0
  const text = left >= 60 ? `${Math.floor(left / 60)} h ${left % 60} min` : `${left} min`
  if (size === 's') return <Slim title="Schulschluss" value={left > 0 ? `in ${text}` : 'Aus 🎉'} />
  // large: how much of today's school day is already done
  const first = data.lessonsOf(JS_DAY_TO_WEEKDAY[data.now.getDay()])[0]
  const startMin = first && data.periodRange(first.period).startMin
  const share = first && data.endsAt > startMin ? Math.max(0, Math.min(1, (data.nowMin - startMin) / (data.endsAt - startMin))) : 0
  return (
    <Box title="Schulschluss">
      {left > 0 ? (
        <>
          <p className="text-4xl font-extrabold leading-none tabular-nums">{text}</p>
          <p className="mt-2 text-xs text-[var(--color-ink-faint)]">Heute um {hhmm(data.endsAt)} Uhr ist Schluss.</p>
        </>
      ) : (
        <p className="text-2xl font-extrabold">Schule aus 🎉</p>
      )}
      {size === 'l' && first && (
        <div className="mt-3">
          <div className="h-2.5 overflow-hidden rounded-full bg-[var(--chip-bg)]">
            <div className="h-full rounded-full bg-[var(--color-accent)]" style={{ width: `${(left > 0 ? share : 1) * 100}%` }} />
          </div>
          <p className="mt-1.5 flex justify-between text-xs tabular-nums text-[var(--color-ink-faint)]">
            <span>{hhmm(startMin)}</span>
            <span>{Math.round((left > 0 ? share : 1) * 100)} % geschafft</span>
            <span>{hhmm(data.endsAt)}</span>
          </p>
        </div>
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
            <p className={`break-words text-sm ${{ s: 'line-clamp-1', m: 'line-clamp-2', l: 'line-clamp-6' }[size]}`}>{n.text}</p>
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

function Shortcuts({ size }) {
  return (
    <Box title="Verknüpfungen">
      <div className={`grid gap-2 ${size === 's' ? 'grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))]' : size === 'l' ? 'grid-cols-[repeat(auto-fill,minmax(7rem,1fr))]' : 'grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))]'}`}>
        {NAV_ITEMS.filter((n) => n.to !== '/').map(({ to, label: text, icon: Icon }) => (
          <Link key={to} to={to} aria-label={text} className={`flex min-w-0 flex-col items-center gap-1.5 rounded-2xl bg-[var(--chip-bg)] px-1 ${size === 'l' ? 'py-6' : 'py-3'} ${PRESS}`}>
            <span className="text-[var(--color-accent)]">
              <Icon />
            </span>
            {size !== 's' && <span className={`w-full truncate text-center font-medium ${size === 'l' ? 'text-sm' : 'text-[11px]'}`}>{text.split(' /')[0]}</span>}
          </Link>
        ))}
      </div>
    </Box>
  )
}

// Everything that can be put on Home. `sizes`: offers klein/mittel/groß.
export const WIDGETS = {
  hero: { name: 'Nächste Stunde', hint: 'Was als Nächstes kommt', Component: Hero, sizes: true },
  stats: { name: 'Zahlen', hint: 'Aufgaben, nächster Test, diese Woche', Component: Stats, sizes: true },
  quick: { name: 'Schnell eintragen', hint: 'Neue Aufgabe, Test oder Notiz', Component: Quick, sizes: true },
  tasks: { name: 'Offene Aufgaben', hint: 'Hausaufgaben direkt abhaken', Component: Tasks, sizes: true },
  upcoming: { name: 'Steht an', hint: 'Tests, Termine und Abgaben', Component: Upcoming, sizes: true },
  week: { name: 'Nächste Tage', hint: 'Was an welchem Tag ansteht', Component: Week, sizes: true },
  timeline: { name: 'Tagesplan', hint: 'Dein Stundenplan als Zeitleiste', Component: Timeline, sizes: true },
  projects: { name: 'Projekte', hint: 'Fortschritt deiner Projekte', Component: Projects, sizes: true },
  schoolend: { name: 'Schulschluss', hint: 'Wie lange noch heute', Component: SchoolEnd, sizes: true },
  countdown: { name: 'Countdown', hint: 'Tage bis zum nächsten Test', Component: Countdown, sizes: true },
  weekplan: { name: 'Wochenplan', hint: 'Die ganze Woche auf einen Blick', Component: WeekPlan, sizes: true },
  calendar: { name: 'Kalender', hint: 'Monat mit Punkten für Tests und Aufgaben', Component: Calendar, sizes: true },
  clock: { name: 'Uhr', hint: 'Große Uhrzeit mit Datum', Component: Clock, sizes: true },
  notes: { name: 'Letzte Notizen', hint: 'Deine neuesten Notizen', Component: Notes, sizes: true },
  shortcuts: { name: 'Verknüpfungen', hint: 'Knöpfe zu allen Bereichen', Component: Shortcuts, sizes: true },
  ...GRADE_WIDGETS,
}

// Widgets that can be added several times have ids like "gradesubject:ab12": the part before the colon names the kind.
export const widgetDef = (id) => WIDGETS[baseId(id)]
// Widgets with their own settings window.
export const isConfigurable = (id) => Boolean(widgetDef(id)?.fields)
