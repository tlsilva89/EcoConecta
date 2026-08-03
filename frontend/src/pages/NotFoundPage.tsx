import { Link } from 'react-router-dom'
import { FiArrowLeft, FiCompass } from 'react-icons/fi'
import { useAuth } from '@/core/shared/AuthContext'
import { getHomeRoute } from '@/core/shared/formatters'
import { Button } from '@/core/components/Button'

export function NotFoundPage() {
  const { user } = useAuth()
  const home = user ? getHomeRoute(user.role) : '/login'

  return (
    <div className="grid min-h-dvh place-items-center px-6 py-12 text-center">
      <div>
        <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-eco-50 text-eco-600 dark:bg-eco-950 dark:text-eco-400">
          <FiCompass className="size-8" aria-hidden />
        </div>

        <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Pagina nao encontrada
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          O endereco que voce tentou abrir nao existe ou foi movido.
        </p>

        <Link to={home} className="mt-6 inline-block">
          <Button icon={FiArrowLeft}>Voltar para o inicio</Button>
        </Link>
      </div>
    </div>
  )
}
