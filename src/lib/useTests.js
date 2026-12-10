import { useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { useSharedList } from './useSharedList'

// Tests and Termine are removed this many days after their date.
export const KEEP_DAYS = 2

function isoDaysAgo(days) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

// Two separate per-user switches: shareTests (my tests go to the Bubble) and seeTests (I see the others').
// seeTests defaults to shareTests for accounts from before the split.
export function useTests() {
  const { profile } = useAuth()
  const list = useSharedList('tests', {
    order: 'date',
    shareEnabled: !!profile?.shareTests,
    viewEnabled: profile?.seeTests ?? !!profile?.shareTests,
  })

  // Clean up old entries when the app is opened (on by default, see Einstellungen). Own private ones
  // are deleted, shared ones are only hidden for this user (that is what remove() does).
  const autoDelete = !!profile && profile.autoDeleteTests !== false
  const { items, remove } = list
  useEffect(() => {
    if (!autoDelete) return
    const cutoff = isoDaysAgo(KEEP_DAYS)
    items.filter((t) => t.date && t.date <= cutoff).forEach((t) => remove(t))
  }, [autoDelete, items]) // eslint-disable-line react-hooks/exhaustive-deps

  return list
}
