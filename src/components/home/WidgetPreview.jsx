import Sheet from '../Sheet'
import { SettingsFields } from './gradeWidgets'

// A grey placeholder where other widgets would be.
function Skeleton({ tall }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-3xl bg-[var(--chip-bg)] ${tall ? 'h-20' : 'h-14'}`} />
}

// Look at a widget before adding it: shows the real thing, lets you pick its size and (for widgets with
// options) its settings, and adds it as set up. `preview` is { base, id, size } or null.
export default function WidgetPreview({ preview, setPreview, defs, data, hasTasks, onAdd }) {
  const def = preview ? defs[preview.base] : null
  return (
    <Sheet open={!!preview} onClose={() => setPreview(null)} title={def?.name || ''}>
      {preview && def && (
        <div>
          <Skeleton tall />
          <div className="pointer-events-none my-3 grid grid-cols-2 gap-3">
            <div className={def.half ? 'min-w-0' : 'col-span-2 min-w-0'}>
              <def.Component id={preview.id} data={data} size={preview.size} width={1} hasTasks={hasTasks} />
            </div>
          </div>
          <Skeleton />
          <div className="mt-5">
            {def.sizes && (
              <div className="mb-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-faint)]">Größe</p>
                <div role="group" aria-label="Größe" className="flex w-fit gap-1 rounded-full bg-[var(--color-surface-2)] p-1">
                  {[
                    ['s', 'Klein'],
                    ['m', 'Mittel'],
                    ['l', 'Groß'],
                  ].map(([key, text]) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={preview.size === key}
                      onClick={() => setPreview({ ...preview, size: key })}
                      className={`min-h-9 rounded-full px-4 text-sm font-bold transition-colors ${preview.size === key ? 'bg-[var(--color-accent)] text-black' : 'text-[var(--color-ink-faint)]'}`}
                    >
                      {text}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {def.fields && <SettingsFields id={preview.id} />}
          </div>
          <button
            type="button"
            onClick={() => {
              onAdd(preview)
              setPreview(null)
            }}
            className="mt-5 min-h-12 w-full rounded-full bg-[var(--color-accent)] text-sm font-bold text-black"
          >
            Hinzufügen
          </button>
        </div>
      )}
    </Sheet>
  )
}
