import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { colorFor } from '../../lib/constants'
import { daysUntil } from '../../lib/projects'
import Card from '../ui/Card'
import { TaskIcon, ClockIcon, GridIcon } from '../navIcons'
import { flyIn } from '../Shine'
import { PRESS } from '../../lib/tile'

export function HeroCard({ hero, periodRange, hasPlan, notOverYet, todayEnd, customColors, loading }) {
  if (loading) {
    // The schedule hasn't arrived from Firestore yet (common for a moment right after opening the
    // app) — showing "kein Schultag"/"nichts mehr heute" here would be actively wrong whenever
    // there actually are lessons today, so wait for real data instead of guessing.
    return (
      <div className="mb-5">
        <Card className="!p-5">
          <div className="flex items-center gap-2.5">
            <motion.span
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-ink-faint)]"
              animate={{ opacity: [0.3, 0.75, 0.3], scale: [1, 1.35, 1] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            />
            <span className="text-sm text-[var(--color-ink-faint)]">Lädt deinen Stundenplan …</span>
          </div>
        </Card>
      </div>
    )
  }
  if (!hero) {
    const empty = !hasPlan && !notOverYet
    const title = notOverYet
      ? 'Keine weiteren Stunden heute eingetragen'
      : empty
        ? 'Dein Stundenplan ist noch leer'
        : 'Gerade steht nichts an'
    const sub = notOverYet
      ? `Laut deiner Einstellung hast du noch bis ${todayEnd} Uhr Schule.`
      : empty
        ? 'Trag deine Stunden ein, dann siehst du hier die nächste.'
        : 'Genieß die freie Zeit.'
    const card = (
      <Card className="!p-5">
        <div className="flex items-center gap-2.5">
          <span className="text-2xl">{notOverYet ? '⏳' : empty ? '🗓️' : '🎉'}</span>
          <div>
            <p className="text-[15px] font-semibold">{title}</p>
            <p className="text-xs text-[var(--color-ink-faint)]">{sub}</p>
            {empty && <p className="mt-2 text-sm font-semibold text-[var(--color-accent)]">Stundenplan eintragen</p>}
          </div>
        </div>
      </Card>
    )
    return (
      <motion.div {...flyIn(0)} className="mb-5">
        {empty ? <Link to="/stundenplan" className="block">{card}</Link> : card}
      </motion.div>
    )
  }
  const { kind, lesson } = hero
  const color = colorFor(lesson.color, customColors)
  const label = kind === 'next' ? 'Nächste Stunde' : kind === 'current' ? 'Läuft gerade' : `${hero.dayLabel} als Erstes`
  const range = periodRange(lesson.period)
  const facts = [range && `${range.start} – ${range.end}`, `${lesson.period}. Stunde`, lesson.room].filter(Boolean)

  return (
    <motion.div {...flyIn(0)} className="mb-2.5">
      <Link to="/stundenplan" className={`block ${PRESS}`}>
        <div
          className="rounded-[28px] border border-white/[0.09] p-5 shadow-[0_16px_32px_-20px_#000]"
          style={{ background: `linear-gradient(145deg, ${color.bg}40, ${color.bg}12 55%, var(--color-surface))` }}
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold" style={{ color: color.bg }}>
              {label}
            </p>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: color.bg, color: '#0a0a0f' }}>
              <GridIcon />
            </span>
          </div>
          <p className="mt-3 truncate text-[34px] font-extrabold leading-tight tracking-tight">{lesson.subject}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {facts.map((fact) => (
              <span key={fact} className="rounded-full bg-[var(--chip-bg)] px-3 py-1 text-[13px] font-medium tabular-nums text-[var(--color-ink-dim)]">
                {fact}
              </span>
            ))}
          </div>
        </div>
      </Link>
    </motion.div>
  )
}

// Small tile with a soft glow of its own colour in the corner; the look comes from the design.
export function StatChip({ to, label, value, icon: Icon, i, color }) {
  const box = 'stat-tile flex h-full flex-col p-2.5 min-[360px]:p-3'
  const style = { '--c': color }
  const inner = (
    <>
      <span className="stat-icon">
        <Icon />
      </span>
      <span className="stat-num mt-3 whitespace-nowrap text-[18px] min-[360px]:text-[22px] font-extrabold leading-none tabular-nums">{value}</span>
      <span className="mt-1.5 text-[11px] leading-tight text-[var(--color-ink-faint)]">{label}</span>
    </>
  )
  return (
    <motion.div {...flyIn(i, 0.15)}>
      {to ? (
        <Link to={to} style={style} className={`${box} ${PRESS}`}>
          {inner}
        </Link>
      ) : (
        <div style={style} className={box}>{inner}</div>
      )}
    </motion.div>
  )
}

// Each kind gets its own icon, color and label so a row is recognizable at a glance, not just by icon.
const KIND_META = {
  homework: { icon: TaskIcon, label: 'Hausaufgabe', to: '/hausaufgaben', bg: 'var(--color-accent)', soft: 'var(--color-accent-soft)' },
  test: { icon: ClockIcon, label: 'Test', to: '/pruefungen', bg: '#60c7ff', soft: '#60c7ff26' },
  termin: { icon: ClockIcon, label: 'Termin', to: '/pruefungen', bg: '#60c7ff', soft: '#60c7ff26' },
  project: { icon: GridIcon, label: 'Projekt', bg: '#a78bfa', soft: '#a78bfa26' },
}

// Icon and label say what kind of entry it is, the colour says which subject.
export function UpcomingTile({ item, i, wide, color }) {
  const meta = { ...KIND_META[item.kind], ...(color && { bg: color.bg, soft: color.soft }) }
  const Icon = meta.icon
  const d = daysUntil(item.date)
  return (
    <motion.div {...flyIn(i, 0.3)} className={wide ? 'col-span-2 min-w-0' : 'min-w-0'}>
      <Link
        to={item.to || meta.to}
        style={{ '--c': meta.bg }}
        className={`up-tile flex h-full flex-col py-3.5 pl-[1.15rem] pr-3.5 ${PRESS}`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: meta.soft, color: meta.bg }}>
            <Icon />
          </span>
          <span className="whitespace-nowrap rounded-full px-2 py-1 text-xs font-semibold" style={{ background: meta.soft, color: meta.bg }}>
            {d > 1 && wide ? `in ${d} Tagen` : shortDue(d)}
          </span>
        </div>
        <p lang="de" className={`mt-3 line-clamp-2 hyphens-auto break-words font-semibold leading-snug ${wide ? 'text-[17px]' : 'text-[15px]'}`}>{item.title}</p>
        {item.subject && <p className="mt-0.5 truncate text-xs text-[var(--color-ink-faint)]">{item.subject}</p>}
        <p className="mt-auto pt-2 text-[11px] font-semibold" style={{ color: meta.bg }}>
          {meta.label}
        </p>
      </Link>
    </motion.div>
  )
}

export function Section({ title, children }) {
  return (
    <div>
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {children}
    </div>
  )
}

export function EmptyNote({ text }) {
  return (
    <Card className="!p-4">
      <div className="flex items-center gap-2.5">
        <motion.span
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-ink-faint)]"
          animate={{ opacity: [0.3, 0.75, 0.3], scale: [1, 1.35, 1] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        />
        <span className="text-sm text-[var(--color-ink-faint)]">{text}</span>
      </div>
    </Card>
  )
}

export function shortDue(days) {
  return days === 0 ? 'Heute' : days === 1 ? 'Morgen' : `${days} Tage`
}
