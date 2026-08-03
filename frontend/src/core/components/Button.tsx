import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import type { IconType } from 'react-icons'
import { FiLoader } from 'react-icons/fi'
import { cn } from '@/core/shared/formatters'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
type Size = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  icon?: IconType
  iconPosition?: 'left' | 'right'
  fullWidth?: boolean
  children?: ReactNode
  /** React 19 aceita ref como prop comum em componentes de funcao. */
  ref?: Ref<HTMLButtonElement>
}

const variants: Record<Variant, string> = {
  primary:
    'bg-eco-600 text-white shadow-sm hover:bg-eco-700 active:bg-eco-800 disabled:hover:bg-eco-600',
  secondary:
    'bg-eco-50 text-eco-800 hover:bg-eco-100 active:bg-eco-200 ' +
    'dark:bg-eco-950 dark:text-eco-200 dark:hover:bg-eco-900',
  outline:
    'border border-sand-200 bg-white text-slate-700 hover:bg-sand-50 ' +
    'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800',
  ghost:
    'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700 active:bg-red-800',
}

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-11 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  iconPosition = 'left',
  fullWidth = false,
  className,
  disabled,
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading

  return (
    <button
      {...rest}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center rounded-xl font-semibold',
        'transition-colors duration-150',
        'disabled:cursor-not-allowed disabled:opacity-60',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className,
      )}
    >
      {loading ? (
        <FiLoader className="size-4 animate-spin" aria-hidden />
      ) : (
        Icon && iconPosition === 'left' && <Icon className="size-4 shrink-0" aria-hidden />
      )}
      {children}
      {!loading && Icon && iconPosition === 'right' && <Icon className="size-4 shrink-0" aria-hidden />}
    </button>
  )
}
