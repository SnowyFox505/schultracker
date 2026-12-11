import { Link } from 'react-router-dom'
import { Box, Nothing, colorOf, soft, ink } from './widgetBits'
import { WEEKDAYS, JS_DAY_TO_WEEKDAY, PERIOD_NUMBERS, colorFor } from '../../lib/constants'
import { isoDay } from '../../lib/useHomeData'

// The whole week as a little timetable. S: just colours and short names, L: with rooms and times.
export function WeekPlan({ data, size }) {
  const used = PERIOD_NUMBERS.filter((p) => WEEKDAYS.some((d) => data.lessons[`${d}-${p}`]))
  if (!used.length) {
    return (
      <Box title="Wochenplan">
        <Nothing>{data.scheduleLoading ? 'Lädt deinen Stundenplan …' : 'Dein Stundenplan ist noch leer.'}</Nothing>
      </Box>
    )
  }
  const periods = PERIOD_NUMBERS.slice(used[0] - 1, used[used.length - 1])
  const today = JS_DAY_TO_WEEKDAY[data.now.getDay()]
  const cell = { s: 'h-5 text-[9px]', m: 'h-8 text-[11px]', l: 'h-12 text-xs' }[size]

  return (
    <Box title="Wochenplan" to="/stundenplan">
      <div className="grid gap-1" style={{ gridTemplateColumns: `${size === 'l' ? '2.5rem' : '1rem'} repeat(5, minmax(0, 1fr))` }}>
        <span />
        {WEEKDAYS.map((d) => (
          <span key={d} className={`text-center text-xs font-bold ${d === today ? 'text-[var(--color-accent)]' : 'text-[var(--color-ink-faint)]'}`}>
            {d}
          </span>
        ))}
        {periods.map((p) => (
          <div key={p} className="contents">
            <span className="flex items-center text-[10px] tabular-nums text-[var(--color-ink-faint)]">{size === 'l' ? data.periodRange(p).start : p}</span>
            {WEEKDAYS.map((d) => {
              const lesson = data.lessons[`${d}-${p}`]
              if (!lesson) return <span key={d} className={`rounded-md border border-dashed border-[var(--color-border)] ${cell}`} />
              const color = colorOf(data, lesson.subject, colorFor(lesson.color, data.customColors).bg)
              const { startMin, endMin } = data.periodRange(p)
              const running = d === today && data.nowMin >= startMin && data.nowMin < endMin
              return (
                <span
                  key={d}
                  title={lesson.subject}
                  className={`flex min-w-0 flex-col items-center justify-center overflow-hidden rounded-md px-0.5 font-bold leading-tight ${cell}`}
                  style={{ background: soft(color), color: ink(color), boxShadow: running ? `inset 0 0 0 1.5px ${color}` : undefined }}
                >
                  <span className="max-w-full truncate">{size === 's' ? lesson.subject.slice(0, 3) : lesson.subject}</span>
                  {size === 'l' && lesson.room && <span className="max-w-full truncate text-[10px] font-medium opacity-70">{lesson.room}</span>}
                </span>
              )
            })}
          </div>
        ))}
      </div>
    </Box>
  )
}

// A calendar with a dot per entry. S: this and next week, M: the month, L: the month plus what's coming.
export function Calendar({ data, size }) {
  const { now } = data
  const today = isoDay(now)
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const anchor = size === 's' ? now : monthStart
  const monday = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - ((anchor.getDay() + 6) % 7))
  const monthDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const count = size === 's' ? 14 : Math.ceil((((monthStart.getDay() + 6) % 7) + monthDays) / 7) * 7
  const days = Array.from({ length: count }, (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i))

  const entries = [
    ...data.tests.map((t) => ({
      id: t.id,
      date: t.date,
      text: t.kind === 'termin' ? t.topic || t.subject || 'Termin' : `${t.subject ? `${t.subject} ` : ''}Test`,
      color: colorOf(data, t.subject, '#60c7ff'),
    })),
    ...data.openHomework.filter((h) => h.dueDate).map((h) => ({ id: h.id, date: h.dueDate, text: h.title || 'Hausaufgabe', color: 'var(--color-accent)' })),
    ...data.projects.filter((p) => !p.archived && p.dueDate).map((p) => ({ id: p.id, date: p.dueDate, text: p.name, color: '#a78bfa' })),
  ]
  const next = entries
    .filter((e) => e.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4)

  return (
    <Box title={now.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })} to="/pruefungen">
      <div className="grid grid-cols-7 gap-y-1 text-center">
        {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => (
          <span key={d} className="text-[11px] font-bold text-[var(--color-ink-faint)]">
            {d}
          </span>
        ))}
        {days.map((day) => {
          const iso = isoDay(day)
          const dots = entries.filter((e) => e.date === iso).slice(0, 3)
          const outside = size !== 's' && day.getMonth() !== now.getMonth()
          return (
            <div key={iso} className={`flex flex-col items-center ${outside ? 'opacity-30' : ''}`}>
              <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${iso === today ? 'bg-[var(--color-accent)] text-black' : ''}`}>
                {day.getDate()}
              </span>
              <span className="flex h-1.5 gap-0.5">
                {dots.map((e) => (
                  <span key={e.id} className="h-1.5 w-1.5 rounded-full" style={{ background: e.color }} />
                ))}
              </span>
            </div>
          )
        })}
      </div>
      {size === 'l' && (
        <div className="mt-3 border-t border-[var(--color-border)] pt-2">
          {next.length === 0 && <Nothing>Nichts eingetragen.</Nothing>}
          {next.map((e) => (
            <Link key={e.id} to="/pruefungen" className="flex items-center gap-2 py-1 text-sm">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: e.color }} />
              <span className="min-w-0 flex-1 truncate">{e.text}</span>
              <span className="shrink-0 text-xs tabular-nums text-[var(--color-ink-faint)]">{new Date(e.date).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })}</span>
            </Link>
          ))}
        </div>
      )}
    </Box>
  )
}
