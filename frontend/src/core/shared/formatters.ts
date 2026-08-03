import type { ColetaStatus, ScheduledPeriod, UserRole, VolumeCategory } from '@/core/models'

/** Junta classes condicionais sem depender de biblioteca externa. */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}

// --- Mascaras de entrada ---

export function maskZipCode(value: string): string {
  const digits = onlyDigits(value).slice(0, 8)
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits
}

export function maskPhone(value: string): string {
  const digits = onlyDigits(value).slice(0, 11)
  if (digits.length <= 2) return digits
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

/** Aceita CPF (11 digitos) e CNPJ (14) — cooperativas se cadastram com CNPJ. */
export function maskDocument(value: string): string {
  const digits = onlyDigits(value).slice(0, 14)

  if (digits.length <= 11) {
    return digits
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
  }

  return digits
    .replace(/(\d{2})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2')
}

/** Placas antigas (ABC1234) e Mercosul (ABC1D23). */
export function maskPlate(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 7)
}

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '')
}

// --- Validacoes ---

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
}

export function isValidZipCode(value: string): boolean {
  return onlyDigits(value).length === 8
}

/** Valida CPF e CNPJ pelos digitos verificadores, nao apenas pelo tamanho. */
export function isValidDocument(value: string): boolean {
  const digits = onlyDigits(value)
  if (digits.length === 11) return isValidCpf(digits)
  if (digits.length === 14) return isValidCnpj(digits)
  return false
}

function isValidCpf(cpf: string): boolean {
  if (/^(\d)\1{10}$/.test(cpf)) return false

  const digit = (slice: number) => {
    let sum = 0
    for (let i = 0; i < slice; i += 1) sum += Number(cpf[i]) * (slice + 1 - i)
    const rest = (sum * 10) % 11
    return rest === 10 ? 0 : rest
  }

  return digit(9) === Number(cpf[9]) && digit(10) === Number(cpf[10])
}

function isValidCnpj(cnpj: string): boolean {
  if (/^(\d)\1{13}$/.test(cnpj)) return false

  const digit = (slice: number) => {
    const weights = slice === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    let sum = 0
    for (let i = 0; i < slice; i += 1) sum += Number(cnpj[i]) * weights[i]
    const rest = sum % 11
    return rest < 2 ? 0 : 11 - rest
  }

  return digit(12) === Number(cnpj[12]) && digit(13) === Number(cnpj[13])
}

export function isValidPlate(value: string): boolean {
  const plate = value.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return /^[A-Z]{3}\d{4}$/.test(plate) || /^[A-Z]{3}\d[A-Z]\d{2}$/.test(plate)
}

/**
 * Forca da senha em 4 niveis. Serve de orientacao visual; a regra dura
 * (minimo de 8 caracteres) e validada tambem no backend.
 */
export function getPasswordStrength(password: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  if (!password) return { score: 0, label: 'Digite uma senha' }

  let score = 0
  if (password.length >= 8) score += 1
  if (password.length >= 12) score += 1
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1

  const labels = ['Muito fraca', 'Fraca', 'Razoavel', 'Boa', 'Excelente']
  const clamped = Math.min(score, 4) as 0 | 1 | 2 | 3 | 4
  return { score: clamped, label: labels[clamped] }
}

// --- Formatacao de exibicao ---

export function formatDate(value: string | null | undefined): string {
  if (!value) return '-'
  const date = parseDate(value)
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '-'
  const date = parseDate(value)
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDateLong(value: string | null | undefined): string {
  if (!value) return '-'
  const date = parseDate(value)
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
}

/** "hoje", "amanha" ou a data — o painel fica muito mais legivel assim. */
export function formatRelativeDay(value: string | null | undefined): string {
  if (!value) return '-'

  const date = startOfDay(parseDate(value))
  const today = startOfDay(new Date())
  const diffDays = Math.round((date.getTime() - today.getTime()) / 86_400_000)

  if (diffDays === 0) return 'Hoje'
  if (diffDays === 1) return 'Amanha'
  if (diffDays === -1) return 'Ontem'
  if (diffDays > 1 && diffDays <= 6) {
    return date.toLocaleDateString('pt-BR', { weekday: 'long' })
  }
  return formatDate(value)
}

export function formatRelativeTime(value: string | null | undefined): string {
  if (!value) return '-'

  const diffMs = Date.now() - parseDate(value).getTime()
  const minutes = Math.floor(diffMs / 60_000)

  if (minutes < 1) return 'agora mesmo'
  if (minutes < 60) return `ha ${minutes} min`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `ha ${hours} h`

  const days = Math.floor(hours / 24)
  if (days < 30) return `ha ${days} d`

  return formatDate(value)
}

export function formatKg(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-'
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg`
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return '0'
  return value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
}

export function formatAddress(address: {
  street: string
  number: string
  complement?: string | null
  neighborhood: string
  city: string
}): string {
  const complement = address.complement ? `, ${address.complement}` : ''
  return `${address.street}, ${address.number}${complement} - ${address.neighborhood}, ${address.city}`
}

/**
 * Datas vindas da API chegam como "2026-08-04" (DateOnly) ou ISO completo.
 * Sem o horario explicito o JS interpreta a data pura como UTC e o dia
 * "volta" um no fuso do Brasil — por isso o sufixo T00:00:00.
 */
function parseDate(value: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value)
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

// --- Rotulos de dominio ---

export const statusLabels: Record<ColetaStatus, string> = {
  Pendente: 'Aguardando coletor',
  EmAndamento: 'Coletor a caminho',
  Concluida: 'Concluida',
  Cancelada: 'Cancelada',
}

export const statusShortLabels: Record<ColetaStatus, string> = {
  Pendente: 'Pendente',
  EmAndamento: 'Em andamento',
  Concluida: 'Concluida',
  Cancelada: 'Cancelada',
}

export const periodLabels: Record<ScheduledPeriod, string> = {
  Manha: 'Manha (8h - 12h)',
  Tarde: 'Tarde (12h - 18h)',
  Noite: 'Noite (18h - 21h)',
}

export const volumeLabels: Record<VolumeCategory, string> = {
  Pequeno: 'Pequeno (cabe numa sacola)',
  Medio: 'Medio (algumas caixas)',
  Grande: 'Grande (precisa de veiculo)',
}

export const roleLabels: Record<UserRole, string> = {
  Residente: 'Residente',
  Coletor: 'Coletor',
  AdminVoluntario: 'Admin Voluntario',
}

export const vehicleLabels: Record<string, string> = {
  APe: 'A pe / carrinho',
  Carroca: 'Carroca',
  Bicicleta: 'Bicicleta',
  Moto: 'Moto',
  Carro: 'Carro',
  Caminhonete: 'Caminhonete',
  Caminhao: 'Caminhao',
}

/** Rota inicial de cada perfil apos o login. */
export function getHomeRoute(role: UserRole): string {
  if (role === 'Coletor') return '/coletor'
  if (role === 'AdminVoluntario') return '/admin'
  return '/inicio'
}
