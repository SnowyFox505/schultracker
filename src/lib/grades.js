import { useMemo } from 'react'
import { useAuth } from '../context/AuthContext'
import { useCollection } from './useCollection'

// Notensystem: 'note' = 1 bis 6 (kleiner ist besser), 'punkte' = 0 bis 15 (größer ist besser).
export const SYSTEMS = {
  note: { id: 'note', label: 'Noten (1 bis 6)', min: 1, max: 6, step: 0.1, best: 1, worst: 6 },
  punkte: { id: 'punkte', label: 'Punkte (0 bis 15)', min: 0, max: 15, step: 1, best: 15, worst: 0 },
}

// Arten einer Note mit Standard-Gewichtung (in den Einstellungen änderbar).
export const KINDS = [
  { id: 'schulaufgabe', label: 'Schulaufgabe', short: 'SA', weight: 2 },
  { id: 'test', label: 'Test / Ex', short: 'Ex', weight: 1 },
  { id: 'muendlich', label: 'Mündlich', short: 'Mdl', weight: 1 },
  { id: 'sonst', label: 'Sonstiges', short: '…', weight: 1 },
]

export const systemOf = (profile) => SYSTEMS[profile?.gradeSystem] || SYSTEMS.note

// Arten und ihre Gewichtung: eigene Liste des Nutzers, sonst die Standardarten (mit alten Einzelwerten).
export function kindsOf(profile) {
  const own = profile?.gradeKinds
  if (Array.isArray(own) && own.length) return own
  return KINDS.map((k) => {
    const legacy = profile?.gradeWeights?.[k.id]
    return { id: k.id, label: k.label, weight: typeof legacy === 'number' && legacy > 0 ? legacy : k.weight }
  })
}

export function defaultWeight(kind, profile) {
  return kindsOf(profile).find((k) => k.id === kind)?.weight ?? 1
}

// Name der Art einer Note; gelöschte Arten behalten den beim Eintragen gespeicherten Namen.
export const kindLabel = (g, profile) => kindsOf(profile).find((k) => k.id === g.kind)?.label || g.kindLabel || 'Sonstiges'

const pad = (n) => String(n).padStart(2, '0')
export const todayISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// Schuljahr beginnt im August: "2026" steht für 2026/27.
export function schoolYearOf(dateISO) {
  const [y, m] = (dateISO || todayISO()).split('-').map(Number)
  return m >= 8 ? y : y - 1
}
export const yearLabel = (y) => `${y}/${String(y + 1).slice(2)}`

// Halbjahr 1: August bis Januar, Halbjahr 2: Februar bis Juli.
export function termOf(dateISO) {
  const m = Number((dateISO || todayISO()).split('-')[1])
  return m >= 8 || m === 1 ? 1 : 2
}

// Jahr und Halbjahr einer Note: ausdrücklich gespeichert, sonst aus dem Datum.
export const gradeYear = (g) => g.year ?? schoolYearOf(g.date)
export const gradeTerm = (g) => g.term ?? termOf(g.date)

export function average(list) {
  let sum = 0
  let w = 0
  for (const g of list) {
    const weight = g.weight > 0 ? g.weight : 1
    sum += g.value * weight
    w += weight
  }
  return w > 0 ? sum / w : null
}

// Wort zum Durchschnitt, nur bei Noten (1 bis 6).
export function gradeWord(v, system) {
  if (v == null || system.id !== 'note') return ''
  const r = Math.round(v)
  return ['', 'sehr gut', 'gut', 'befriedigend', 'ausreichend', 'mangelhaft', 'ungenügend'][Math.min(6, Math.max(1, r))]
}

export const fmt =(v, system = SYSTEMS.note) =>
  v == null ? '–' : system.id === 'punkte' ? (Math.round(v * 10) / 10).toString().replace('.', ',') : v.toFixed(2).replace('.', ',')

// 0 (schlecht) bis 1 (sehr gut), unabhängig vom System.
export function quality(v, system = SYSTEMS.note) {
  if (v == null) return 0
  const q = (v - system.worst) / (system.best - system.worst)
  return Math.min(1, Math.max(0, q))
}

// Farbe passend zur Güte: grün, gelb, orange, rot.
export function qualityColor(v, system = SYSTEMS.note) {
  if (v == null) return 'var(--color-ink-faint)'
  const q = quality(v, system)
  const hue = Math.round(q * 135) // 0 rot … 135 grün
  return `hsl(${hue} 78% 60%)`
}

// Welche Note braucht man als Nächstes (Gewicht w), um auf den Zielschnitt zu kommen?
export function needed(list, target, weight) {
  let sum = 0
  let w = 0
  for (const g of list) {
    const gw = g.weight > 0 ? g.weight : 1
    sum += g.value * gw
    w += gw
  }
  return (target * (w + weight) - sum) / weight
}

export function useGrades() {
  const { profile } = useAuth()
  const coll = useCollection('grades', { order: 'date', direction: 'desc' })
  const system = systemOf(profile)
  const items = useMemo(() => coll.items.filter((g) => (g.system || 'note') === system.id), [coll.items, system.id])
  const hidden = coll.items.length - items.length
  return { ...coll, items, hidden, system }
}

// Gruppiert nach Fach und berechnet Schnitte für den gewählten Zeitraum ('1', '2' oder 'all').
export function summarize(items, subjects, year, scope) {
  const inScope = items.filter((g) => gradeYear(g) === year && (scope === 'all' || gradeTerm(g) === Number(scope)))
  const names = [...subjects.map((s) => s.name)]
  for (const g of inScope) if (!names.includes(g.subject)) names.push(g.subject)
  const rows = names
    .map((name) => {
      const list = inScope.filter((g) => g.subject === name)
      return { name, list, avg: average(list) }
    })
    .filter((r) => r.list.length > 0)
  const avgs = rows.map((r) => r.avg).filter((v) => v != null)
  const total = avgs.length ? avgs.reduce((a, b) => a + b, 0) / avgs.length : null
  return { rows, total, count: inScope.length }
}
