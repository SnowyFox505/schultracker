import { useSyncExternalStore } from 'react'

// Home layout on wide screens, stored per device (a 27" screen and an iPad want different ones).
// preset: 'new' | 'original' | 'custom'. A layout is { cols: 2 | 3, items: [{ id, x, w, size }] };
// the order of the items is the order in which they are stacked into their columns.
const KEY = 'homeLayout'
export const SIZES = ['s', 'm', 'l']
// space between widgets, in pixels
export const GAP = 14

const item = (id, x, size = 'm') => ({ id, x, w: 1, size })

export const PRESETS = {
  new: {
    cols: 3,
    items: [
      item('hero', 0),
      item('stats', 0),
      item('quick', 0),
      item('tasks', 0),
      item('upcoming', 1),
      item('week', 1),
      item('timeline', 2),
      item('projects', 2),
    ],
  },
  original: { cols: 2, items: [item('hero', 0), item('stats', 0), item('upcoming', 1)] },
}

const copy = (layout) => ({ cols: layout.cols, items: layout.items.map((i) => ({ ...i })) })

// Whatever is stored may be old or hand-edited; keep only what makes sense.
function clean(layout) {
  if (!layout || !Array.isArray(layout.items)) return null
  const seen = new Set()
  const items = layout.items
    .filter((i) => i && typeof i.id === 'string' && !seen.has(i.id) && seen.add(i.id))
    .map((i) => ({
      id: i.id,
      x: [0, 1, 2].includes(i.x) ? i.x : 0,
      w: [1, 2, 3].includes(i.w) ? i.w : 1,
      size: SIZES.includes(i.size) ? i.size : 'm',
    }))
  return { cols: layout.cols === 2 ? 2 : 3, items }
}

function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    const custom = clean(saved?.custom)
    const preset = ['new', 'original', 'custom'].includes(saved?.preset) ? saved.preset : 'original'
    return { preset: preset === 'custom' && !custom ? 'original' : preset, custom }
  } catch {
    return { preset: 'original', custom: null }
  }
}

let current = read()
const listeners = new Set()

function write(next) {
  current = next
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // private mode: only lasts until the app is closed
  }
  listeners.forEach((notify) => notify())
}

// Choosing "custom" for the first time starts from whatever was selected before.
export function setPreset(preset) {
  const custom = preset === 'custom' && !current.custom ? copy(PRESETS[current.preset] || PRESETS.new) : current.custom
  write({ preset, custom })
}

export const setCustom = (custom) => write({ preset: 'custom', custom })
export const startFrom = (preset) => setCustom(copy(PRESETS[preset]))

function subscribe(notify) {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

export const useHomeLayout = () => useSyncExternalStore(subscribe, () => current)

// ---- phone -------------------------------------------------------------------
// Phones have one column: just a list of widget ids, 'original' until the user picks their own.
const PHONE_KEY = 'homeLayoutPhone'
const PHONE_START = ['hero', 'stats', 'upcoming', 'projects']

function readPhone() {
  try {
    const saved = JSON.parse(localStorage.getItem(PHONE_KEY))
    const items = Array.isArray(saved?.items) ? [...new Set(saved.items.filter((id) => typeof id === 'string'))] : PHONE_START
    const sizes = Object.fromEntries(Object.entries(saved?.sizes || {}).filter(([, v]) => SIZES.includes(v)))
    return { preset: saved?.preset === 'custom' ? 'custom' : 'original', items, sizes }
  } catch {
    return { preset: 'original', items: PHONE_START, sizes: {} }
  }
}

let phone = readPhone()
const phoneListeners = new Set()

function writePhone(next) {
  phone = next
  try {
    localStorage.setItem(PHONE_KEY, JSON.stringify(phone))
  } catch {
    // private mode: only lasts until the app is closed
  }
  phoneListeners.forEach((notify) => notify())
}

export const setPhonePreset = (preset) => writePhone({ ...phone, preset })
export const setPhoneItems = (items) => writePhone({ ...phone, preset: 'custom', items })
export const setPhoneSize = (id, size) => writePhone({ ...phone, sizes: { ...phone.sizes, [id]: size } })

function subscribePhone(notify) {
  phoneListeners.add(notify)
  return () => phoneListeners.delete(notify)
}

export const usePhoneLayout = () => useSyncExternalStore(subscribePhone, () => phone)

// ---- widget settings -----------------------------------------------------------
// Some widgets can be added several times ("Schnitt Mathe", "Schnitt Englisch"). Their id is
// "base:xxxxx"; their settings live here per device, next to the layouts, keyed by that id.
const CONFIG_KEY = 'homeWidgetConfig'
export const baseId = (id) => String(id).split(':')[0]
export const newInstanceId = (base) => `${base}:${Math.random().toString(36).slice(2, 7)}`

function readConfigs() {
  try {
    const saved = JSON.parse(localStorage.getItem(CONFIG_KEY))
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  } catch {
    return {}
  }
}

let configs = readConfigs()
const configListeners = new Set()

export function setWidgetConfig(id, values) {
  configs = { ...configs, [id]: { ...configs[id], ...values } }
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(configs))
  } catch {
    // private mode: only lasts until the app is closed
  }
  configListeners.forEach((notify) => notify())
}

function subscribeConfigs(notify) {
  configListeners.add(notify)
  return () => configListeners.delete(notify)
}

export const useWidgetConfigs = () => useSyncExternalStore(subscribeConfigs, () => configs)

// ---- geometry ----------------------------------------------------------------

export const columnsFor = (width, wanted) => Math.min(wanted, width >= 1000 ? 3 : width >= 600 ? 2 : 1)

// Where an item sits when `cols` columns are available; third-column items move under the first.
export function placeIn(it, cols) {
  const w = Math.min(it.w, cols)
  const x = it.x < cols ? Math.min(it.x, cols - w) : 0
  return { x, w }
}

// Stacks the items: each one goes right below whatever already occupies its columns.
export function arrange(items, cols, heights, gap) {
  const bottoms = Array(cols).fill(0)
  const pos = {}
  for (const it of items) {
    const { x, w } = placeIn(it, cols)
    const y = Math.max(...bottoms.slice(x, x + w))
    pos[it.id] = { x, w, y }
    for (let c = x; c < x + w; c++) bottoms[c] = y + (heights[it.id] || 0) + gap
  }
  return { pos, bottoms, height: Math.max(0, Math.max(...bottoms) - gap) }
}

// The item order after dragging `id` to column `x` with its top edge at `top` (pixels).
export function moveItem(items, id, x, top, cols, heights, gap) {
  const moved = items.find((i) => i.id === id)
  if (!moved) return items
  const others = items.filter((i) => i.id !== id)
  const { pos } = arrange(others, cols, heights, gap)
  const { w } = placeIn(moved, cols)
  const overlaps = (i) => pos[i.id].x < x + w && x < pos[i.id].x + pos[i.id].w
  let index = others.findIndex((i) => overlaps(i) && pos[i.id].y + (heights[i.id] || 0) / 2 > top)
  if (index === -1) {
    const last = others.reduce((found, i, n) => (overlaps(i) ? n : found), -1)
    index = last === -1 ? others.length : last + 1
  }
  // keep the stored column while the item stays where it is shown (narrow screens remap columns)
  const next = { ...moved, x: x === placeIn(moved, cols).x ? moved.x : x }
  return [...others.slice(0, index), next, ...others.slice(index)]
}
