import { deleteUser, EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup } from 'firebase/auth'
import { collection, deleteDoc, doc, getDocs } from 'firebase/firestore'
import { db } from './firebase'
import { leaveBubble } from './bubble'

const SUBCOLLECTIONS = ['schedule', 'breaks', 'devices', 'bubbleState', 'homework', 'tests', 'notes', 'projects', 'grades']

// Google-only accounts have no password; they confirm through the Google popup instead.
export const usesPassword = (user) => !!user?.providerData.some((p) => p.providerId === 'password')

export async function deleteAccountAndData(user, password, { onConfirmed, beforeAuthDelete } = {}) {
  // Nothing may be awaited before the popup, or the browser blocks it.
  if (usesPassword(user)) {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password))
  } else {
    await reauthenticateWithPopup(user, new GoogleAuthProvider())
  }
  onConfirmed?.()

  try {
    await leaveBubble(user)
  } catch {
    // bubble cleanup must never block deleting the account itself
  }

  for (const name of SUBCOLLECTIONS) {
    const snap = await getDocs(collection(db, 'users', user.uid, name))
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)))
  }

  await deleteDoc(doc(db, 'users', user.uid))
  await beforeAuthDelete?.()
  await deleteUser(user)
}
