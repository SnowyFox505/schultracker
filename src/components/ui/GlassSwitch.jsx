import { motion } from 'framer-motion'

// A real on/off switch in the glass look: frosted track that lights up in the accent colour,
// a glossy thumb that springs across. The thumb is a literal white on purpose (see lagune design).
export default function GlassSwitch({ on, onChange, label, className = '' }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`touch-manipulation relative h-8 w-14 shrink-0 rounded-full border transition-[background,box-shadow,border-color] duration-300 ${
        on
          ? 'border-[var(--color-accent)]/60 bg-[color-mix(in_srgb,var(--color-accent)_55%,transparent)] shadow-[0_0_16px_color-mix(in_srgb,var(--color-accent)_45%,transparent),inset_0_1px_2px_rgba(255,255,255,0.35)]'
          : 'border-white/15 bg-white/10 shadow-[inset_0_1px_3px_rgba(0,0,0,0.35)]'
      } backdrop-blur-xl ${className}`}
    >
      <motion.span
        aria-hidden="true"
        animate={{ x: on ? 24 : 0 }}
        whileTap={{ scaleX: 1.15 }}
        transition={{ type: 'spring', stiffness: 520, damping: 32 }}
        className="absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-[linear-gradient(180deg,#ffffff,#e9e9ef)] shadow-[0_2px_6px_rgba(0,0,0,0.4),inset_0_-1px_1px_rgba(0,0,0,0.12)]"
      />
    </button>
  )
}
