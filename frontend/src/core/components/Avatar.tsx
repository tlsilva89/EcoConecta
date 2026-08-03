import { FiCheck, FiUser } from 'react-icons/fi'
import { cn } from '@/core/shared/formatters'

const sizes = {
  sm: 'size-8 text-xs',
  md: 'size-11 text-sm',
  lg: 'size-16 text-lg',
  xl: 'size-24 text-2xl',
}

/**
 * Foto do usuario com fallback nas iniciais. A foto e um requisito de confianca
 * levantado na pesquisa, entao o selo de verificado aparece junto do avatar.
 */
export function Avatar({
  name,
  photoUrl,
  size = 'md',
  verified = false,
  className,
}: {
  name: string
  photoUrl?: string | null
  size?: keyof typeof sizes
  verified?: boolean
  className?: string
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

  return (
    <div className={cn('relative shrink-0', className)}>
      {photoUrl ? (
        <img
          src={photoUrl}
          alt={`Foto de ${name}`}
          className={cn('rounded-full object-cover ring-2 ring-white dark:ring-slate-900', sizes[size])}
        />
      ) : (
        <div
          aria-hidden
          className={cn(
            'grid place-items-center rounded-full bg-eco-100 font-bold text-eco-700 ring-2 ring-white',
            'dark:bg-eco-900 dark:text-eco-200 dark:ring-slate-900',
            sizes[size],
          )}
        >
          {initials || <FiUser className="size-1/2" />}
        </div>
      )}

      {verified && (
        <span
          title="Coletor verificado pela equipe EcoConecta"
          className="absolute -bottom-0.5 -right-0.5 grid size-4 place-items-center rounded-full bg-eco-600 text-white ring-2 ring-white dark:ring-slate-900"
        >
          <FiCheck className="size-2.5" aria-hidden />
          <span className="sr-only">Verificado</span>
        </span>
      )}
    </div>
  )
}
