import { useEffect } from 'react'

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

export function useDesignSync(design) {
  useEffect(() => {
    if (design) applyDesign(design)
  }, [design])
}
