import { useMemo, useState } from 'react'
import { AuthContext } from './AuthContext'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    if (!localStorage.getItem('exam-token')) return null
    return JSON.parse(localStorage.getItem('exam-user') || 'null')
  })
  const login = (nextUser, token) => {
    setUser(nextUser)
    localStorage.setItem('exam-user', JSON.stringify(nextUser))
    localStorage.setItem('exam-token', token)
  }
  const logout = () => {
    setUser(null)
    localStorage.removeItem('exam-user')
    localStorage.removeItem('exam-token')
  }
  const value = useMemo(() => ({ user, login, logout }), [user])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
