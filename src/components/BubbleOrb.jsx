import { motion } from 'framer-motion'
import { GLASS_BG, GLASS_BORDER, NAME_PILL, RIM, RIM_MASK, SHINE_BIG, glassShadow, tint } from '../lib/bubbleLook'

// Each name orbits its own little ellipse instead of swinging back and forth on one fixed line —
// index-derived (not Math.random()) so it's stable across re-renders, but spread out via the
// golden angle so nearby indices still look visibly different from each other. Same rough speed
// range as before (7–8.8s), just a rounder, more varied path per name.
function nameOrbit(i) {
  const golden = 137.508
  const angle0 = ((i * golden) % 360) * (Math.PI / 180)
  const dir = i % 2 === 0 ? 1 : -1
  const radiusX = 22 + ((i * 11) % 18)
  const radiusY = 14 + ((i * 7) % 14)
  const cx = ((i * 13) % 11) - 5
  const cy = ((i * 17) % 11) - 5
  const steps = 6
  const x = []
  const y = []
  for (let s = 0; s <= steps; s++) {
    const a = angle0 + dir * (s / steps) * Math.PI * 2
    x.push(Math.round(cx + Math.cos(a) * radiusX))
    y.push(Math.round(cy + Math.sin(a) * radiusY))
  }
  return { x, y, d: 7 + (i % 4) * 0.6 }
}

// kleine Bläschen außerhalb: Position in %, Größe in px
const MINI = [
  { left: '-4%', top: '30%', size: 12, d: 6, delay: 0 },
  { left: '96%', top: '14%', size: 9, d: 7.5, delay: 1.2 },
  { left: '92%', top: '78%', size: 14, d: 8, delay: 0.6 },
  { left: '4%', top: '86%', size: 7, d: 5.5, delay: 2 },
]

export default function BubbleOrb({ names = [] }) {
  return (
    <div className="relative mx-auto mb-6 flex h-64 w-64 items-center justify-center md:h-72 md:w-72">
      {/* weicher Glow */}
      <motion.div
        className="absolute -inset-6 rounded-full"
        style={{ background: `radial-gradient(circle, ${tint('var(--color-accent)', 28)} 45%, transparent 70%)` }}
        animate={{ opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.div
        className="absolute inset-0"
        animate={{ scale: [1, 1.03, 1], y: [0, -6, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      >
        {/* durchscheinender Körper: innen hell, zum Rand satter */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: GLASS_BG,
            boxShadow: glassShadow('0 0 40px 2px'),
            border: GLASS_BORDER,
          }}
        />

        {/* schillernder Rand (Seifenblasen-Effekt), dreht sich langsam */}
        <motion.div
          className="absolute inset-0 rounded-full opacity-90 mix-blend-screen"
          style={{
            background: RIM,
            WebkitMaskImage: RIM_MASK,
            maskImage: RIM_MASK,
            filter: 'blur(2px)',
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
        />

        {/* Glanzlichter */}
        <div className="absolute left-[14%] top-[10%] h-[22%] w-[38%] -rotate-[32deg] rounded-full blur-[6px]" style={{ background: SHINE_BIG }} />
        <div className="absolute left-[24%] top-[32%] h-[5%] w-[5%] rounded-full bg-[#fff9] blur-[2px]" />
        <div className="absolute bottom-[9%] right-[16%] h-[10%] w-[24%] rotate-[-38deg] rounded-full bg-[#ffffff40] blur-[5px]" />
      </motion.div>

      {/* Mini-Bläschen */}
      {MINI.map((m, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full"
          style={{
            left: m.left,
            top: m.top,
            width: m.size,
            height: m.size,
            background: `radial-gradient(circle at 32% 30%, rgba(255,255,255,0.85), ${tint('var(--color-accent-2)', 55)} 55%, ${tint('var(--color-accent)', 70)})`,
            boxShadow: `0 0 10px ${tint('var(--color-accent)', 45)}`,
          }}
          animate={{ y: [0, -10, 0], x: [0, 4, 0] }}
          transition={{ duration: m.d, repeat: Infinity, ease: 'easeInOut', delay: m.delay }}
        />
      ))}

      {names.map((name, i) => {
        const spot = nameOrbit(i)
        return (
          <motion.span
            key={name + i}
            className="absolute rounded-full px-3.5 py-1.5 text-sm font-bold shadow-lg"
            style={NAME_PILL}
            animate={{ x: spot.x, y: spot.y }}
            transition={{ duration: spot.d, repeat: Infinity, ease: 'easeInOut' }}
          >
            {name}
          </motion.span>
        )
      })}
    </div>
  )
}
