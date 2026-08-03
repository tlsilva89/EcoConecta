/** Tipagens compartilhadas — espelham os DTOs expostos pela API .NET. */

export type UserRole = 'AdminVoluntario' | 'Residente' | 'Coletor'

export type ColetaStatus = 'Pendente' | 'EmAndamento' | 'Concluida' | 'Cancelada'

export type VolumeCategory = 'Pequeno' | 'Medio' | 'Grande'

export type ScheduledPeriod = 'Manha' | 'Tarde' | 'Noite'

export type VehicleType =
  | 'APe'
  | 'Carroca'
  | 'Bicicleta'
  | 'Moto'
  | 'Carro'
  | 'Caminhonete'
  | 'Caminhao'

export interface Address {
  street: string
  number: string
  complement?: string | null
  neighborhood: string
  zipCode: string
  city: string
  state?: string | null
}

export interface User {
  id: number
  name: string
  email: string
  phone?: string | null
  role: UserRole
  address: Address
  secretQuestion: string
  photoUrl?: string | null
  documentNumber?: string | null
  vehicleType?: VehicleType | null
  vehiclePlate?: string | null
  cooperativeName?: string | null
  bio?: string | null
  isVerified: boolean
  ratingAverage: number
  ratingCount: number
  isActive: boolean
  createdAt: string
  lastLoginAt?: string | null
}

export interface UserSummary {
  id: number
  name: string
  phone?: string | null
  photoUrl?: string | null
  vehicleType?: VehicleType | null
  vehiclePlate?: string | null
  cooperativeName?: string | null
  isVerified: boolean
  ratingAverage: number
  ratingCount: number
}

export interface AuthResponse {
  token: string
  expiresAt: string
  user: User
}

export interface Material {
  id: number
  slug: string
  name: string
  description?: string | null
  icon: string
  colorHex: string
  isHighValue: boolean
}

export interface Rating {
  id: number
  score: number
  comment?: string | null
  createdAt: string
}

export interface Coleta {
  id: number
  publicCode: string
  status: ColetaStatus
  volumeCategory: VolumeCategory
  observations?: string | null
  scheduledDate: string
  scheduledPeriod: ScheduledPeriod
  cancelReason?: string | null
  collectedWeightKg?: number | null
  materials: Material[]
  pickupAddress: Address
  residente: UserSummary
  coletor?: UserSummary | null
  rating?: Rating | null
  createdAt: string
  acceptedAt?: string | null
  completedAt?: string | null
  cancelledAt?: string | null
}

export interface AppNotification {
  id: number
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'danger'
  link?: string | null
  coletaId?: number | null
  isRead: boolean
  createdAt: string
}

export interface PagedResult<T> {
  items: T[]
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

export interface MaterialStat {
  slug: string
  name: string
  colorHex: string
  icon: string
  total: number
}

export interface PeriodStat {
  period: string
  total: number
  concluidas: number
}

export interface RegionStat {
  neighborhood: string
  city: string
  total: number
}

export interface ResidenteDashboard {
  totalColetas: number
  pendentes: number
  emAndamento: number
  concluidas: number
  canceladas: number
  totalKgReciclado: number
  co2EvitadoKg: number
  proximasColetas: Coleta[]
  materiaisMaisDescartados: MaterialStat[]
}

export interface ColetorDashboard {
  oportunidadesAbertas: number
  minhasEmAndamento: number
  concluidasNoMes: number
  totalConcluidas: number
  totalKgColetado: number
  ratingAverage: number
  ratingCount: number
  agendaDeHoje: Coleta[]
}

export interface AdminDashboard {
  totalUsuarios: number
  totalResidentes: number
  totalColetores: number
  totalAdmins: number
  coletoresPendentesVerificacao: number
  totalColetas: number
  pendentes: number
  emAndamento: number
  concluidas: number
  canceladas: number
  totalKgReciclado: number
  co2EvitadoKg: number
  taxaConclusao: number
  tempoMedioAceiteHoras: number
  materiaisMaisDescartados: MaterialStat[]
  coletasPorMes: PeriodStat[]
  topBairros: RegionStat[]
}

// --- Payloads de requisicao ---

export interface RegisterPayload {
  name: string
  email: string
  phone?: string
  password: string
  confirmPassword: string
  role: UserRole
  address: Address
  secretQuestion: string
  secretAnswer: string
  photoUrl?: string
  documentNumber?: string
  vehicleType?: VehicleType | ''
  vehiclePlate?: string
  cooperativeName?: string
  bio?: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RecoverPasswordPayload {
  email: string
  secretQuestion: string
  secretAnswer: string
  newPassword: string
  confirmPassword: string
}

export interface UpdateProfilePayload {
  name: string
  phone?: string
  address: Address
  photoUrl?: string
  documentNumber?: string
  vehicleType?: VehicleType | ''
  vehiclePlate?: string
  cooperativeName?: string
  bio?: string
}

export interface CreateColetaPayload {
  materialIds: number[]
  volumeCategory: VolumeCategory
  observations?: string
  scheduledDate: string
  scheduledPeriod: ScheduledPeriod
  pickupAddress?: Address | null
}

export interface AuthOptions {
  secretQuestions: string[]
  roles: { value: UserRole; label: string; description: string }[]
  vehicleTypes: { value: VehicleType; label: string; requiresPlate: boolean }[]
}
