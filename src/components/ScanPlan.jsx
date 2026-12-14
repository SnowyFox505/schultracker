import { useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { auth } from '../lib/firebase'
import { useAuth } from '../context/AuthContext'
import { SUBJECT_COLORS, WEEKDAYS, colorFor } from '../lib/constants'
import Sheet from './Sheet'
import Button from './ui/Button'
import ScanScene from './ScanScene'

// Shrinks the photo so it travels fast and stays under the server's size limit.
function shrink(file, maxDim = 1800) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      let out = canvas.toDataURL('image/jpeg', 0.85)
      for (let q = 0.75; out.length > 2_500_000 && q > 0.3; q -= 0.1) out = canvas.toDataURL('image/jpeg', q)
      resolve(out)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('image'))
    }
    img.src = url
  })
}

const ERRORS = {
  limit: 'Für heute sind alle Scans verbraucht. Morgen geht es wieder.',
  'bad-image': 'Das Bild konnte nicht verarbeitet werden. Probier ein anderes Foto.',
}

// Normally writes subjects and lessons itself. In the setup (nothing exists yet) the caller passes
// `subjects` and `onCollect` and keeps the result until the account is ready.
export default function ScanPlan({ open, onClose, lessons = {}, setLesson, clearLesson, guard, subjects: given, onCollect }) {
  const { profile, updateUserProfile } = useAuth()
  const subjects = useMemo(() => given || profile?.subjects || [], [given, profile])
  const [step, setStep] = useState('intro')
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState('')
  const [rows, setRows] = useState([])
  const [note, setNote] = useState('')
  const [colors, setColors] = useState({})
  const [clearOld, setClearOld] = useState(false)
  const input = useRef(null)

  function close() {
    onClose()
    setTimeout(() => {
      setStep('intro')
      setRows([])
      setError('')
    }, 300)
  }

  async function pick(file) {
    if (!file) return
    setError('')
    setStep('busy')
    try {
      const image = await shrink(file)
      const token = await auth.currentUser.getIdToken()
      const res = await fetch('/api/scan-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ image }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        const err = new Error(data.error || 'ai-failed')
        err.info = data.status ? ` (Code ${data.status}${data.detail ? `: ${data.detail}` : ''})` : ''
        throw err
      }
      if (!data.lessons.length) throw new Error('empty')
      setRows(data.lessons.map((l, i) => ({ ...l, key: i })))
      setNote(data.note || '')
      setStep('review')
    } catch (e) {
      setError(e.message === 'empty' ? 'Ich konnte keine Stunden erkennen. Fotografiere den Plan gerade und gut beleuchtet.' : (ERRORS[e.message] || 'Das Einlesen hat nicht geklappt. Versuch es noch einmal.') + (e.info || ''))
      setStep('intro')
    }
  }

  const edit = (key, patch) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)))
  const known = (name) => subjects.find((s) => s.name.toLowerCase() === name.trim().toLowerCase())
  const newNames = [...new Set(rows.map((r) => r.subject.trim()).filter((n) => n && !known(n)))]
  const colorOfNew = (name) => colors[name] || SUBJECT_COLORS[(newNames.indexOf(name) + subjects.length) % SUBJECT_COLORS.length].id

  function apply() {
    const final = rows.filter((r) => r.subject.trim())
    const added = newNames.map((name) => ({ id: crypto.randomUUID(), name, color: colorOfNew(name) }))
    const all = [...subjects, ...added]
    if (onCollect) {
      onCollect(
        all,
        final.map((r) => {
          const meta = all.find((x) => x.name.toLowerCase() === r.subject.trim().toLowerCase())
          return { day: r.day, period: r.period, subject: meta?.name || r.subject.trim(), room: r.room.trim(), color: meta?.color || 'orange' }
        })
      )
      close()
      return
    }
    if (added.length) guard(updateUserProfile({ subjects: all }))
    const taken = new Set()
    final.forEach((r) => {
      const meta = all.find((s) => s.name.toLowerCase() === r.subject.trim().toLowerCase())
      taken.add(`${r.day}-${r.period}`)
      guard(setLesson(r.day, r.period, { subject: meta?.name || r.subject.trim(), room: r.room.trim(), color: meta?.color || 'orange' }))
    })
    if (clearOld) {
      Object.values(lessons).forEach((l) => {
        if (!taken.has(`${l.day}-${l.period}`)) guard(clearLesson(l.day, l.period))
      })
    }
    close()
  }

  const field = 'min-h-9 min-w-0 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] px-2 text-sm'

  return (
    <Sheet open={open} onClose={close} title="Stundenplan per Foto">
      {step === 'intro' && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-[var(--color-ink-dim)]">
            Fotografiere deinen Stundenplan. Die KI liest Fächer, Stunden und Räume aus, danach prüfst und korrigierst du alles, bevor etwas übernommen wird.
          </p>
          <p className="rounded-2xl bg-[var(--color-surface-2)] p-3 text-xs text-[var(--color-ink-dim)]">
            Das Foto wird zur Auswertung an Google (Gemini) gesendet und von uns nicht gespeichert. Schneide Namen von Personen vorher am besten ab.
          </p>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-5 w-5 accent-[var(--color-accent)]" />
            <span>Ich bin mindestens 16 oder meine Eltern sind einverstanden.</span>
          </label>
          {error && <p className="text-sm text-[#ff6b81]">{error}</p>}
          <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
          <Button type="button" disabled={!agreed} onClick={() => input.current?.click()} className="w-full">
            Foto aufnehmen oder auswählen
          </Button>
        </div>
      )}

      {step === 'busy' && <ScanScene />}

      {step === 'review' && (
        <div className="flex flex-col gap-4">
          <p className="text-xs text-[var(--color-ink-faint)]">Mit KI erkannt, bitte prüfen. Orange markierte Zeilen waren unsicher.{note && ` ${note}`}</p>
          {WEEKDAYS.map((day) => {
            const list = rows.filter((r) => r.day === day).sort((a, b) => a.period - b.period)
            if (!list.length) return null
            return (
              <div key={day}>
                <h3 className="mb-1.5 text-xs font-bold uppercase tracking-widest text-[var(--color-ink-faint)]">{day}</h3>
                <div className="flex flex-col gap-1.5">
                  {list.map((r) => (
                    <motion.div key={r.key} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(r.key * 0.03, 0.6), type: 'spring', stiffness: 380, damping: 28 }} className={`flex items-center gap-1.5 rounded-xl p-1 ${r.unsure ? 'ring-1 ring-[var(--color-accent)]' : ''}`}>
                      <span className="w-6 text-center text-xs font-semibold text-[var(--color-ink-faint)]">{r.period}</span>
                      <input aria-label="Fach" value={r.subject} onChange={(e) => edit(r.key, { subject: e.target.value, unsure: false })} className={`${field} flex-1`} />
                      <input aria-label="Raum" value={r.room} onChange={(e) => edit(r.key, { room: e.target.value })} placeholder="Raum" className={`${field} w-16`} />
                      <button type="button" aria-label="Entfernen" onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))} className="h-9 w-8 text-lg text-[#ff6b81]">×</button>
                    </motion.div>
                  ))}
                </div>
              </div>
            )
          })}
          {newNames.length > 0 && (
            <div>
              <h3 className="mb-1.5 text-xs font-bold uppercase tracking-widest text-[var(--color-ink-faint)]">Neue Fächer, Farbe wählen</h3>
              <div className="flex flex-col gap-2">
                {newNames.map((name) => (
                  <div key={name} className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-sm font-semibold">{name}</span>
                    <span className="flex shrink-0 gap-1.5">
                      {SUBJECT_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          aria-label={c.id}
                          aria-pressed={colorOfNew(name) === c.id}
                          onClick={() => setColors((x) => ({ ...x, [name]: c.id }))}
                          className={`h-6 w-6 rounded-full ${colorOfNew(name) === c.id ? 'ring-2 ring-white ring-offset-2 ring-offset-[var(--color-surface)]' : ''}`}
                          style={{ background: colorFor(c.id).bg }}
                        />
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {!onCollect && Object.keys(lessons).length > 0 && (
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" checked={clearOld} onChange={(e) => setClearOld(e.target.checked)} className="mt-0.5 h-5 w-5 accent-[var(--color-accent)]" />
              <span>Meinen bisherigen Stundenplan vorher leeren</span>
            </label>
          )}
          <div className="flex gap-3">
            <Button type="button" variant="secondary" onClick={() => setStep('intro')} className="flex-1">Neues Foto</Button>
            <Button type="button" onClick={apply} className="flex-1">Übernehmen</Button>
          </div>
        </div>
      )}
    </Sheet>
  )
}
