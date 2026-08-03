import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { environment } from '@/core/config/environment'
import type { AuthResponse, LoginPayload, RegisterPayload, User } from '@/core/models'
import { authService } from '@/core/services/authService'
import { registerSessionExpiredHandler } from '@/core/services/httpClient'
import { userService } from '@/core/services/userService'

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  loading: boolean
  login: (payload: LoginPayload) => Promise<User>
  register: (payload: RegisterPayload) => Promise<User>
  logout: () => void
  refreshUser: () => Promise<void>
  setUser: (user: User) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const { STORAGE_KEYS } = environment

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const clearSession = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.token)
    localStorage.removeItem(STORAGE_KEYS.user)
    setUserState(null)
  }, [])

  const persistSession = useCallback((response: AuthResponse) => {
    localStorage.setItem(STORAGE_KEYS.token, response.token)
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(response.user))
    setUserState(response.user)
  }, [])

  /**
   * Na abertura do app mostramos o usuario do cache para evitar tela branca e,
   * em paralelo, revalidamos com o servidor — se o token expirou, o interceptor
   * derruba a sessao.
   */
  useEffect(() => {
    const token = localStorage.getItem(STORAGE_KEYS.token)
    const cached = localStorage.getItem(STORAGE_KEYS.user)

    if (!token) {
      setLoading(false)
      return
    }

    if (cached) {
      try {
        setUserState(JSON.parse(cached) as User)
      } catch {
        localStorage.removeItem(STORAGE_KEYS.user)
      }
    }

    userService
      .me()
      .then((fresh) => {
        setUserState(fresh)
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(fresh))
      })
      .catch(() => clearSession())
      .finally(() => setLoading(false))
  }, [clearSession])

  // O httpClient avisa aqui quando o backend responde 401 em rota autenticada.
  useEffect(() => {
    registerSessionExpiredHandler(() => {
      clearSession()
      toast.error('Sua sessao expirou. Faca login novamente.')
    })
  }, [clearSession])

  const login = useCallback(
    async (payload: LoginPayload) => {
      const response = await authService.login(payload)
      persistSession(response)
      return response.user
    },
    [persistSession],
  )

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const response = await authService.register(payload)
      persistSession(response)
      return response.user
    },
    [persistSession],
  )

  const logout = useCallback(() => {
    clearSession()
    toast.success('Voce saiu da sua conta.')
  }, [clearSession])

  const refreshUser = useCallback(async () => {
    const fresh = await userService.me()
    setUserState(fresh)
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(fresh))
  }, [])

  const setUser = useCallback((next: User) => {
    setUserState(next)
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(next))
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      loading,
      login,
      register,
      logout,
      refreshUser,
      setUser,
    }),
    [user, loading, login, register, logout, refreshUser, setUser],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth(): AuthContextValue {
  const context = use(AuthContext)
  if (!context) throw new Error('useAuth precisa estar dentro de AuthProvider.')
  return context
}
