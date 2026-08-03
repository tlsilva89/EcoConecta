import axios, { AxiosError, type AxiosInstance } from 'axios'
import { environment } from '@/core/config/environment'

/**
 * Instancia unica do Axios. Toda a pasta /core/services consome esta base,
 * que por sua vez le a URL do backend em environment.ts (sem arquivos .env).
 */
export const httpClient: AxiosInstance = axios.create({
  baseURL: environment.API_BASE_URL,
  timeout: environment.REQUEST_TIMEOUT,
  headers: { 'Content-Type': 'application/json' },
})

/** Anexa o token JWT em toda requisicao autenticada. */
httpClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(environment.STORAGE_KEYS.token)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

type SessionExpiredHandler = () => void
let onSessionExpired: SessionExpiredHandler | null = null

/** O AuthProvider registra aqui como reagir a um 401 vindo do servidor. */
export function registerSessionExpiredHandler(handler: SessionExpiredHandler) {
  onSessionExpired = handler
}

httpClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // Um 401 em rota autenticada significa token expirado ou revogado.
    // O 401 do proprio login e tratado pela tela, sem derrubar a sessao.
    const isLoginAttempt = error.config?.url?.includes('/auth/login')
    if (error.response?.status === 401 && !isLoginAttempt) {
      onSessionExpired?.()
    }
    return Promise.reject(error)
  },
)

/**
 * Extrai uma mensagem legivel do erro. A API responde ProblemDetails
 * ({ detail }); quedas de rede nao tem corpo algum.
 */
export function getErrorMessage(error: unknown, fallback = 'Nao foi possivel completar a acao.'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { detail?: string; title?: string; message?: string } | undefined

    if (data?.detail) return data.detail
    if (data?.message) return data.message
    if (data?.title) return data.title

    if (error.code === 'ECONNABORTED') return 'A conexao demorou demais. Tente novamente.'
    if (!error.response) return 'Nao conseguimos falar com o servidor. Verifique sua conexao.'
  }

  if (error instanceof Error && error.message) return error.message
  return fallback
}
