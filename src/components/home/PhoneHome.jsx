import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Sheet from '../Sheet'
import { WIDGETS, isConfigurable } from './widgets'
import { PHONE_WIDGETS } from './phoneWidgets'
import { GearIcon } from './WidgetGrid'
import { SettingsFields } from './gradeWidgets'
import { baseId, newInstanceId, setPhoneItems, setPhonePreset, setPhoneSize } from '../../lib/homeLayout'
import { TILE } from '../../lib/tile'

// Phone: the phone's own widgets first, they are the ones made for this screen.
const ALL = { ...PHONE_WIDGETS, ...WIDGETS }
// ids of widgets that can come several times look like "gradesubject:ab12"
const defOf = (id) => ALL[id] || ALL[baseId(id)]

export function PhoneWidgets({ items, sizes, data }) {
  const shown = items.filter((id) => defOf(id))
  const hasTasks = shown.includes('tasks')
  return (
    <div className="grid grid-cols-2 gap-3">
      {shown.map((id) => {
        const { Component, half } = defOf(id)
        return (
          <div key={id} data-phone-widget={id} className={half ? 'min-w-0' : 'col-span-2 min-w-0'}>
            <Component id={id} data={data} size={sizes[id] || 'm'} width={1} hasTasks={hasTasks} />
          </div>
        )
      })}
    </div>
  )
}

// Editing shows the real widgets, live, in a list that can be reordered by their handle. The widgets
// themselves are not tappable here, so nothing navigates away while arranging.
export function PhoneEditor({ preset, items, sizes, data, onDone, onRemove, onConfigure }) {
  const custom = preset === 'custom'
  const shown = items.filter((id) => defOf(id))
  const missing = Object.keys(ALL).filter((id) => ALL[id].multi || !shown.includes(id))

  // a widget that can come several times is added as a new copy, and its settings open right away
  // `ready`: it was already set up in the preview, so no settings window afterwards
  function addWidget(base, ready) {
    const id = ready?.id || (ALL[base].multi ? newInstanceId(base) : base)
    setPhoneItems([...shown, id])
    if (ready?.size && ready.size !== 'm') setPhoneSize(id, ready.size)
    if (!ready && ALL[base].fields) onConfigure?.(id)
  }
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
          <div className="flex flex-col gap-4">
            {shown.map((id, index) => (
              <Row key={id} id={id} index={index} size={sizes[id] || 'm'} data={data} hasTasks={hasTasks} onMove={move} onRemove={onRemove} onConfigure={onConfigure} />
            ))}
          </div>

          {missing.length > 0 && (
            <>
              <h2 className="mb-2 mt-6 text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-faint)]">Dazuholen</h2>
              <div className="flex flex-col gap-2">
                {missing.map((id) => (
                  <div key={id} className={`flex min-h-14 items-center ${TILE}`}>
                    <button type="button" onClick={() => addWidget(id)} className="flex min-h-14 min-w-0 flex-1 items-center justify-between gap-3 py-2.5 pl-4 text-left">
                      <span className="min-w-0">
                        <span className="block font-semibold">{ALL[id].name}</span>
                        <span className="block text-xs text-[var(--color-ink-faint)]">{ALL[id].hint}</span>
                      </span>
                      <span aria-hidden="true" className="text-2xl text-[var(--color-accent)]">+</span>
                    </button>
                    <button type="button" aria-label={`${ALL[id].name} ansehen`} onClick={() => setPreview({ base: id, id: ALL[id].multi ? newInstanceId(id) : id, size: 'm' })} className="flex h-14 w-14 shrink-0 items-center justify-center text-[var(--color-ink-dim)]">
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

      <Sheet open={!!preview} onClose={() => setPreview(null)} title={preview ? ALL[preview.base].name : ''}>
        {preview && (
          <div>
            <Skeleton tall />
            <div className="pointer-events-none my-3 grid grid-cols-2 gap-3">
              {(() => {
                const { Component, half } = ALL[preview.base]
                return (
                  <div className={half ? 'min-w-0' : 'col-span-2 min-w-0'}>
                    <Component id={preview.id} data={data} size={preview.size} width={1} hasTasks={hasTasks} />
                  </div>
                )
              })()}
            </div>
            <Skeleton />
            {/* size and options can be chosen here, before the widget is added */}
            <div className="mt-5">
              {ALL[preview.base].sizes && (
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
              {ALL[preview.base].fields && <SettingsFields id={preview.id} />}
            </div>
            <button
              type="button"
              onClick={() => {
                addWidget(preview.base, preview)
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

// Own drag instead of a drag library: on iPhone the library lost the touch to the page scroll. Here the
// handle swallows the touch right at the start (touchstart, not passive), and holding a widget for a moment
// lifts it before the finger moves. The dragged widget follows the finger by absolute position, so it stays
// right under it even while the list reorders or scrolls.
function scrollParent(el) {
  for (let n = el.parentElement; n; n = n.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight) return n
  }
  return document.scrollingElement
}

function Row({ id, index, size, data, hasTasks, onMove, onRemove, onConfigure }) {
  const { name, sizes, half, Component } = defOf(id)
  const row = useRef(null)
  const body = useRef(null)
  const handle = useRef(null)
  const d = useRef({ on: false, grab: 0, y: 0, timer: 0, raf: 0, swapping: false, scroller: null, sx: 0, sy: 0 })
  const latest = useRef({})
  latest.current = { id, onMove }
  const [lifted, setLifted] = useState(false)

  // after a swap the row sits at its new natural place: put it back under the finger
  const lastTop = useRef(null)
  useLayoutEffect(() => {
    const el = row.current
    d.current.swapping = false
    if (d.current.on) {
      place()
    } else if (lastTop.current != null) {
      // a widget that was pushed aside slides (with a little bounce) to its new place instead of jumping
      const delta = lastTop.current - el.offsetTop
      if (Math.abs(delta) > 1 && el.animate) {
        el.animate([{ transform: `translateY(${delta}px)` }, { transform: 'translateY(0)' }], { duration: 320, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.12)' })
      }
    }
    lastTop.current = el.offsetTop
  }, [index]) // eslint-disable-line react-hooks/exhaustive-deps

  function place() {
    const el = row.current
    const s = d.current
    el.style.transform = ''
    const top = el.getBoundingClientRect().top
    el.style.transform = `translateY(${s.y - s.grab - top}px) scale(1.03)`
  }

  function check() {
    const el = row.current
    const s = d.current
    if (s.swapping) return
    const r = el.getBoundingClientRect()
    const mid = r.top + r.height / 2
    const next = el.nextElementSibling
    const prev = el.previousElementSibling
    if (next) {
      const n = next.getBoundingClientRect()
      if (mid > n.top + n.height / 2) {
        s.swapping = true
        latest.current.onMove(latest.current.id, 1)
        return
      }
    }
    if (prev) {
      const n = prev.getBoundingClientRect()
      if (mid < n.top + n.height / 2) {
        s.swapping = true
        latest.current.onMove(latest.current.id, -1)
      }
    }
  }

  function loop() {
    const s = d.current
    if (!s.on) return
    const sc = s.scroller
    if (sc) {
      if (s.y < 110) sc.scrollTop -= 10
      else if (s.y > window.innerHeight - 130) sc.scrollTop += 10
    }
    place()
    check()
    s.raf = requestAnimationFrame(loop)
  }

  function begin(y) {
    const el = row.current
    const s = d.current
    clearTimeout(s.timer)
    s.on = true
    s.grab = y - el.getBoundingClientRect().top
    s.y = y
    s.scroller = scrollParent(el)
    el.style.transition = 'none'
    el.style.zIndex = '20'
    el.style.boxShadow = '0 18px 40px rgba(0,0,0,0.45)'
    setLifted(true)
    place()
    cancelAnimationFrame(s.raf)
    s.raf = requestAnimationFrame(loop)
  }

  function drag(y) {
    d.current.y = y
    place()
    check()
  }

  function end() {
    const el = row.current
    const s = d.current
    clearTimeout(s.timer)
    cancelAnimationFrame(s.raf)
    if (!s.on) return
    s.on = false
    setLifted(false)
    el.style.transition = 'transform 170ms ease, box-shadow 170ms ease'
    el.style.transform = ''
    el.style.boxShadow = ''
    setTimeout(() => {
      if (!d.current.on) {
        el.style.transition = ''
        el.style.zIndex = ''
      }
    }, 200)
  }

  useEffect(() => {
    const h = handle.current
    const b = body.current
    const s = d.current
    const cleanups = []
    const on = (el, type, fn, opts) => {
      el.addEventListener(type, fn, opts)
      cleanups.push(() => el.removeEventListener(type, fn, opts))
    }
    const yOf = (e) => e.touches[0]?.clientY ?? e.changedTouches[0].clientY

    // handle: grabs at once, the page never gets this touch
    on(h, 'touchstart', (e) => { e.preventDefault(); begin(yOf(e)) }, { passive: false })
    on(h, 'touchmove', (e) => { e.preventDefault(); if (s.on) drag(yOf(e)) }, { passive: false })
    on(h, 'touchend', end)
    on(h, 'touchcancel', end)
    // the same for a mouse (desktop preview)
    on(h, 'mousedown', (e) => {
      e.preventDefault()
      begin(e.clientY)
      const mv = (ev) => drag(ev.clientY)
      const up = () => {
        window.removeEventListener('mousemove', mv)
        window.removeEventListener('mouseup', up)
        end()
      }
      window.addEventListener('mousemove', mv)
      window.addEventListener('mouseup', up)
    })

    // body: scrolls normally; holding still for a moment lifts it
    on(b, 'touchstart', (e) => {
      if (e.target.closest('button')) return
      s.sx = e.touches[0].clientX
      s.sy = e.touches[0].clientY
      clearTimeout(s.timer)
      s.timer = setTimeout(() => begin(s.sy), 280)
    }, { passive: true })
    on(b, 'touchmove', (e) => {
      const t = e.touches[0]
      if (s.on) {
        if (e.cancelable) e.preventDefault()
        drag(t.clientY)
      } else if (Math.hypot(t.clientX - s.sx, t.clientY - s.sy) > 8) {
        clearTimeout(s.timer)
      } else {
        s.sy = t.clientY
      }
    }, { passive: false })
    on(b, 'touchend', end)
    on(b, 'touchcancel', end)
    return () => {
      cleanups.forEach((fn) => fn())
      clearTimeout(s.timer)
      cancelAnimationFrame(s.raf)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={row} data-row={id} className="relative select-none rounded-3xl" style={{ WebkitTouchCallout: 'none' }}>
      <div
        ref={body}
        onContextMenu={(e) => e.preventDefault()}
        style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
        className={`relative px-2 pt-2 transition-transform duration-150 ${lifted ? 'scale-[1.02]' : ''} ${half ? 'w-[calc(50%-0.375rem)]' : ''}`}
      >
        <div className="pointer-events-none">
          <Component id={id} data={data} size={size} width={1} hasTasks={hasTasks} />
        </div>
        <button
          type="button"
          aria-label={`${name} entfernen`}
          onClick={() => onRemove(id)}
          className="absolute left-0 top-0 flex h-8 w-8 items-center justify-center rounded-full bg-[#ff4d6a] text-lg font-bold leading-none text-white shadow-lg"
        >
          −
        </button>
        {/* the handle drags at once; anywhere else a short hold lifts the widget, a swipe scrolls the page */}
        <button
          ref={handle}
          type="button"
          aria-label={`${name} verschieben`}
          onKeyDown={(e) => {
            const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
            if (!step) return
            e.preventDefault()
            onMove(id, step)
          }}
          className="absolute right-0 top-0 flex h-11 w-14 cursor-grab touch-none items-center justify-center rounded-full bg-[var(--color-surface-2)] text-lg text-[var(--color-ink-dim)] shadow-lg ring-1 ring-white/10"
        >
          ⠿
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
      {sizes && (
        <div role="group" aria-label={`Größe von ${name}`} className="flex w-fit gap-1 rounded-full bg-[var(--color-surface-2)] p-1">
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
      {isConfigurable(id) && (
        <button type="button" onClick={() => onConfigure?.(id)} className="flex min-h-10 items-center gap-2 rounded-full bg-[var(--color-surface-2)] px-4 text-xs font-bold text-[var(--color-ink-dim)]">
          <GearIcon />
          Einstellen
        </button>
      )}
      </div>
    </div>
  )
}
