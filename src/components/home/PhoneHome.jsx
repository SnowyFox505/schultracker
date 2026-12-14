import { useEffect, useRef, useState } from 'react'
import { Reorder, useDragControls } from 'framer-motion'
import Sheet from '../Sheet'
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

// Editing shows the real widgets, live, in a list that can be reordered by their handle. The widgets
// themselves are not tappable here, so nothing navigates away while arranging.
export function PhoneEditor({ preset, items, sizes, data, onDone, onRemove }) {
  const custom = preset === 'custom'
  const shown = items.filter((id) => ALL[id])
  const missing = Object.keys(ALL).filter((id) => !shown.includes(id))
  const hasTasks = shown.includes('tasks')
  const [preview, setPreview] = useState(null)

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
      <div className="glass-bar sticky top-[calc(env(safe-area-inset-top)+0.5rem)] z-30 mb-4 flex items-center gap-2 rounded-3xl p-2">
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
              className={`min-h-9 flex-1 rounded-full text-sm font-semibold transition-colors ${preset === id ? 'bg-[var(--color-accent)] text-black' : 'text-[var(--color-ink-faint)]'}`}
            >
              {text}
            </button>
          ))}
        </div>
        <button type="button" onClick={onDone} className="min-h-10 shrink-0 rounded-full bg-[var(--color-accent)] px-5 text-sm font-bold text-black">
          Fertig
        </button>
      </div>

      {!custom && <p className="text-sm text-[var(--color-ink-dim)]">Wähle „Eigenes“, um Felder zu verschieben, zu entfernen oder neue dazuzuholen.</p>}

      {custom && (
        <>
          <p className="mb-3 px-1 text-xs text-[var(--color-ink-faint)]">Zum Verschieben das Feld gedrückt halten und ziehen, oder am Griff. Kleine Felder stehen im echten Layout nebeneinander, wenn sie aufeinander folgen.</p>
          {shown.length === 0 && <p className="mb-3 text-sm text-[var(--color-ink-dim)]">Noch nichts drauf. Hol dir unten etwas dazu.</p>}
          <Reorder.Group axis="y" values={shown} onReorder={setPhoneItems} className="flex flex-col gap-4">
            {shown.map((id) => (
              <Row key={id} id={id} size={sizes[id] || 'm'} data={data} hasTasks={hasTasks} onMove={move} onRemove={onRemove} />
            ))}
          </Reorder.Group>

          {missing.length > 0 && (
            <>
              <h2 className="mb-2 mt-6 text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-faint)]">Dazuholen</h2>
              <div className="flex flex-col gap-2">
                {missing.map((id) => (
                  <div key={id} className={`flex min-h-14 items-center ${TILE}`}>
                    <button type="button" onClick={() => setPhoneItems([...shown, id])} className="flex min-h-14 min-w-0 flex-1 items-center justify-between gap-3 py-2.5 pl-4 text-left">
                      <span className="min-w-0">
                        <span className="block font-semibold">{ALL[id].name}</span>
                        <span className="block text-xs text-[var(--color-ink-faint)]">{ALL[id].hint}</span>
                      </span>
                      <span aria-hidden="true" className="text-2xl text-[var(--color-accent)]">+</span>
                    </button>
                    <button type="button" aria-label={`${ALL[id].name} ansehen`} onClick={() => setPreview(id)} className="flex h-14 w-14 shrink-0 items-center justify-center text-[var(--color-ink-dim)]">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      <Sheet open={!!preview} onClose={() => setPreview(null)} title={preview ? ALL[preview].name : ''}>
        {preview && (
          <div>
            <Skeleton tall />
            <div className="pointer-events-none my-3 grid grid-cols-2 gap-3">
              {(() => {
                const { Component, half } = ALL[preview]
                return (
                  <div className={half ? 'min-w-0' : 'col-span-2 min-w-0'}>
                    <Component data={data} size={sizes[preview] || 'm'} width={1} hasTasks={hasTasks} />
                  </div>
                )
              })()}
            </div>
            <Skeleton />
            <button
              type="button"
              onClick={() => {
                setPhoneItems([...shown, preview])
                setPreview(null)
              }}
              className="mt-5 min-h-12 w-full rounded-full bg-[var(--color-accent)] text-sm font-bold text-black"
            >
              Hinzufügen
            </button>
          </div>
        )}
      </Sheet>
    </div>
  )
}

// A grey placeholder where other widgets would be.
function Skeleton({ tall }) {
  return (
    <div aria-hidden="true" className={`animate-pulse rounded-3xl bg-[var(--chip-bg)] ${tall ? 'h-20' : 'h-14'}`} />
  )
}

function Row({ id, size, data, hasTasks, onMove, onRemove }) {
  const controls = useDragControls()
  const { name, sizes, half, Component } = ALL[id]

  // Touch and hold anywhere on the widget lifts it (like on the home screen); the handle drags at once.
  const body = useRef(null)
  const hold = useRef({ timer: 0, active: false, x: 0, y: 0 })
  const [lifted, setLifted] = useState(false)
  useEffect(() => {
    const el = body.current
    // once lifted, the finger must move the widget and not the page
    const stop = (e) => hold.current.active && e.cancelable && e.preventDefault()
    el.addEventListener('touchmove', stop, { passive: false })
    return () => el.removeEventListener('touchmove', stop)
  }, [])
  const release = () => {
    clearTimeout(hold.current.timer)
    hold.current.active = false
    setLifted(false)
  }
  const press = (e) => {
    if (e.pointerType !== 'touch' || e.target.closest('button')) return
    const h = hold.current
    h.x = e.clientX
    h.y = e.clientY
    h.timer = setTimeout(() => {
      h.active = true
      setLifted(true)
      controls.start(e)
    }, 280)
  }
  const move = (e) => {
    const h = hold.current
    if (!h.active && Math.hypot(e.clientX - h.x, e.clientY - h.y) > 8) clearTimeout(h.timer)
  }

  return (
    <Reorder.Item
      value={id}
      dragListener={false}
      dragControls={controls}
      whileDrag={{ scale: 1.03, zIndex: 20, boxShadow: '0 18px 40px rgba(0,0,0,0.45)' }}
      transition={{ type: 'spring', stiffness: 500, damping: 38 }}
      className="relative select-none rounded-3xl"
    >
      <div
        ref={body}
        onPointerDown={press}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onContextMenu={(e) => e.preventDefault()}
        style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
        className={`relative px-2 pt-2 transition-transform duration-150 ${lifted ? 'scale-[1.02]' : ''} ${half ? 'w-[calc(50%-0.375rem)]' : ''}`}
      >
        <div className="pointer-events-none">
          <Component data={data} size={size} width={1} hasTasks={hasTasks} />
        </div>
        <button
          type="button"
          aria-label={`${name} entfernen`}
          onClick={() => onRemove(id)}
          className="absolute left-0 top-0 flex h-8 w-8 items-center justify-center rounded-full bg-[#ff4d6a] text-lg font-bold leading-none text-white shadow-lg"
        >
          −
        </button>
        {/* only the handle drags, so the page can still be scrolled everywhere else */}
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
          className="absolute right-0 top-0 flex h-9 w-11 cursor-grab touch-none items-center justify-center rounded-full bg-[var(--color-surface-2)] text-lg text-[var(--color-ink-dim)] shadow-lg ring-1 ring-white/10"
        >
          ⠿
        </button>
      </div>
      {sizes && (
        <div role="group" aria-label={`Größe von ${name}`} className="mt-2 flex w-fit gap-1 rounded-full bg-[var(--color-surface-2)] p-1">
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
              className={`min-h-8 rounded-full px-3.5 text-xs font-bold transition-colors ${size === key ? 'bg-[var(--color-accent)] text-black' : 'text-[var(--color-ink-faint)]'}`}
            >
              {text}
            </button>
          ))}
        </div>
      )}
    </Reorder.Item>
  )
}
