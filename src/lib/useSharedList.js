import { useEffect, useMemo, useState } from 'react'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import { db } from './firebase'
import { useAuth } from '../context/AuthContext'

// A personal list (users/{uid}/{name}) plus the Bubble's shared list (bubbles/{id}/{name}), merged.
// `shareEnabled`: new entries go to the Bubble. `viewEnabled`: see the others' shared entries (own shared ones always show).
// Editing is shared; deleting (and checking off, if `withDone`) is per-user via users/{uid}/bubbleState.
export function useSharedList(name, { order, shareEnabled = true, viewEnabled = shareEnabled, withDone = false }) {
  const { user, profile } = useAuth()
  const bubbleId = profile?.bubbleId || null
  const sharing = !!bubbleId && shareEnabled
  const viewing = !!bubbleId && viewEnabled
  const listening = sharing || viewing
  const [personal, setPersonal] = useState([])
  const [shared, setShared] = useState([])
  const [states, setStates] = useState({})

  useEffect(() => {
    if (!user) return
    const q = query(collection(db, 'users', user.uid, name), orderBy(order, 'asc'))
    return onSnapshot(q, (snap) => setPersonal(snap.docs.map((d) => ({ id: d.id, ...d.data(), shared: false }))))
  }, [user, name, order])

  useEffect(() => {
    if (!user) return
    return onSnapshot(collection(db, 'users', user.uid, 'bubbleState'), (snap) => {
      const map = {}
      snap.docs.forEach((d) => {
        map[d.id] = d.data()
      })
      setStates(map)
    })
  }, [user])

  useEffect(() => {
    if (!user || !listening) return
    const q = query(collection(db, 'bubbles', bubbleId, name), orderBy(order, 'asc'))
    const unsub = onSnapshot(
      q,
      (snap) => setShared(snap.docs.map((d) => ({ id: d.id, ...d.data(), shared: true }))),
      () => setShared([])
    )
    return () => {
      unsub()
      setShared([])
    }
  }, [user, listening, bubbleId, name, order])

  const items = useMemo(() => {
    const visibleShared = listening
      ? shared
          .filter((h) => viewing || h.addedBy === user?.uid)
          .filter((h) => !states[h.id]?.hidden)
          .map((h) => (withDone ? { ...h, done: !!states[h.id]?.done } : h))
      : []
    return [...personal, ...visibleShared].sort((a, b) => (a[order] || '').localeCompare(b[order] || ''))
  }, [personal, shared, states, listening, viewing, user, order, withDone])

  function colFor(isShared) {
    return isShared ? collection(db, 'bubbles', bubbleId, name) : collection(db, 'users', user.uid, name)
  }

  function stateRef(item) {
    return doc(db, 'users', user.uid, 'bubbleState', item.id)
  }

  // `onlyMe`: keep the entry private although this list is shared with the Bubble.
  async function add(data, { onlyMe = false } = {}) {
    if (!user) return
    if (sharing && !onlyMe) {
      return addDoc(colFor(true), {
        ...data,
        addedBy: user.uid,
        addedByName: profile?.name || '',
        createdAt: serverTimestamp(),
      })
    }
    return addDoc(colFor(false), { ...data, ...(onlyMe && { onlyMe: true }), createdAt: serverTimestamp() })
  }

  async function update(item, data) {
    if (!user) return
    if (withDone && item.shared && Object.keys(data).length === 1 && 'done' in data) {
      return setDoc(stateRef(item), { done: data.done }, { merge: true })
    }
    return updateDoc(doc(colFor(item.shared), item.id), data)
  }

  // Saves `data` and moves the entry between the private and the Bubble list, keeping its id.
  // Only for own entries; checked-off stays checked off for this user.
  async function setOnlyMe(item, data, onlyMe) {
    if (!user || !bubbleId) return
    const { id, shared: _shared, done, addedBy: _by, addedByName: _name, onlyMe: _only, ...rest } = item
    const base = { ...rest, ...data, createdAt: item.createdAt ?? serverTimestamp() }
    const batch = writeBatch(db)
    if (onlyMe) {
      batch.set(doc(colFor(false), id), { ...base, onlyMe: true, ...(withDone && { done: !!done }) })
    } else {
      batch.set(doc(colFor(true), id), { ...base, ...(withDone && { done: false }), addedBy: user.uid, addedByName: profile?.name || '' })
      if (withDone) batch.set(stateRef(item), { done: !!done, hidden: false }, { merge: true })
    }
    batch.delete(doc(colFor(item.shared), id))
    return batch.commit()
  }

  async function remove(item) {
    if (!user) return
    if (item.shared) return setDoc(stateRef(item), { hidden: true }, { merge: true })
    return deleteDoc(doc(colFor(false), item.id))
  }

  // Undo for remove(): shared entries were only hidden, private ones are written back under the same id.
  async function restore(item) {
    if (!user) return
    if (item.shared) return setDoc(stateRef(item), { hidden: false }, { merge: true })
    const { id, shared: _shared, ...data } = item
    return setDoc(doc(colFor(false), id), { ...data, createdAt: data.createdAt ?? serverTimestamp() })
  }

  return { items, add, update, remove, restore, setOnlyMe, bubbleId }
}
