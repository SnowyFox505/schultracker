import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useHomework } from '../lib/useHomework'
import { useSchedule } from '../lib/useSchedule'
import { useSavedToast } from '../lib/useSavedToast'
import { TILE } from '../lib/tile'
import { PERIOD_NUMBERS, JS_DAY_TO_WEEKDAY, colorFor, subjectColor } from '../lib/constants'
import PageTransition from '../components/PageTransition'
import PageTitle from '../components/PageTitle'
import Fab from '../components/Fab'
import Sheet from '../components/Sheet'
import SavedToast from '../components/SavedToast'
import ActionToast from '../components/ActionToast'
import { useFeedback } from '../lib/useFeedback'
import EmptyState from '../components/EmptyState'
import SwipeToDelete from '../components/SwipeToDelete'
import Input from '../components/ui/Input'
import Button from '../components/ui/Button'
import SketchPad, { SketchThumbnail, strokesFromFirestore, strokesToFirestore } from '../components/SketchPad'

export default function Hausaufgaben() {
  const { user, profile } = useAuth()
  const { items, add, update, remove, restore, setOnlyMe, bubbleId } = useHomework()
  const { toast, guard, removeWithUndo } = useFeedback()
  const { lessons } = useSchedule()
  // "?neu=1" (from the Home shortcuts) opens the form right away
  const [params, setParams] = useSearchParams()
  const [open, setOpen] = useState(() => params.has('neu'))
  useEffect(() => {
    if (!open && params.has('neu')) setParams({}, { replace: true })
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const [editingId, setEditingId] = useState(null)
  const [subject, setSubject] = useState('')
  const [title, setTitle] = useState('')
  const [mode, setMode] = useState('text')
  const [sketch, setSketch] = useState([])
  const [dueDate, setDueDate] = useState('')
  const [onlyMe, setOnlyMeChoice] = useState(false)
  const [showSaved, triggerSaved] = useSavedToast()

  const subjects = profile?.subjects || []
  const customColors = profile?.customColors || []
  const open_ = items.filter((i) => !i.done)
  const done = items.filter((i) => i.done)
  // who sees it can be chosen in a Bubble, but not changed on somebody else's entry
  const editing = items.find((i) => i.id === editingId)
  const canChooseVisibility = !!bubbleId && (!editing?.shared || editing.addedBy === user?.uid)

  function openAdd() {
    setEditingId(null)
    setSubject('')
    setTitle('')
    setMode('text')
    setSketch([])
    setDueDate('')
    setOnlyMeChoice(false)
    setOpen(true)
  }

  function openEdit(hw) {
    const hasSketch = hw.sketch && hw.sketch.length > 0
    setEditingId(hw.id)
    setSubject(hw.subject || '')
    setMode(hasSketch ? 'sketch' : 'text')
    setTitle(hasSketch ? '' : hw.title || '')
    setSketch(hasSketch ? strokesFromFirestore(hw.sketch) : [])
    setDueDate(hw.dueDate)
    setOnlyMeChoice(!hw.shared)
    setOpen(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (mode === 'text' && !title.trim()) return
    if (mode === 'sketch' && sketch.length === 0) return
    if (!dueDate) return
    const data = {
      subject: subject || null,
      title: mode === 'text' ? title.trim() : '',
      sketch: mode === 'sketch' ? strokesToFirestore(sketch) : null,
      dueDate,
    }
    if (editing) {
      const moved = canChooseVisibility && onlyMe === editing.shared
      guard(moved ? setOnlyMe(editing, data, onlyMe) : update(editing, data))
    } else {
      guard(add({ ...data, done: false }, { onlyMe: canChooseVisibility && onlyMe }))
    }
    setTitle('')
    setSketch([])
    setMode('text')
    setDueDate('')
    setSubject('')
    setEditingId(null)
    setOpen(false)
    triggerSaved()
  }

  const deleteHomework = (hw) => removeWithUndo('Hausaufgabe gelöscht', () => remove(hw), () => restore(hw))

  function fillNextLesson() {
    const next = nextLessonDate(subject, lessons)
    if (next) setDueDate(next)
  }

  return (
    <>
    <PageTransition>
      <PageTitle className="mb-6">Hausaufgaben</PageTitle>

      {items.length === 0 && <EmptyState className="mt-6" text="Noch keine Hausaufgaben eingetragen." actionLabel="Hausaufgabe eintragen" onAction={openAdd} />}

      <div className="flex flex-col gap-2.5 md:grid md:grid-cols-2 md:gap-3">
        <AnimatePresence initial={false}>
          {open_.map((hw) => (
            <HomeworkRow key={hw.id} hw={hw} uid={user?.uid} inBubble={!!bubbleId} onToggle={() => update(hw, { done: true })} subjectColor={subjectColor(hw.subject, subjects, customColors)} onDelete={() => deleteHomework(hw)} onEdit={() => openEdit(hw)} />
          ))}
        </AnimatePresence>
      </div>

      {done.length > 0 && (
        <>
          <p className="mb-2 mt-6 text-sm font-semibold text-[var(--color-ink-faint)]">Erledigt</p>
          <div className="flex flex-col gap-2.5 opacity-50 md:grid md:grid-cols-2 md:gap-3">
            <AnimatePresence initial={false}>
              {done.map((hw) => (
                <HomeworkRow key={hw.id} hw={hw} uid={user?.uid} inBubble={!!bubbleId} done onToggle={() => update(hw, { done: false })} subjectColor={subjectColor(hw.subject, subjects, customColors)} onDelete={() => deleteHomework(hw)} onEdit={() => openEdit(hw)} />
              ))}
            </AnimatePresence>
          </div>
        </>
      )}
    </PageTransition>

      <AnimatePresence>{showSaved && <SavedToast text="Hausaufgabe gespeichert" />}</AnimatePresence>

      <ActionToast toast={toast} />

      <Fab onClick={openAdd} label="Hausaufgabe hinzufügen" />

      <Sheet open={open} onClose={() => setOpen(false)} title={editingId ? 'Hausaufgabe bearbeiten' : 'Neue Hausaufgabe'}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
              {/* always offered, not a subject of its own, so it can't be removed */}
              <button
                type="button"
                onClick={() => setSubject('')}
                className="rounded-full px-3.5 py-2 text-sm font-medium transition-transform active:scale-95"
                style={{
                  background: subject === '' ? 'var(--color-accent)' : 'var(--color-surface-2)',
                  color: subject === '' ? '#0a0a0f' : 'var(--color-ink-dim)',
                }}
              >
                Allgemein
              </button>
              {subjects.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSubject(s.name)}
                  className="rounded-full px-3.5 py-2 text-sm font-medium transition-transform active:scale-95"
                  style={{
                    background: subject === s.name ? colorFor(s.color, customColors).bg : colorFor(s.color, customColors).soft,
                    color: subject === s.name ? '#0a0a0f' : colorFor(s.color, customColors).bg,
                  }}
                >
                  {s.name}
                </button>
              ))}
          </div>
          <div>
            <span className="mb-2 block text-sm font-medium text-[var(--color-ink-dim)]">Aufgabe</span>
            <div className="mb-3 flex gap-1 rounded-full bg-[var(--color-surface-2)] p-1">
              <button
                type="button"
                onClick={() => setMode('text')}
                className={`flex-1 rounded-full py-2 text-sm font-semibold transition-colors ${
                  mode === 'text' ? 'bg-[var(--color-accent)] text-black' : 'text-[var(--color-ink-faint)]'
                }`}
              >
                Text
              </button>
              <button
                type="button"
                onClick={() => setMode('sketch')}
                className={`flex-1 rounded-full py-2 text-sm font-semibold transition-colors ${
                  mode === 'sketch' ? 'bg-[var(--color-accent)] text-black' : 'text-[var(--color-ink-faint)]'
                }`}
              >
                ✍️ Stift
              </button>
            </div>
            {mode === 'text' ? (
              <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="z.B. S. 42, Nr. 3-5" />
            ) : (
              <SketchPad value={sketch} onChange={setSketch} />
            )}
          </div>
          <div>
            <Input label="Fällig am" type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            {subject && (
              <button
                type="button"
                onClick={fillNextLesson}
                className="mt-2 flex items-center gap-1.5 text-sm font-medium text-[var(--color-accent)] active:opacity-70"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3.5 2" />
                </svg>
                Nächste {subject}-Stunde
              </button>
            )}
          </div>
          {canChooseVisibility && (
            <div>
              <span className="mb-2 block text-sm font-medium text-[var(--color-ink-dim)]">Wer sieht das?</span>
              <div className="flex gap-1 rounded-full bg-[var(--color-surface-2)] p-1">
                {[
                  [false, 'Ganze Bubble'],
                  [true, 'Nur ich'],
                ].map(([value, label]) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={onlyMe === value}
                    onClick={() => setOnlyMeChoice(value)}
                    className={`flex-1 rounded-full py-2 text-sm font-semibold transition-colors ${
                      onlyMe === value ? 'bg-[var(--color-accent)] text-black' : 'text-[var(--color-ink-faint)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
          <Button type="submit" className="mt-2 w-full">
            {editingId ? 'Speichern' : 'Hinzufügen'}
          </Button>
        </form>
      </Sheet>
    </>
  )
}

// Little burst around the checkbox the moment a homework gets ticked off.
function CheckSparks() {
  return (
    <>
      <motion.span
        className="pointer-events-none absolute h-6 w-6 rounded-full border-2 border-[var(--color-accent-2)]"
        initial={{ scale: 1, opacity: 0 }}
        animate={{ scale: [1, 1, 2.6], opacity: [0, 0.9, 0] }}
        exit={{ opacity: 0, transition: { duration: 0 } }}
        transition={{ duration: 0.5, ease: 'easeOut', times: [0, 0.01, 1] }}
      />
      {Array.from({ length: 9 }).map((_, i) => {
        const a = (i / 9) * Math.PI * 2 + 0.3
        const d = 20 + (i % 3) * 6
        return (
          <motion.span
            key={i}
            className="pointer-events-none absolute h-1 w-1 rounded-full bg-[var(--color-accent-2)]"
            initial={{ x: 0, y: 0, opacity: 0 }}
            animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: [0, 1, 0], scale: [0.6, 1.2, 0.3] }}
            exit={{ opacity: 0, transition: { duration: 0 } }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
          />
        )
      })}
    </>
  )
}

function HomeworkRow({ hw, uid, inBubble, done, subjectColor, onToggle, onDelete, onEdit }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -40, transition: { duration: 0.2 } }}
    >
    <SwipeToDelete onDelete={onDelete} className="!rounded-3xl h-full">
    <div className={`flex h-full items-center gap-3.5 p-4 ${TILE}`}>
      <motion.button
        onClick={onToggle}
        aria-label="Erledigt umschalten"
        whileTap={{ scale: 0.85 }}
        animate={done ? { scale: [1, 1.18, 1] } : { scale: 1 }}
        transition={{ duration: 0.32, ease: 'easeOut' }}
        className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors before:absolute before:-inset-3 before:content-[''] ${
          done ? 'border-[var(--color-accent)] bg-[var(--color-accent)]' : 'border-[var(--color-ink-faint)]'
        }`}
      >
        <AnimatePresence>
          {done && <CheckSparks key="sparks" />}
          {done && (
            <motion.svg
              key="check"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="black"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.polyline
                points="4,12 9,17 20,6"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
              />
            </motion.svg>
          )}
        </AnimatePresence>
      </motion.button>
      <button type="button" onClick={onEdit} className="min-w-0 flex-1 text-left">
        {hw.subject && (
          <span
            className="mb-1.5 inline-block max-w-full truncate rounded-full bg-[var(--color-accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-accent)]"
            style={subjectColor && { background: subjectColor.soft, color: subjectColor.bg }}
          >
            {hw.subject}
          </span>
        )}
        {hw.shared && hw.addedBy !== uid && hw.addedByName && (
          <p className="text-[11px] text-[var(--color-ink-faint)]">von {hw.addedByName}</p>
        )}
        {inBubble && !hw.shared && <p className="text-[11px] text-[var(--color-ink-faint)]">🔒 Nur ich</p>}
        {hw.sketch && hw.sketch.length > 0 ? (
          <SketchThumbnail strokes={strokesFromFirestore(hw.sketch)} className={`h-8 w-24 ${done ? 'opacity-50' : ''}`} />
        ) : (
          <p lang="de" className={`line-clamp-2 hyphens-auto break-words text-[16px] font-semibold leading-snug ${done ? 'line-through text-[var(--color-ink-faint)]' : ''}`}>{hw.title}</p>
        )}
      </button>
      <div className="flex shrink-0 flex-col items-end justify-between gap-3 self-stretch">
        <span className="whitespace-nowrap rounded-full bg-[var(--chip-bg)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--color-ink-dim)]">
          {formatDate(hw.dueDate)}
        </span>
        <button onClick={onDelete} aria-label="Löschen" className="-m-3.5 p-3.5 text-[var(--color-ink-faint)] active:text-[#ff6b81]">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="6" y1="6" x2="18" y2="18" />
            <line x1="6" y1="18" x2="18" y2="6" />
          </svg>
        </button>
      </div>
    </div>
    </SwipeToDelete>
    </motion.div>
  )
}

function formatDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })
}

function nextLessonDate(subject, lessons) {
  if (!subject) return null
  for (let i = 1; i <= 9; i++) {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() + i)
    const weekday = JS_DAY_TO_WEEKDAY[d.getDay()]
    if (!weekday) continue
    const hasLesson = PERIOD_NUMBERS.some((period) => lessons[`${weekday}-${period}`]?.subject === subject)
    if (hasLesson) {
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    }
  }
  return null
}
