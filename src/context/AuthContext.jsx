import { createContext, useContext, useEffect, useState } from 'react'
import { auth, db } from '../firebase'
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth'
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore'

const AuthContext = createContext()
export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [userData, setUserData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser)
        const docRef = doc(db, 'users', firebaseUser.uid)
        const docSnap = await getDoc(docRef)
        if (docSnap.exists()) setUserData(docSnap.data())
      } else {
        setUser(null)
        setUserData(null)
      }
      setLoading(false)
    })
    return unsub
  }, [])

  const register = async (email, password, username) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    await setDoc(doc(db, 'users', cred.user.uid), {
      username,
      email,
      bakiye: 100, // Başlangıç bakiyesi
      createdAt: new Date()
    })
  }

  const login = (email, password) =>
    signInWithEmailAndPassword(auth, email, password)

  const logout = () => signOut(auth)

  const bakiyeGuncelle = async (yeniBakiye) => {
    if (!user) return
    await updateDoc(doc(db, 'users', user.uid), { bakiye: yeniBakiye })
    setUserData(prev => ({ ...prev, bakiye: yeniBakiye }))
  }

  return (
    <AuthContext.Provider value={{ user, userData, loading, register, login, logout, bakiyeGuncelle }}>
      {!loading && children}
    </AuthContext.Provider>
  )
}