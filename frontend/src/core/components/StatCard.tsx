import type { IconType } from 'react-icons'
import { cn } from '@/core/shared/formatters'

type Tone = 'eco' | 'amber' | 'blue' | 'slate' | 'purple'

const tones: Record<Tone, string> = {
  eco: 'bg-eco-50 text-eco-700 dark:bg-eco-950 dark:text-eco-300',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  blue: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  purple: 'bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'eco',
  className,
}: {
  label: string
  value: string | number
  hint?: string
  icon: IconType
  tone?: Tone
  className?: string
}) {
  return (
    <div className={cn('card flex items-start gap-4', className)}>
      <div className={cn('grid size-11 shrink-0 place-items-center rounded-xl', tones[tone])}>
        <Icon className="size-5" aria-hidden />
      </div>

      <div className="min-w-0">
        <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>
        {hint && <p className="mt-0.5 truncate text-xs text-slate-400 dark:text-slate-500">{hint}</p>}
      </div>
    </div>
  )
}

/**
 * Barra horizontal simples para rankings (materiais, bairros).
 * Nao usamos biblioteca de graficos: uma barra proporcional em CSS ja comunica
 * a ordem de grandeza e mantem o bundle pequeno.
 */
export function BarStat({
  label,
  value,
  max,
  color,
  suffix,
}: {
  label: string
  value: number
  max: number
  color?: string
  suffix?: string
}) {
  const percentage = max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 0

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="truncate text-sm text-slate-700 dark:text-slate-300">{label}</span>
        <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
          {value}
          {suffix}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{ width: `${percentage}%`, backgroundColor: color ?? 'var(--color-eco-500)' }}
        />
      </div>
    </div>
  )
}
