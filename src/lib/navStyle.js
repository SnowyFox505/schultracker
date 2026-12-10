import { useSyncExternalStore } from 'react'

// Where the navigation sits on wide screens: 'side' (default) or 'bottom' (the phone's glass bar).
// Stored per device, because the choice belongs to the screen in front of you. Phones always use the bar.
const KEY = 'navStyle'
const listeners = new Set()

function read() {
  try {
    return localStorage.getItem(KEY) === 'bottom' ? 'bottom' : 'side'
  } catch {
    return 'side'
  }
}

let current = read()
// the "desk" CSS variant (index.css) looks at this attribute
const apply = () => (document.documentElement.dataset.nav = current)
apply()

export function setNavStyle(style) {
  current = style === 'bottom' ? 'bottom' : 'side'
  apply()
  try {
    localStorage.setItem(KEY, current)
  } catch {
    // private mode: only lasts until the app is closed
  }
  listeners.forEach((notify) => notify())
}

function subscribe(notify) {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

export const useNavStyle = () => useSyncExternalStore(subscribe, () => current)
