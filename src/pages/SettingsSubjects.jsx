import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { useSchedule } from '../lib/useSchedule'
import { SUBJECT_COLORS, colorFor } from '../lib/constants'
import SubPage from '../components/SubPage'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import ColorPicker from '../components/ColorPicker'
import ActionToast from '../components/ActionToast'
import ScanPlan from '../components/ScanPlan'
import { useFeedback } from '../lib/useFeedback'

export default function SettingsSubjects() {
  const { profile, updateUserProfile, addCustomColor, removeCustomColor, hidePresetColor } = useAuth()
  const { lessons, setLesson, clearLesson } = useSchedule()
  const [scanning, setScanning] = useState(false)
  const subjects = profile?.subjects || []
  const subjectsRef = useRef(subjects)
  subjectsRef.current = subjects
  const { toast, removeWithUndo, guard } = useFeedback()
  const customColors = profile?.customColors || []
  const hiddenColors = profile?.hiddenColors || []

  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(SUBJECT_COLORS[0].id)
  const [editingId, setEditingId] = useState(null)
  const [namingId, setNamingId] = useState(null)
  const [nameDraft, setNameDraft] = useState('')

  async function addSubject() {
    const trimmed = newName.trim()
    if (!trimmed) return
    await updateUserProfile({
      subjects: [...subjects, { id: crypto.randomUUID(), name: trimmed, color: newColor }],
    })
    setNewName('')
    const palette = [...SUBJECT_COLORS.filter((c) => !hiddenColors.includes(c.id)), ...customColors]
    const usedColors = new Set([...subjects.map((s) => s.color), newColor])
    const nextColor = palette.find((c) => !usedColors.has(c.id)) || palette[0]
    setNewColor(nextColor.id)
  }

  function removeSubject(id) {
    const index = subjects.findIndex((s) => s.id === id)
    const removed = subjects[index]
    removeWithUndo(
      `${removed.name} gelöscht`,
      () => updateUserProfile({ subjects: subjects.filter((s) => s.id !== id) }),
      // re-insert into whatever the list looks like by then
      () => updateUserProfile({ subjects: subjectsRef.current.toSpliced(index, 0, removed) })
    )
  }

  function lessonsForSubject(name) {
    return Object.values(lessons).filter((l) => l.subject === name)
  }

  async function recolorSubject(id, color) {
    const subj = subjects.find((s) => s.id === id)
    await updateUserProfile({ subjects: subjects.map((s) => (s.id === id ? { ...s, color } : s)) })
    if (subj) {
      await Promise.all(
        lessonsForSubject(subj.name).map((l) => setLesson(l.day, l.period, { ...l, color }))
      )
    }
    setEditingId(null)
  }

  function startRename(s) {
    setNamingId(s.id)
    setNameDraft(s.name)
  }

  async function saveRename(id) {
    const trimmed = nameDraft.trim()
    const subj = subjects.find((s) => s.id === id)
    setNamingId(null)
    if (!trimmed || !subj || trimmed === subj.name) return
    await updateUserProfile({ subjects: subjects.map((s) => (s.id === id ? { ...s, name: trimmed } : s)) })
    await Promise.all(
      lessonsForSubject(subj.name).map((l) => setLesson(l.day, l.period, { ...l, subject: trimmed }))
    )
  }

  return (
    <SubPage title="Fächer und Farben">
      <ActionToast toast={toast} />
      <button type="button" onClick={() => setScanning(true)} className="mb-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--color-accent)]/50 bg-[var(--color-accent-soft)] text-sm font-semibold text-[var(--color-accent)]">
        📷 Stundenplan abfotografieren (Fächer und Stunden)
      </button>
      <ScanPlan open={scanning} onClose={() => setScanning(false)} lessons={lessons} setLesson={setLesson} clearLesson={clearLesson} guard={guard} />
      <Card className="!p-4">
          <div className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {subjects.map((s) => {
                const color = colorFor(s.color, customColors)
                return (
                  <motion.div
                    key={s.id}
                    layout
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="flex flex-col gap-2"
                  >
                    <div className="flex items-center gap-3 rounded-2xl bg-[var(--color-surface-2)] px-3.5 py-3">
                      <button
                        onClick={() => setEditingId(editingId === s.id ? null : s.id)}
                        className="h-6 w-6 shrink-0 rounded-full"
                        style={{ background: color.bg }}
                        aria-label="Farbe ändern"
                      />
                      {namingId === s.id ? (
                        <input
                          autoFocus
                          value={nameDraft}
                          onChange={(e) => setNameDraft(e.target.value)}
                          onBlur={() => saveRename(s.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              e.currentTarget.blur()
                            }
                            if (e.key === 'Escape') setNamingId(null)
                          }}
                          className="min-w-0 flex-1 rounded-lg border border-[var(--color-accent)] bg-[var(--color-surface)] px-2 py-1 text-[15px] font-medium text-[var(--color-ink)] outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => startRename(s)}
                          className="flex-1 truncate text-left text-[15px] font-medium"
                        >
                          {s.name}
                        </button>
                      )}
                      <button onClick={() => removeSubject(s.id)} className="-m-3 p-3.5 text-[var(--color-ink-faint)] active:text-[#ff6b81]" aria-label="Löschen">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                          <line x1="6" y1="6" x2="18" y2="18" />
                          <line x1="6" y1="18" x2="18" y2="6" />
                        </svg>
                      </button>
                    </div>
                    <AnimatePresence>
                      {editingId === s.id && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden px-1"
                        >
                          <ColorPicker
                            value={s.color}
                            onChange={(id) => recolorSubject(s.id, id)}
                            customColors={customColors}
                            hiddenColors={hiddenColors}
                            onAddCustom={addCustomColor}
                            onRemoveCustom={removeCustomColor}
                            onHidePreset={hidePresetColor}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )
              })}
            </AnimatePresence>

            {subjects.length === 0 && <p className="py-2 text-sm text-[var(--color-ink-faint)]">Noch keine Fächer angelegt.</p>}
          </div>

          <div className="mt-4 flex gap-2 border-t border-[var(--color-border)] pt-4">
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Neues Fach"
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSubject())}
              className="flex-1"
            />
            <Button variant="secondary" onClick={addSubject} className="px-4">
              +
            </Button>
          </div>
          <div className="mt-3 px-1">
            <ColorPicker
              value={newColor}
              onChange={setNewColor}
              customColors={customColors}
              hiddenColors={hiddenColors}
              onAddCustom={addCustomColor}
              onRemoveCustom={removeCustomColor}
              onHidePreset={hidePresetColor}
              size="sm"
            />
            <p className="mt-2 text-xs text-[var(--color-ink-faint)]">Farbe lang drücken zum Löschen (Orange bleibt immer).</p>
          </div>
        </Card>
    </SubPage>
  )
}
