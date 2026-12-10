// The soap-bubble colours, derived from the chosen design's accent (see index.css), so the
// bubble on the Bubble page and in the big animations changes along with the design.
export const tint = (color, pct) => `color-mix(in srgb, ${color} ${pct}%, transparent)`

const accent = 'var(--color-accent)'
const light = 'var(--color-accent-2)'
const pale = `color-mix(in srgb, ${light} 55%, #fff)`

export const GLASS_BG = `radial-gradient(circle at 50% 50%, ${tint(pale, 42)} 0%, ${tint(`color-mix(in srgb, ${accent} 65%, ${light})`, 62)} 50%, ${tint(accent, 82)} 85%, ${tint(accent, 95)} 100%)`
export const glassShadow = (outer) => `${outer} ${tint(accent, 38)}, inset 0 0 26px ${tint(pale, 35)}`
export const GLASS_BORDER = `1px solid ${tint(pale, 45)}`
export const RIM = `conic-gradient(from 0deg, ${light}, ${pale}, #b8f0ff, #d9b8ff, #ffb0c8, ${light})`
export const RIM_MASK = 'radial-gradient(circle, transparent 52%, #000 94%)'

// Highlights and name pills stay light in every design ("white" is dark ink in Lagune).
export const SHINE_BIG = 'linear-gradient(180deg, rgba(255,255,255,0.7), rgba(255,255,255,0.05))'
export const NAME_PILL = {
  background: 'rgba(255,255,255,0.88)',
  color: `color-mix(in srgb, ${accent} 34%, #000)`,
}
