import { Link } from 'react-router-dom'
import { shortDue } from './pieces'
import { subjectColor, JS_DAY_TO_WEEKDAY, WEEKDAY_LABELS } from '../../lib/constants'
import { daysUntil } from '../../lib/projects'
import { TILE, PRESS } from '../../lib/tile'

// Small widgets made for the phone. `half` ones sit two in a row.

const label = 'text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-faint)]'
const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
const duration = (min) => (min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`)
const colorOf = (data, name) => subjectColor(name, data.subjects, data.customColors)?.bg || 'var(--color-accent)'
const soft = (c) => `color-mix(in srgb, ${c} 16%, transparent)`
const ink = (c) => `color-mix(in srgb, ${c} 52%, var(--color-ink))`

// Today's lessons as blocks, so that a Doppelstunde counts as one.
function blocksToday(data) {
  const blocks = []
  for (const lesson of data.lessonsOf(JS_DAY_TO_WEEKDAY[data.now.getDay()])) {
    const { startMin, endMin } = data.periodRange(lesson.period)
    const last = blocks[blocks.length - 1]
    if (last && last.subject === lesson.subject && last.period === lesson.period - 1) {
      last.endMin = endMin
      last.period = lesson.period
    } else {
      blocks.push({ subject: lesson.subject, room: lesson.room, period: lesson.period, startMin, endMin })
    }
  }
  return blocks
}

function NowNext({ data, size }) {
  const blocks = data.doneForToday ? [] : blocksToday(data)
  const now = blocks.find((b) => data.nowMin >= b.startMin && data.nowMin < b.endMin)
  const next = blocks.find((b) => b.startMin > data.nowMin)

  if (!now && !next) {
    return (
      <section className={`p-5 ${TILE}`}>
        <h2 className={`mb-2 ${label}`}>Jetzt und danach</h2>
        <p className="text-xl font-extrabold">{data.doneForToday ? 'Heute ist nichts mehr 🎉' : 'Kein Unterricht eingetragen'}</p>
        {data.hero?.kind === 'day' && (
          <p className="mt-1 text-sm text-[var(--color-ink-faint)]">
            {data.hero.dayLabel} geht es mit {data.hero.lesson.subject} los.
          </p>
        )}
      </section>
    )
  }

  const first = now || next
  const color = colorOf(data, first.subject)
  const rest = size === 'l' ? blocks.filter((b) => b.startMin > data.nowMin && b !== (now ? null : next)).slice(now ? 1 : 0) : []

  if (size === 's') {
    return (
      <Link to="/stundenplan" className={`flex min-h-14 items-center justify-between gap-3 px-5 ${TILE} ${PRESS}`}>
        <span className="min-w-0 truncate text-lg font-extrabold" style={{ color: ink(color) }}>
          {first.subject}
        </span>
        <span className="shrink-0 text-sm text-[var(--color-ink-faint)]">{now ? `noch ${duration(now.endMin - data.nowMin)}` : `in ${duration(next.startMin - data.nowMin)}`}</span>
      </Link>
    )
  }

  return (
    <Link to="/stundenplan" className={`block p-5 ${TILE} ${PRESS}`}>
      <h2 className={`mb-2 flex justify-between gap-3 ${label}`}>
        <span>{now ? 'Jetzt' : 'Gleich'}</span>
        <span>{now ? `noch ${duration(now.endMin - data.nowMin)}` : `in ${duration(next.startMin - data.nowMin)}`}</span>
      </h2>
      <p className="truncate text-2xl font-extrabold" style={{ color: ink(color) }}>
        {first.subject}
      </p>
      <p className="text-xs text-[var(--color-ink-faint)]">
        {hhmm(first.startMin)} – {hhmm(first.endMin)}
        {first.room && ` · ${first.room}`}
      </p>
      {now && (
        <>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--chip-bg)]">
            <div className="h-full rounded-full" style={{ width: `${((data.nowMin - now.startMin) / (now.endMin - now.startMin)) * 100}%`, background: color }} />
          </div>
          <p className="mt-3 truncate text-sm text-[var(--color-ink-dim)]">{next ? `Danach: ${next.subject} um ${hhmm(next.startMin)}` : 'Danach ist Schluss.'}</p>
        </>
      )}
      {rest.map((b) => (
        <p key={b.startMin} className="mt-1 flex justify-between gap-3 text-sm text-[var(--color-ink-faint)]">
          <span className="min-w-0 truncate">{b.subject}</span>
          <span className="shrink-0 tabular-nums">{hhmm(b.startMin)}</span>
        </p>
      ))}
    </Link>
  )
}

// What to have in the bag: before school today's subjects, afterwards the next school day's.
function Pack({ data }) {
  const today = blocksToday(data)
  let title = 'Heute dabei'
  let subjects = today.length && data.nowMin < today[0].startMin ? today.map((b) => b.subject) : []
  for (let offset = 1; offset <= 7 && !subjects.length; offset++) {
    const key = JS_DAY_TO_WEEKDAY[new Date(data.now.getFullYear(), data.now.getMonth(), data.now.getDate() + offset).getDay()]
    subjects = data.lessonsOf(key).map((l) => l.subject)
    title = offset === 1 ? 'Morgen einpacken' : `Für ${WEEKDAY_LABELS[key]} einpacken`
  }
  const list = [...new Set(subjects)]

  return (
    <section className={`p-5 ${TILE}`}>
      <h2 className={`mb-3 ${label}`}>{list.length ? title : 'Einpacken'}</h2>
      {list.length === 0 && <p className="text-sm text-[var(--color-ink-faint)]">Dein Stundenplan ist noch leer.</p>}
      <div className="flex flex-wrap gap-2">
        {list.map((subject) => (
          <span key={subject} className="max-w-full truncate rounded-full px-3 py-1.5 text-sm font-semibold" style={{ background: soft(colorOf(data, subject)), color: ink(colorOf(data, subject)) }}>
            {subject}
          </span>
        ))}
      </div>
    </section>
  )
}

function Mini({ to, title, value, sub }) {
  const inner = (
    <>
      <p className="truncate text-xs font-semibold text-[var(--color-ink-faint)]">{title}</p>
      <p className="mt-1 truncate text-2xl font-extrabold tabular-nums">{value}</p>
      <p className="truncate text-xs text-[var(--color-ink-faint)]">{sub}</p>
    </>
  )
  const className = `block h-full min-w-0 p-4 ${TILE}`
  return to ? (
    <Link to={to} className={`${className} ${PRESS}`}>
      {inner}
    </Link>
  ) : (
    <div className={className}>{inner}</div>
  )
}

function MiniEnd({ data }) {
  const left = data.endsAt !== null && !data.doneForToday ? data.endsAt - data.nowMin : 0
  return <Mini title="Schulschluss" value={left > 0 ? duration(left) : 'Aus 🎉'} sub={left > 0 ? `um ${hhmm(data.endsAt)} Uhr` : 'für heute'} />
}

function MiniTest({ data }) {
  const test = data.nextTest
  return <Mini to="/pruefungen" title="Nächster Test" value={test ? shortDue(daysUntil(test.date)) : '—'} sub={test ? test.subject || 'Allgemein' : 'nichts in Sicht'} />
}

function MiniTasks({ data }) {
  const n = data.openHomework.length
  return <Mini to="/hausaufgaben" title="Hausaufgaben" value={String(n)} sub={n ? 'noch offen' : 'alles erledigt'} />
}

export const PHONE_WIDGETS = {
  nownext: { name: 'Jetzt und danach', hint: 'Laufende Stunde mit Restzeit', Component: NowNext, phone: true, sizes: true },
  pack: { name: 'Einpacken', hint: 'Fächer vom nächsten Schultag', Component: Pack, phone: true },
  miniend: { name: 'Schulschluss klein', hint: 'Halbe Breite', Component: MiniEnd, phone: true, half: true },
  minitest: { name: 'Test klein', hint: 'Halbe Breite', Component: MiniTest, phone: true, half: true },
  minitasks: { name: 'Aufgaben klein', hint: 'Halbe Breite', Component: MiniTasks, phone: true, half: true },
}
