import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { SUBJECT_COLORS } from '../lib/constants'

// Shown while the photo is read: a small timetable floats in 3D, a light beam scans it and its
// lessons light up one after another.
const COLS = 5
const ROWS = 5
const STEPS = ['Foto wird gelesen …', 'Fächer werden erkannt …', 'Stunden werden sortiert …', 'Gleich fertig …']
const SPARKS = [
  { x: '8%', d: 0, s: 5 },
  { x: '24%', d: 0.9, s: 3 },
  { x: '42%', d: 1.7, s: 4 },
  { x: '60%', d: 0.4, s: 3 },
  { x: '78%', d: 1.3, s: 5 },
  { x: '92%', d: 2.1, s: 3 },
]

export default function ScanScene() {
  const calm = useReducedMotion()
  const [step, setStep] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 2600)
    return () => clearInterval(t)
  }, [])

  const cells = Array.from({ length: COLS * ROWS }, (_, i) => ({
    i,
    col: i % COLS,
    row: Math.floor(i / COLS),
    color: SUBJECT_COLORS[(i * 3 + Math.floor(i / COLS)) % SUBJECT_COLORS.length].bg,
    // some cells stay empty, like in a real timetable
    empty: (i * 7) % 5 === 0,
  }))

  return (
    <div className="flex flex-col items-center gap-6 py-6" role="status" aria-live="polite">
      <div className="relative h-60 w-full max-w-[17rem]" style={{ perspective: 700 }}>
        {SPARKS.map((p, n) => (
          <motion.span
            key={n}
            aria-hidden="true"
            className="absolute bottom-0 rounded-full bg-[var(--color-accent)]"
            style={{ left: p.x, width: p.s, height: p.s, boxShadow: '0 0 10px var(--color-accent)' }}
            animate={calm ? { opacity: 0.6 } : { y: [0, -230], opacity: [0, 1, 0] }}
            transition={{ duration: 3.4, repeat: Infinity, delay: p.d, ease: 'easeOut' }}
          />
        ))}

        <motion.div
          className="absolute inset-x-3 inset-y-4 rounded-3xl border border-white/15 p-3 backdrop-blur-sm"
          style={{
            transformStyle: 'preserve-3d',
            background: 'linear-gradient(145deg, rgba(255,255,255,0.12), rgba(255,255,255,0.03))',
            boxShadow: '0 30px 60px rgba(0,0,0,0.45), 0 0 40px color-mix(in srgb, var(--color-accent) 25%, transparent)',
          }}
          animate={calm ? {} : { rotateY: [-20, 20, -20], rotateX: [16, 7, 16], y: [0, -6, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        >
          <div className="grid h-full grid-cols-5 gap-1.5" style={{ transformStyle: 'preserve-3d' }}>
            {cells.map((c) => (
              <motion.span
                key={c.i}
                className="rounded-lg"
                style={{ background: 'rgba(255,255,255,0.06)', transform: 'translateZ(8px)' }}
                animate={
                  c.empty || calm
                    ? {}
                    : {
                        background: ['rgba(255,255,255,0.06)', c.color, c.color, 'rgba(255,255,255,0.06)'],
                        scale: [1, 1.12, 1, 1],
                        z: [8, 26, 8, 8],
                      }
                }
                transition={{ duration: 3.2, repeat: Infinity, delay: (c.row * 0.45 + c.col * 0.12) % 3.2, times: [0, 0.25, 0.7, 1] }}
              />
            ))}
          </div>

          {/* the beam */}
          {!calm && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-1 h-12 rounded-full"
              style={{
                background: 'linear-gradient(180deg, transparent, color-mix(in srgb, var(--color-accent) 70%, transparent), transparent)',
                filter: 'blur(3px)',
                transform: 'translateZ(40px)',
              }}
              animate={{ top: ['-6%', '90%', '-6%'] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
        </motion.div>
      </div>

      <div className="h-6 text-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={step}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="text-sm font-semibold text-[var(--color-ink-dim)]"
          >
            {STEPS[step]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  )
}
