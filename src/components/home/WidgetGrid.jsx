import { useLayoutEffect, useRef, useState } from 'react'
import { widgetDef, isConfigurable } from './widgets'
import { GAP, SIZES, arrange, columnsFor, moveItem, placeIn } from '../../lib/homeLayout'

const SIZE_NAMES = { s: 'Klein', m: 'Mittel', l: 'Groß' }
const EDGE = 90

function scrollParent(el) {
  for (let node = el.parentElement; node; node = node.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight) return node
  }
  return document.scrollingElement
}

// Places the widgets of a layout in columns. With `editing`, they can be dragged by their title bar,
// resized and removed; every change is handed to `onChange` as a complete layout.
export default function WidgetGrid({ layout, data, editing = false, onChange, onWidth, onConfigure }) {
  const box = useRef(null)
  const nodes = useRef(new Map())
  const [width, setWidth] = useState(0)
  const [heights, setHeights] = useState({})
  const [drag, setDrag] = useState(null) // { id, left, top, items }
  const session = useRef(null)

  const items = layout.items.filter((i) => widgetDef(i.id))
  const ids = items.map((i) => i.id).join()
  const cols = columnsFor(width || 1200, layout.cols)
  const colWidth = width ? (width - GAP * (cols - 1)) / cols : 0
  const { pos, height } = arrange(drag?.items || items, cols, heights, GAP)
  const measured = width > 0 && items.every((i) => i.id in heights)
  const hasTasks = items.some((i) => i.id === 'tasks')

  useLayoutEffect(() => {
    const measure = () => {
      if (!box.current) return
      setWidth(box.current.clientWidth)
      setHeights((old) => {
        const next = {}
        nodes.current.forEach((node, id) => (next[id] = node.offsetHeight))
        const same = Object.keys(next).length === Object.keys(old).length && Object.keys(next).every((id) => next[id] === old[id])
        return same ? old : next
      })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(box.current)
    nodes.current.forEach((node) => observer.observe(node))
    measure()
    return () => observer.disconnect()
  }, [ids, editing])

  useLayoutEffect(() => {
    onWidth?.(width)
  }, [width, onWidth])

  // leaving the page in the middle of a drag must not leave the scroll loop running
  useLayoutEffect(
    () => () => {
      cancelAnimationFrame(session.current?.frame)
      session.current = null
    },
    []
  )

  const change = (nextItems) => onChange?.({ ...layout, items: nextItems })
  const patch = (id, values) => change(layout.items.map((i) => (i.id === id ? { ...i, ...values } : i)))

  function startDrag(e, id) {
    if (e.button > 0 || session.current) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const rect = nodes.current.get(id).parentElement.getBoundingClientRect()
    session.current = {
      id,
      pointer: e.pointerId,
      grabX: e.clientX - rect.left,
      grabY: e.clientY - rect.top,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      items,
      cols,
      colWidth,
      heights,
      scroller: scrollParent(box.current),
    }

    const step = () => {
      const s = session.current
      if (!s) return
      // keep scrolling while the widget is held near the top or bottom of the screen
      const speed = !s.next ? 0 : s.y < EDGE ? s.y - EDGE : s.y > window.innerHeight - EDGE ? s.y - (window.innerHeight - EDGE) : 0
      if (speed) {
        s.scroller.scrollBy(0, speed / 5)
        update()
      }
      s.frame = requestAnimationFrame(step)
    }
    session.current.frame = requestAnimationFrame(step)
  }

  function update() {
    const s = session.current
    if (!s || !box.current) return
    const rect = box.current.getBoundingClientRect()
    const left = s.x - rect.left - s.grabX
    const top = s.y - rect.top - s.grabY
    const moved = s.items.find((i) => i.id === s.id)
    const { w } = placeIn(moved, s.cols)
    const x = Math.max(0, Math.min(s.cols - w, Math.round(left / (s.colWidth + GAP))))
    s.next = moveItem(s.items, s.id, x, top + 20, s.cols, s.heights, GAP)
    setDrag({ id: s.id, left, top, items: s.next })
  }

  function onMove(e) {
    const s = session.current
    if (s?.pointer !== e.pointerId) return
    s.x = e.clientX
    s.y = e.clientY
    if (s.next || Math.hypot(s.x - s.startX, s.y - s.startY) > 6) update()
  }

  function endDrag(e, cancelled) {
    const s = session.current
    if (!s || s.pointer !== e.pointerId) return
    cancelAnimationFrame(s.frame)
    session.current = null
    setDrag(null)
    // widgets this version doesn't know (from a newer one) are kept at the end
    if (!cancelled && s.next) change([...s.next, ...layout.items.filter((i) => !widgetDef(i.id))])
  }

  // arrow keys on the title bar do the same as dragging
  function onKey(e, id) {
    const index = items.findIndex((i) => i.id === id)
    const me = items[index]
    const at = placeIn(me, cols)
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const x = Math.max(0, Math.min(cols - at.w, at.x + (e.key === 'ArrowLeft' ? -1 : 1)))
      if (x !== at.x) patch(id, { x })
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const dir = e.key === 'ArrowUp' ? -1 : 1
      for (let n = index + dir; n >= 0 && n < items.length; n += dir) {
        const other = placeIn(items[n], cols)
        if (other.x < at.x + at.w && at.x < other.x + other.w) {
          const next = [...items]
          next.splice(index, 1)
          next.splice(n, 0, me)
          change(next)
          break
        }
      }
    } else return
    e.preventDefault()
  }

  return (
    <div ref={box} className="relative w-full" style={{ height: Math.max(height, 0), opacity: measured || !items.length ? 1 : 0 }}>
      {items.map((it) => {
        const { Component, name, sizes } = widgetDef(it.id)
        const at = pos[it.id]
        const dragging = drag?.id === it.id
        const w = at.w * colWidth + (at.w - 1) * GAP
        const x = dragging ? drag.left : at.x * (colWidth + GAP)
        const y = dragging ? drag.top : at.y
        return (
          <div key={it.id}>
            {/* where the dragged widget will land */}
            {dragging && (
              <div
                className="absolute left-0 top-0 rounded-3xl border-2 border-dashed border-[var(--color-accent)] bg-[var(--color-accent-soft)]"
                style={{ width: w, height: heights[it.id], transform: `translate(${at.x * (colWidth + GAP)}px, ${at.y}px)` }}
              />
            )}
            <div
              data-widget={it.id}
              className={`absolute left-0 top-0 ${editing && !dragging ? 'transition-[transform,width] duration-200' : ''} ${dragging ? 'z-20 opacity-90 drop-shadow-2xl' : ''}`}
              style={{ width: width ? w : '100%', transform: `translate(${x}px, ${y}px)` }}
            >
              <div
                ref={(node) => {
                  if (node) nodes.current.set(it.id, node)
                  else nodes.current.delete(it.id)
                }}
                className={editing ? 'rounded-[1.75rem] border border-dashed border-[var(--color-ink-faint)] bg-[var(--color-base)]/60 p-1.5' : 'flow-root'}
              >
                {editing && (
                  <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onPointerDown={(e) => startDrag(e, it.id)}
                      onPointerMove={onMove}
                      onPointerUp={(e) => endDrag(e, false)}
                      onPointerCancel={(e) => endDrag(e, true)}
                      onKeyDown={(e) => onKey(e, it.id)}
                      aria-label={`${name} verschieben`}
                      className="flex h-10 min-w-[8rem] flex-1 cursor-grab touch-none items-center gap-2 rounded-xl bg-[var(--color-surface-2)] px-3 text-sm font-bold active:cursor-grabbing"
                    >
                      <span aria-hidden="true" className="text-[var(--color-ink-faint)]">⠿</span>
                      <span className="truncate">{name}</span>
                    </button>
                    {sizes && (
                      <Choice
                        label={`Größe von ${name}`}
                        value={it.size}
                        options={SIZES.map((s) => [s, SIZE_NAMES[s][0], SIZE_NAMES[s]])}
                        onChange={(size) => patch(it.id, { size })}
                      />
                    )}
                    {cols > 1 && (
                      <Choice
                        label={`Breite von ${name}`}
                        value={at.w}
                        options={Array.from({ length: cols }, (_, i) => [i + 1, <Width key={i} n={i + 1} of={cols} />, `${i + 1} ${i ? 'Spalten' : 'Spalte'} breit`])}
                        onChange={(n) => patch(it.id, { w: n })}
                      />
                    )}
                    {onConfigure && isConfigurable(it.id) && (
                      <button
                        type="button"
                        onClick={() => onConfigure(it.id)}
                        aria-label={`${name} einstellen`}
                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-surface-2)] text-[var(--color-ink-dim)]"
                      >
                        <GearIcon />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => change(layout.items.filter((i) => i.id !== it.id))}
                      aria-label={`${name} entfernen`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-surface-2)] text-xl text-[#ff6b81]"
                    >
                      ×
                    </button>
                  </div>
                )}
                {/* while editing, taps must not follow links or tick things off */}
                <div inert={editing} className="flow-root">
                  <Component id={it.id} data={data} size={it.size} width={at.w} hasTasks={hasTasks} />
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function GearIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </svg>
  )
}

function Choice({ label, value, options, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex h-10 items-center gap-0.5 rounded-xl bg-[var(--color-surface-2)] p-1">
      {options.map(([key, content, title]) => (
        <button
          key={key}
          type="button"
          title={title}
          aria-label={title}
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-1.5 text-xs font-bold ${
            value === key ? 'bg-[var(--color-accent)] text-black' : 'text-[var(--color-ink-faint)]'
          }`}
        >
          {content}
        </button>
      ))}
    </div>
  )
}

// small picture of "this many of the columns"
function Width({ n, of }) {
  return (
    <span aria-hidden="true" className="flex gap-px">
      {Array.from({ length: of }, (_, i) => (
        <span key={i} className={`h-3 w-1 rounded-[1px] bg-current ${i < n ? '' : 'opacity-25'}`} />
      ))}
    </span>
  )
}
