import { Link } from 'react-router-dom'
import { FiRefreshCw } from 'react-icons/fi'
import { environment } from '@/core/config/environment'

/**
 * Marca da aplicacao. O simbolo vem do react-icons (arquivos .svg estaticos
 * sao proibidos pelas diretrizes do projeto).
 */
export function EcoLogo({ compact = false, to = '/' }: { compact?: boolean; to?: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5" aria-label={environment.APP_NAME}>
      <span className="grid size-9 place-items-center rounded-xl bg-eco-600 text-white shadow-sm">
        <FiRefreshCw className="size-5" aria-hidden />
      </span>

      <span className="leading-tight">
        <span className="block text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
          Eco<span className="text-eco-600">Conecta</span>
        </span>
        {!compact && (
          <span className="block text-[11px] text-slate-500 dark:text-slate-400">{environment.APP_TAGLINE}</span>
        )}
      </span>
    </Link>
  )
}
