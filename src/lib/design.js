import { useEffect, useSyncExternalStore } from 'react'

export const DESIGNS = [
  { id: 'klassik', name: 'Klassik' },
  { id: 'glut', name: 'Glut' },
  { id: 'graphit', name: 'Graphit' },
  { id: 'mitternacht', name: 'Mitternacht' },
  { id: 'lagune', name: 'Lagune' },
]

const KEY = 'design'
const isDesign = (id) => DESIGNS.some((d) => d.id === id)

export function applyDesign(id) {
  const design = isDesign(id) ? id : 'glut'
  document.documentElement.dataset.design = design
  try {
    localStorage.setItem(KEY, design)
  } catch {
    // private mode: the design simply comes from the profile next time
  }
}

// Called once before the first render so there is no flash of the wrong look.
export function applyStoredDesign() {
  let id = null
  try {
    id = localStorage.getItem(KEY)
  } catch {
    // ignore
  }
  document.documentElement.dataset.design = isDesign(id) ? id : 'glut'
}

// "Nur dieses Gerät": a design of its own, which wins over the one stored in the account.
const OWN = 'designOwn'
const listeners = new Set()
let own = null
try {
  own = isDesign(localStorage.getItem(OWN)) ? localStorage.getItem(OWN) : null
} catch {
  // private mode: no own design
}

export function setOwnDesign(id) {
  own = isDesign(id) ? id : null
  try {
    if (own) localStorage.setItem(OWN, own)
    else localStorage.removeItem(OWN)
  } catch {
    // private mode: only lasts until the app is closed
  }
  listeners.forEach((notify) => notify())
}

function subscribe(notify) {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

export const useOwnDesign = () => useSyncExternalStore(subscribe, () => own)

// `design` is the account's choice (undefined while it should not be applied yet).
export function useDesignSync(design) {
  const mine = useOwnDesign()
  useEffect(() => {
    if (design) applyDesign(mine || design)
  }, [design, mine])
}
