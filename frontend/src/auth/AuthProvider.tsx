import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { apiRequest, setUnauthorizedHandler } from '../api/client'
import type { LoginResponse } from '../api/types'
import { useToast } from '../toast/useToast'
import { AuthContext, type AuthContextValue } from './context'
import { readToken, writeToken } from './tokenStorage'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(readToken)
  const { showToast } = useToast()

  const storeToken = useCallback((value: string | null) => {
    writeToken(value)
    setToken(value)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      storeToken(null)
      showToast('Sesja wygasła. Zaloguj się ponownie.', 'warning')
    })
    return () => setUnauthorizedHandler(null)
  }, [storeToken, showToast])

  const login = useCallback(
    async (username: string, password: string) => {
      const result = await apiRequest<LoginResponse>('/api/auth/login', {
        method: 'POST',
        body: { username, password },
      })
      storeToken(result.accessToken)
      showToast('Zalogowano pomyślnie.', 'success')
    },
    [storeToken, showToast],
  )

  const logout = useCallback(async () => {
    const current = token
    storeToken(null)
    if (current) {
      await apiRequest('/api/auth/logout', { method: 'POST', token: current, handleUnauthorized: false }).catch(() => undefined)
    }
    showToast('Wylogowano.', 'success')
  }, [token, storeToken, showToast])

  const value = useMemo<AuthContextValue>(
    () => ({ token, isLoggedIn: token !== null, login, logout }),
    [token, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
