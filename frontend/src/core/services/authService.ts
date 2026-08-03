import { httpClient } from './httpClient'
import type {
  AuthOptions,
  AuthResponse,
  LoginPayload,
  RecoverPasswordPayload,
  RegisterPayload,
} from '@/core/models'

export const authService = {
  async getOptions(): Promise<AuthOptions> {
    const { data } = await httpClient.get<AuthOptions>('/auth/options')
    return data
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const { data } = await httpClient.post<AuthResponse>('/auth/register', payload)
    return data
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await httpClient.post<AuthResponse>('/auth/login', payload)
    return data
  },

  /** Passo 1 da recuperacao: descobre a pergunta secreta do e-mail. */
  async getSecretQuestion(email: string): Promise<{ email: string; secretQuestion: string }> {
    const { data } = await httpClient.post('/auth/secret-question', { email })
    return data
  },

  /** Passo 2: valida a resposta e grava a nova senha. */
  async recoverPassword(payload: RecoverPasswordPayload): Promise<void> {
    await httpClient.post('/auth/recover-password', payload)
  },

  async changePassword(payload: {
    currentPassword: string
    newPassword: string
    confirmPassword: string
  }): Promise<void> {
    await httpClient.post('/auth/change-password', payload)
  },
}
