import { httpClient } from './httpClient'
import type { Coleta, CreateColetaPayload, Material, PagedResult } from '@/core/models'

export interface ColetaQuery {
  status?: string
  city?: string
  neighborhood?: string
  materialId?: number
  term?: string
  page?: number
  pageSize?: number
}

export const coletaService = {
  async listMaterials(): Promise<Material[]> {
    const { data } = await httpClient.get<Material[]>('/materiais')
    return data
  },

  /** Lista as coletas do usuario logado; o escopo por perfil e aplicado no backend. */
  async list(query: ColetaQuery = {}): Promise<PagedResult<Coleta>> {
    const { data } = await httpClient.get<PagedResult<Coleta>>('/coletas', { params: query })
    return data
  },

  /** Mural de oportunidades: apenas coletores acessam. */
  async listMural(query: ColetaQuery = {}): Promise<PagedResult<Coleta>> {
    const { data } = await httpClient.get<PagedResult<Coleta>>('/coletas/mural', { params: query })
    return data
  },

  async getById(id: number): Promise<Coleta> {
    const { data } = await httpClient.get<Coleta>(`/coletas/${id}`)
    return data
  },

  async create(payload: CreateColetaPayload): Promise<Coleta> {
    const { data } = await httpClient.post<Coleta>('/coletas', payload)
    return data
  },

  async accept(id: number): Promise<Coleta> {
    const { data } = await httpClient.post<Coleta>(`/coletas/${id}/aceitar`)
    return data
  },

  async complete(id: number, collectedWeightKg?: number): Promise<Coleta> {
    const { data } = await httpClient.post<Coleta>(`/coletas/${id}/concluir`, { collectedWeightKg })
    return data
  },

  async cancel(id: number, reason?: string): Promise<Coleta> {
    const { data } = await httpClient.post<Coleta>(`/coletas/${id}/cancelar`, { reason })
    return data
  },

  async rate(id: number, score: number, comment?: string): Promise<Coleta> {
    const { data } = await httpClient.post<Coleta>(`/coletas/${id}/avaliar`, { score, comment })
    return data
  },
}
