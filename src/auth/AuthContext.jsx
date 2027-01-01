import { useEffect, useMemo, useState } from 'react'
import { api, clearSession, getSavedUser, getToken, saveSession } from '../lib/api'
import { AuthContext } from './authContextValue'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getSavedUser)
  const [loading, setLoading] = useState(Boolean(getToken()))

  useEffect(() => {
    if (!getToken()) return
    api('/auth/me')
      .then(({ user: currentUser }) => {
        setUser(currentUser)
        saveSession({ token: getToken(), user: currentUser })
      })
      .catch(() => {
        clearSession()
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  const authenticate = async (path, credentials) => {
    const session = await api(path, { method: 'POST', body: credentials })
    saveSession(session)
    setUser(session.user)
    return session.user
  }
  const value = useMemo(() => ({
    user,
    loading,
    login: (credentials) => authenticate('/auth/login', credentials),
    signup: (credentials) => authenticate('/auth/signup', credentials),
    logout: () => { clearSession(); setUser(null) },
    setUser: (nextUser) => {
      setUser(nextUser)
      if (getToken()) saveSession({ token: getToken(), user: nextUser })
    },
  }), [user, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
