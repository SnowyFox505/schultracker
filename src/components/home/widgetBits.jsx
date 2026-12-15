import { Link } from 'react-router-dom'
import { subjectColor } from '../../lib/constants'
import { TILE } from '../../lib/tile'

// What the widget files share.

export const label = 'text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-faint)]'
export const soft = (c) => `color-mix(in srgb, ${c} 16%, transparent)`
// Subject colours can be very dark (custom colours); mixed with the text colour they stay readable.
export const ink = (c) => `color-mix(in srgb, ${c} 52%, var(--color-ink))`
export const ACCENT = 'var(--color-accent)'
export const colorOf = (data, name, fallback = ACCENT) => subjectColor(name, data.subjects, data.customColors)?.bg || fallback
export const dayMonth = (iso) => new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })
export const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

// `title` may be more than text (a coloured dot and a name); `aria` is then what a screen reader says.
export function Box({ title, aria, to, children, className = '' }) {
  return (
    <section className={`p-5 ${TILE} ${className}`}>
      {title && (
        <h2 className={`mb-3 flex items-center justify-between ${label}`}>
          {title}
          {to && (
            <Link to={to} aria-label={`${aria || title} öffnen`} className="-m-2 p-2 text-lg leading-none">
              ›
            </Link>
          )}
        </h2>
      )}
      {children}
    </section>
  )
}

export const Nothing = ({ children }) => <p className="text-sm text-[var(--color-ink-faint)]">{children}</p>
