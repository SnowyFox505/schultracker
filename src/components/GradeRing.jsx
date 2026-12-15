import { useEffect, useId, useState } from 'react'
import { animate, motion, useReducedMotion } from 'framer-motion'
import { fmt, qualityColor, quality } from '../lib/grades'

const SPARKS = [
  { a: -70, d: 0, s: 4 },
  { a: -20, d: 0.7, s: 3 },
  { a: 35, d: 1.4, s: 5 },
  { a: 95, d: 0.3, s: 3 },
  { a: 150, d: 1.1, s: 4 },
  { a: 215, d: 1.8, s: 3 },
]

// Zahl, die beim Wechsel weich hochzählt.
export function CountUp({ value, system, className }) {
  const calm = useReducedMotion()
  const [shown, setShown] = useState(value)
  useEffect(() => {
    if (value == null || calm) {
      setShown(value)
      return
    }
    const from = shown ?? value
    const c = animate(from, value, { duration: 0.9, ease: [0.22, 1, 0.36, 1], onUpdate: setShown })
    return () => c.stop()
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  return <span className={className}>{fmt(shown, system)}</span>
}

// Großer Ring: füllt sich mit der Güte des Schnitts, glüht in der passenden Farbe, kleine Funken steigen auf.
export default function GradeRing({ value, system, label, size = 188 }) {
  const calm = useReducedMotion()
  const id = useId()
  const stroke = 12
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const q = value == null ? 0 : Math.max(0.04, quality(value, system))
  const color = qualityColor(value, system)

  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      {!calm &&
        value != null &&
        SPARKS.map((p, n) => (
          <motion.span
            key={n}
            className="absolute rounded-full"
            style={{
              width: p.s,
              height: p.s,
              left: size / 2 + Math.cos((p.a * Math.PI) / 180) * (r + 6) - p.s / 2,
              top: size / 2 + Math.sin((p.a * Math.PI) / 180) * (r + 6) - p.s / 2,
              background: color,
              boxShadow: `0 0 8px ${color}`,
            }}
            animate={{ opacity: [0, 1, 0], y: [0, -14, -26], scale: [0.6, 1, 0.4] }}
            transition={{ duration: 2.6, delay: p.d, repeat: Infinity, ease: 'easeOut' }}
          />
        ))}
      <motion.div
        className="absolute inset-0"
        animate={calm ? undefined : { rotateX: [8, -6, 8], rotateY: [-10, 10, -10] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        style={{ perspective: 600, transformStyle: 'preserve-3d' }}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={color} />
              <stop offset="100%" stopColor="var(--color-accent-2)" />
            </linearGradient>
          </defs>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-surface-2)" strokeWidth={stroke} />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={`url(#${id})`}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: c * (1 - q) }}
            transition={{ duration: calm ? 0 : 1.2, ease: [0.22, 1, 0.36, 1] }}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{ filter: `drop-shadow(0 0 10px ${color})` }}
          />
        </svg>
        {value != null && (
          // Der Punkt sitzt oben auf einem Arm, der sich mit dem Ring dreht: so bleibt er auf der Bogenspitze.
          <motion.div
            className="pointer-events-none absolute inset-0"
            initial={{ rotate: 0 }}
            animate={{ rotate: 360 * q }}
            transition={{ duration: calm ? 0 : 1.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <span
              className="absolute rounded-full bg-white"
              style={{ width: stroke + 2, height: stroke + 2, left: size / 2 - (stroke + 2) / 2, top: stroke / 2 - (stroke + 2) / 2, boxShadow: `0 0 12px ${color}` }}
            />
          </motion.div>
        )}
      </motion.div>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <CountUp value={value} system={system} className="font-[var(--font-display)] text-5xl font-extrabold leading-none" />
        <span className="mt-1.5 text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-faint)]">{label}</span>
      </div>
    </div>
  )
}
