import { Reorder, useDragControls } from 'framer-motion'
import { WIDGETS } from './widgets'
import { PHONE_WIDGETS } from './phoneWidgets'
import { setPhoneItems, setPhonePreset, setPhoneSize } from '../../lib/homeLayout'
import { TILE } from '../../lib/tile'

// Phone: the phone's own widgets first, they are the ones made for this screen.
const ALL = { ...PHONE_WIDGETS, ...WIDGETS }

export function PhoneWidgets({ items, sizes, data }) {
  const shown = items.filter((id) => ALL[id])
  const hasTasks = shown.includes('tasks')
  return (
    <div className="grid grid-cols-2 gap-3">
      {shown.map((id) => {
        const { Component, half } = ALL[id]
        return (
          <div key={id} data-phone-widget={id} className={half ? 'min-w-0' : 'col-span-2 min-w-0'}>
            <Component data={data} size={sizes[id] || 'm'} width={1} hasTasks={hasTasks} />
          </div>
        )
      })}
    </div>
  )
}

// Editing happens on a compact list: it fits on the screen, so nothing has to scroll while dragging.
export function PhoneEditor({ preset, items, sizes, onDone, onRemove }) {
  const custom = preset === 'custom'
  const shown = items.filter((id) => ALL[id])
  const missing = Object.keys(ALL).filter((id) => !shown.includes(id))

  function move(id, step) {
    const from = shown.indexOf(id)
    const to = from + step
    if (to < 0 || to >= shown.length) return
    const next = [...shown]
    next.splice(to, 0, ...next.splice(from, 1))
    setPhoneItems(next)
  }

  return (
    <div className="mb-5">
      <div className="mb-4 flex items-center gap-2">
        <div role="group" aria-label="Layout" className="flex flex-1 gap-1 rounded-full bg-[var(--color-surface-2)] p-1">
          {[
            ['original', 'Original'],
            ['custom', 'Eigenes'],
          ].map(([id, text]) => (
            <button
              key={id}
              type="button"
              aria-pressed={preset === id}
              onClick={() => setPhonePreset(id)}
              className={`min-h-10 flex-1 rounded-full text-sm font-semibold transition-colors ${preset === id ? 'bg-[var(--color-accent)] text-black' : 'text-[var(--color-ink-faint)]'}`}
            >
              {text}
            </button>
          ))}
        </div>
        <button type="button" onClick={onDone} className="min-h-11 shrink-0 rounded-full bg-[var(--color-accent)] px-5 text-sm font-bold text-black">
          Fertig
        </button>
      </div>

      {!custom && <p className="text-sm text-[var(--color-ink-dim)]">Wähle „Eigenes“, um Felder zu verschieben, zu entfernen oder neue dazuzuholen.</p>}

      {custom && (
        <>
          {shown.length === 0 && <p className="mb-3 text-sm text-[var(--color-ink-dim)]">Noch nichts drauf. Hol dir unten etwas dazu.</p>}
          <Reorder.Group axis="y" values={shown} onReorder={setPhoneItems} className="flex flex-col gap-2">
            {shown.map((id) => (
              <Row key={id} id={id} size={sizes[id] || 'm'} onMove={move} onRemove={onRemove} />
            ))}
          </Reorder.Group>

          {missing.length > 0 && (
            <>
              <h2 className="mb-2 mt-6 text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-faint)]">Dazuholen</h2>
              <div className="flex flex-col gap-2">
                {missing.map((id) => (
                  <button key={id} type="button" onClick={() => setPhoneItems([...shown, id])} className={`flex min-h-14 items-center justify-between gap-3 px-4 py-2.5 text-left ${TILE}`}>
                    <span className="min-w-0">
                      <span className="block font-semibold">{ALL[id].name}</span>
                      <span className="block text-xs text-[var(--color-ink-faint)]">{ALL[id].hint}</span>
                    </span>
                    <span aria-hidden="true" className="text-2xl text-[var(--color-accent)]">+</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}

function Row({ id, size, onMove, onRemove }) {
  const controls = useDragControls()
  const { name, sizes } = ALL[id]
  return (
    <Reorder.Item
      value={id}
      dragListener={false}
      dragControls={controls}
      className="relative flex min-h-13 select-none items-center rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]"
    >
      {/* only the grip drags, so the page can still be scrolled everywhere else */}
      <button
        type="button"
        aria-label={`${name} verschieben`}
        onPointerDown={(e) => controls.start(e)}
        onKeyDown={(e) => {
          const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
          if (!step) return
          e.preventDefault()
          onMove(id, step)
        }}
        className="flex h-13 w-12 shrink-0 cursor-grab touch-none items-center justify-center text-xl text-[var(--color-ink-faint)]"
      >
        ⠿
      </button>
      <span className="min-w-0 flex-1 py-2">
        <span className="block truncate font-semibold">{name}</span>
        {sizes && (
          <span role="group" aria-label={`Größe von ${name}`} className="mt-1.5 flex gap-1">
            {[
              ['s', 'Klein'],
              ['m', 'Mittel'],
              ['l', 'Groß'],
            ].map(([key, text]) => (
              <button
                key={key}
                type="button"
                aria-pressed={size === key}
                onClick={() => setPhoneSize(id, key)}
                className={`min-h-8 rounded-full px-3 text-xs font-bold ${size === key ? 'bg-[var(--color-accent)] text-black' : 'bg-[var(--color-surface-2)] text-[var(--color-ink-faint)]'}`}
              >
                {text}
              </button>
            ))}
          </span>
        )}
      </span>
      <button type="button" aria-label={`${name} entfernen`} onClick={() => onRemove(id)} className="flex h-13 w-12 shrink-0 items-center justify-center text-xl text-[#ff6b81]">
        ×
      </button>
    </Reorder.Item>
  )
}
