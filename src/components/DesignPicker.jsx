import DesignPreview from './DesignPreview'
import { DESIGNS } from '../lib/design'

// Grid of little Home screens, one per design, with the name as plain text below.
export default function DesignPicker({ current, onChoose, name }) {
  return (
    <div className="grid grid-cols-2 gap-x-3.5 gap-y-6">
      {DESIGNS.map(({ id, name: label }) => {
        const selected = id === current
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChoose(id)}
            aria-pressed={selected}
            className="flex min-w-0 flex-col items-stretch text-left transition-transform duration-150 active:scale-[0.97]"
          >
            <DesignPreview design={id} name={name} />
            <span
              className={`mt-2.5 text-center text-[15px] ${
                selected ? 'font-bold text-[var(--color-accent)]' : 'font-medium text-[var(--color-ink-dim)]'
              }`}
            >
              {label}
              {selected && <span aria-hidden="true"> ✓</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}
