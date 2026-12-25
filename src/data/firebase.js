import { initializeApp } from 'firebase/app'
import {
  connectAuthEmulator, createUserWithEmailAndPassword, EmailAuthProvider, getAuth, onAuthStateChanged,
  reauthenticateWithCredential, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updatePassword,
} from 'firebase/auth'

// These values are public by design. The rules in database.rules.json protect the data.
export const app = initializeApp({
  apiKey: 'AIzaSyCjsXRdp0PQ-CbwcXna9OaHeKJXfI6kKsQ',
  authDomain: 'codealpha-taskmanager.firebaseapp.com',
  projectId: 'codealpha-taskmanager',
  appId: '1:189100281013:web:40d7ea8a414e7cb69c82fc',
  databaseURL: 'https://codealpha-taskmanager-default-rtdb.firebaseio.com',
})

const auth = getAuth(app)
if (import.meta.env.VITE_EMULATOR) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })

export const watchLogin = onChange => onAuthStateChanged(auth, onChange)
export const logIn = (email, password) => signInWithEmailAndPassword(auth, email, password)
export const createLogin = async (email, password) => (await createUserWithEmailAndPassword(auth, email, password)).user
export const logOut = () => signOut(auth)
export const sendReset = email => sendPasswordResetEmail(auth, email)

// Asks again if the person has clicked the link in the email
export const sendProof = () => sendEmailVerification(auth.currentUser)
export async function isProven() {
  await auth.currentUser.reload()
  await auth.currentUser.getIdToken(true)
  return auth.currentUser.emailVerified
}

export async function changePassword(current, next) {
  const user = auth.currentUser
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current))
  await updatePassword(user, next)
}

const MESSAGES = {
  'auth/invalid-credential': 'The email or password is wrong.',
  'auth/wrong-password': 'The email or password is wrong.',
  'auth/user-not-found': 'The email or password is wrong.',
  'auth/invalid-email': 'That email address is not complete.',
  'auth/email-already-in-use': 'There is already an account with this email. Log in instead.',
  'auth/weak-password': 'Use at least 8 characters.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes, then try again.',
  'auth/network-request-failed': 'There is no connection. Check your internet and try again.',
}
export const explain = error => MESSAGES[error?.code] ?? (/permission/i.test(`${error?.code}${error?.message}`)
  ? 'The portal does not accept this from your account. Ask an admin.'
  : 'Something went wrong. Try again in a moment.')
