import { httpClient } from './httpClient'
import type {
  AdminDashboard,
  AppNotification,
  ColetorDashboard,
  PagedResult,
  ResidenteDashboard,
  UpdateProfilePayload,
  User,
} from '@/core/models'

export interface UserQuery {
  role?: string
  term?: string
  verified?: boolean
  page?: number
  pageSize?: number
}

export const userService = {
  async me(): Promise<User> {
    const { data } = await httpClient.get<User>('/users/me')
    return data
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<User> {
    const { data } = await httpClient.put<User>('/users/me', payload)
    return data
  },

  /** Auditoria do AdminVoluntario. */
  async list(query: UserQuery = {}): Promise<PagedResult<User>> {
    const { data } = await httpClient.get<PagedResult<User>>('/users', { params: query })
    return data
  },

  async setVerification(id: number, value: boolean): Promise<User> {
    const { data } = await httpClient.patch<User>(`/users/${id}/verificacao`, { value })
    return data
  },

  async setActive(id: number, value: boolean): Promise<User> {
    const { data } = await httpClient.patch<User>(`/users/${id}/ativacao`, { value })
    return data
  },
}

export const dashboardService = {
  async residente(): Promise<ResidenteDashboard> {
    const { data } = await httpClient.get<ResidenteDashboard>('/dashboard/residente')
    return data
  },

  async coletor(): Promise<ColetorDashboard> {
    const { data } = await httpClient.get<ColetorDashboard>('/dashboard/coletor')
    return data
  },

  async admin(): Promise<AdminDashboard> {
    const { data } = await httpClient.get<AdminDashboard>('/dashboard/admin')
    return data
  },
}

export const notificationService = {
  async list(onlyUnread = false): Promise<AppNotification[]> {
    const { data } = await httpClient.get<AppNotification[]>('/notificacoes', {
      params: { onlyUnread },
    })
    return data
  },

  async countUnread(): Promise<number> {
    const { data } = await httpClient.get<{ count: number }>('/notificacoes/nao-lidas')
    return data.count
  },

  async markAsRead(id?: number): Promise<void> {
    await httpClient.post('/notificacoes/marcar-lidas', null, { params: { id } })
  },
}
