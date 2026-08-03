import type { ReactNode } from 'react'
import type { IconType } from 'react-icons'
import { FiCheckCircle, FiClock, FiInbox, FiLoader, FiSlash, FiTruck } from 'react-icons/fi'
import type { ColetaStatus } from '@/core/models'
import { cn, statusShortLabels } from '@/core/shared/formatters'

// --- Selo de status da coleta ---

const statusStyles: Record<ColetaStatus, { className: string; icon: IconType }> = {
  Pendente: {
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    icon: FiClock,
  },
  EmAndamento: {
    className: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
    icon: FiTruck,
  },
  Concluida: {
    className: 'bg-eco-100 text-eco-800 dark:bg-eco-950 dark:text-eco-300',
    icon: FiCheckCircle,
  },
  Cancelada: {
    className: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
    icon: FiSlash,
  },
}

export function StatusBadge({ status, className }: { status: ColetaStatus; className?: string }) {
  const style = statusStyles[status]
  const Icon = style.icon

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
        style.className,
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {statusShortLabels[status]}
    </span>
  )
}

// --- Etiqueta generica ---

type BadgeTone = 'eco' | 'slate' | 'amber' | 'blue' | 'purple' | 'red'

const badgeTones: Record<BadgeTone, string> = {
  eco: 'bg-eco-100 text-eco-800 dark:bg-eco-950 dark:text-eco-300',
  slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  blue: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  purple: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300',
  red: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
}

export function Badge({
  tone = 'slate',
  icon: Icon,
  children,
  className,
}: {
  tone?: BadgeTone
  icon?: IconType
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
        badgeTones[tone],
        className,
      )}
    >
      {Icon && <Icon className="size-3.5 shrink-0" aria-hidden />}
      {children}
    </span>
  )
}

// --- Estados de carregamento e vazio ---

export function Spinner({ label = 'Carregando...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-slate-500 dark:text-slate-400">
      <FiLoader className="size-7 animate-spin text-eco-600" aria-hidden />
      <p className="text-sm">{label}</p>
      <span className="sr-only" role="status">{label}</span>
    </div>
  )
}

/** Placeholder animado com a forma do conteudo, evita "pulo" de layout. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800', className)} />
}

export function EmptyState({
  icon: Icon = FiInbox,
  title,
  description,
  action,
}: {
  icon?: IconType
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-sand-200 px-6 py-12 text-center dark:border-slate-800">
      <div className="mb-4 grid size-14 place-items-center rounded-full bg-eco-50 text-eco-600 dark:bg-eco-950 dark:text-eco-400">
        <Icon className="size-7" aria-hidden />
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

// --- Avaliacao em estrelas ---

export function StarRating({
  value,
  count,
  size = 'sm',
  showEmpty = true,
}: {
  value: number
  count?: number
  size?: 'sm' | 'md'
  showEmpty?: boolean
}) {
  if (!count && !showEmpty) return null

  const dimension = size === 'sm' ? 'size-3.5' : 'size-5'
  const rounded = Math.round(value)

  return (
    <span className="inline-flex items-center gap-1" title={`${value.toFixed(1)} de 5`}>
      <span className="flex" aria-hidden>
        {[1, 2, 3, 4, 5].map((star) => (
          <svg
            key={star}
            viewBox="0 0 20 20"
            className={cn(dimension, star <= rounded ? 'fill-amber-400' : 'fill-slate-200 dark:fill-slate-700')}
          >
            <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
          </svg>
        ))}
      </span>
      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
        {count === 0 ? 'sem avaliacoes' : `${value.toFixed(1)}${count !== undefined ? ` (${count})` : ''}`}
      </span>
    </span>
  )
}
