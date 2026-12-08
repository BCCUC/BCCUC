import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import AuthContext from './AuthContextValue'
import { apiRequest } from '../services/api'

function AuthProvider({ children }) {
  const [member, setMember] = useState(null)
  const [accessToken, setAccessToken] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  const sessionCheckStarted = useRef(false)

  const login = useCallback(async (loginName, password) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ loginName, password }),
    })

    setAccessToken(data.accessToken)
    setMember(data.member)

    return data
  }, [])

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
      })
    } catch (error) {
      console.error('Logout request failed:', error.message)
    } finally {
      setAccessToken(null)
      setMember(null)
    }
  }, [])

  const refreshSession = useCallback(async () => {
    try {
      const data = await apiRequest('/auth/refresh', {
        method: 'POST',
      })

      setAccessToken(data.accessToken)
      setMember(data.member)
    } catch {
      setAccessToken(null)
      setMember(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (sessionCheckStarted.current) return

    sessionCheckStarted.current = true
    refreshSession()
  }, [refreshSession])

  const value = {
    member,
    accessToken,
    isAuthenticated: Boolean(accessToken && member),
    isLoading,
    login,
    logout,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export { AuthProvider }