import { useAuth } from '../context/AuthContext'
import { useNow } from './useNow'
import { useSchedule } from './useSchedule'
import { useTests } from './useTests'
import { useHomework } from './useHomework'
import { useCollection } from './useCollection'
import { usePeriods } from './usePeriods'
import { daysUntil, useProjects } from './projects'
import { PERIOD_NUMBERS, JS_DAY_TO_WEEKDAY, WEEKDAY_LABELS } from './constants'

const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))

export const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

// Everything Home shows, loaded once and handed to whichever layout is active.
export function useHomeData() {
  const { profile } = useAuth()
  const { lessons, loading: scheduleLoading } = useSchedule()
  const { periods } = usePeriods()
  const homeworkList = useHomework()
  const { items: tests } = useTests()
  const { items: projects } = useProjects()
  const { items: notes } = useCollection('notes', { order: 'createdAt', direction: 'desc' })
  // The hero card depends on the clock, not just on data changes — re-render every minute so it
  // keeps itself current (next lesson, "day over", …) without the user having to leave and reopen.
  const now = useNow()

  const { items: homework, update, restore } = homeworkList
  // Checking off an overdue private entry deletes it right away (see useHomework), so undo has to
  // write it back instead of just unticking it.
  const checkOff = (item) => update(item, { done: true })
  const uncheck = (item) => (item.shared ? update(item, { done: false }) : restore({ ...item, done: false }))

  return buildHomeData({ profile, lessons, scheduleLoading, periods, homework, tests, projects, notes, now, checkOff, uncheck })
}

export function buildHomeData({ profile, lessons, scheduleLoading, periods, homework, tests, projects, notes, now, checkOff, uncheck }) {
  const customColors = profile?.customColors || []
  const subjects = profile?.subjects || []
  const periodRange = (period) => periods.find((p) => p.period === period)
  const schoolEnd = profile?.schoolEnd || {}
  // Only real Tests count toward the "Nächster Test" chip — general Termine (kind === 'termin')
  // shouldn't inflate/skew that number. Entries from before the split have no `kind` and count as tests.
  const realTests = tests.filter((t) => (t.kind || 'test') === 'test')

  const nowMin = now.getHours() * 60 + now.getMinutes()
  const todayKeyRaw = JS_DAY_TO_WEEKDAY[now.getDay()]
  const lessonsOf = (key) => (key ? PERIOD_NUMBERS.map((period) => lessons[`${key}-${period}`]).filter(Boolean) : [])
  const todaysLessons = lessonsOf(todayKeyRaw)
  const byPeriod = Object.fromEntries(todaysLessons.map((l) => [l.period, l]))

  const futureToday = todaysLessons.filter((l) => periodRange(l.period).startMin > nowMin).sort((a, b) => a.period - b.period)
  // Skip straight past a Doppelstunde's second half: if the period right before the next upcoming
  // one is the same subject AND has already started (so we're in it, or just came out of it —
  // covers the exact-boundary/gap moment between the two halves too), show the one after instead.
  // Never shown itself: while sitting in a lesson you already know you're in it, what's useful on
  // the dashboard is what comes next.
  const nextIsSecondHalf = (l) => {
    const prev = byPeriod[l.period - 1]
    return prev && prev.subject === l.subject && nowMin >= periodRange(prev.period).startMin
  }
  const skipDoppelstunde = futureToday[0] && nextIsSecondHalf(futureToday[0]) ? 1 : 0
  const nextTodayLesson = futureToday[skipDoppelstunde] || null
  // The lesson actually running right now, if any — shown as the hero only once there's no more
  // "next" lesson left today (e.g. sitting in the last entered lesson of the day); while something
  // is still coming up, "next" is more useful than "you already know you're in this one".
  const currentLesson =
    todaysLessons.find((l) => {
      const r = periodRange(l.period)
      return nowMin >= r.startMin && nowMin < r.endMin
    }) || null

  // A configured Schulschluss time for today (see Stundenplan) overrides the derived "day over"
  // check entirely — trusted over whatever is or isn't entered in the schedule for the rest of today.
  const todayEnd = todayKeyRaw && schoolEnd[todayKeyRaw]
  const dayOverByEnd = todayEnd ? nowMin >= toMin(todayEnd) : null
  const doneForToday = dayOverByEnd !== null ? dayOverByEnd : !nextTodayLesson && !currentLesson
  // Once today is over (or free), look ahead to the next day that has lessons — over the weekend
  // that is Monday, which is exactly what you want to know then.
  const nextSchoolDay = findNextSchoolDay(now, lessons)

  const hero = nextTodayLesson
    ? { kind: 'next', lesson: nextTodayLesson }
    : currentLesson && !doneForToday
      ? { kind: 'current', lesson: currentLesson }
      : doneForToday && nextSchoolDay
        ? { kind: 'day', lesson: nextSchoolDay.lesson, dayLabel: nextSchoolDay.label }
        : null
  // Nothing entered for the rest of today, but a Schulschluss override says we're not done yet.
  const notOverYet = !hero && !doneForToday && todayEnd

  // The day shown by the Tagesplan: today while school is running, otherwise the next school day.
  const planDay =
    !doneForToday && todaysLessons.length
      ? { date: now, key: todayKeyRaw, label: 'Heute', today: true }
      : nextSchoolDay && { date: nextSchoolDay.date, key: nextSchoolDay.key, label: nextSchoolDay.label, today: false }

  // When school ends today (Schulschluss if set, else the last lesson), in minutes.
  const lastLesson = todaysLessons[todaysLessons.length - 1]
  const endsAt = todayEnd ? toMin(todayEnd) : lastLesson ? periodRange(lastLesson.period).endMin : null

  const openHomework = homework.filter((h) => !h.done)
  const upcoming = [
    ...openHomework.map((h) => ({
      id: `h-${h.id}`,
      kind: 'homework',
      title: h.sketch?.length > 0 ? '✍️ Skizze' : h.title,
      subject: h.subject,
      subjectName: h.subject,
      date: h.dueDate,
    })),
    ...tests.map((t) => ({
      id: `t-${t.id}`,
      kind: (t.kind || 'test') === 'termin' ? 'termin' : 'test',
      title: t.subject || 'Allgemein',
      subject: t.topic,
      subjectName: t.subject,
      date: t.date,
    })),
    ...projects
      .filter((p) => !p.archived && p.dueDate)
      .map((p) => ({ id: `p-${p.id}`, kind: 'project', title: p.name, subject: 'Projekt-Abgabe', date: p.dueDate, to: `/projekte/${p.id}` })),
  ]
    .filter((i) => daysUntil(i.date) >= 0 && daysUntil(i.date) <= 13) // nur die nächsten 2 Wochen
    .sort((a, b) => a.date.localeCompare(b.date))

  return {
    name: profile?.name?.split(' ')[0] || 'Hey',
    subjects,
    customColors,
    lessons,
    scheduleLoading,
    periods,
    periodRange,
    lessonsOf,
    now,
    nowMin,
    hero,
    notOverYet,
    todayEnd,
    doneForToday,
    planDay,
    endsAt,
    homework,
    openHomework,
    tests,
    projects,
    notes,
    upcoming,
    // Counted before the feed is cut.
    weekCount: upcoming.filter((i) => daysUntil(i.date) <= 6).length,
    // Past tests stay in the list, so skip them here.
    nextTest: realTests.find((t) => daysUntil(t.date) >= 0),
    checkOff,
    uncheck,
  }
}

function findNextSchoolDay(now, lessons) {
  for (let offset = 1; offset <= 7; offset++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
    const key = JS_DAY_TO_WEEKDAY[date.getDay()]
    if (!key) continue
    const period = PERIOD_NUMBERS.find((p) => lessons[`${key}-${p}`])
    if (period) return { lesson: lessons[`${key}-${period}`], date, key, label: offset === 1 ? 'Morgen' : WEEKDAY_LABELS[key] }
  }
  return null
}
