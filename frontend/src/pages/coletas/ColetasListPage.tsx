import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { FiInbox, FiPackage, FiPlusCircle, FiSearch } from 'react-icons/fi'
import type { Coleta, ColetaStatus, PagedResult } from '@/core/models'
import { coletaService } from '@/core/services/coletaService'
import { getErrorMessage } from '@/core/services/httpClient'
import { useAuth } from '@/core/shared/AuthContext'
import { cn, statusShortLabels } from '@/core/shared/formatters'
import { PageHeader } from '@/core/components/PageHeader'
import { Button } from '@/core/components/Button'
import { Input } from '@/core/components/Input'
import { ColetaCard } from '@/core/components/ColetaCard'
import { EmptyState, Skeleton } from '@/core/components/Feedback'

const filters: { value: ColetaStatus | ''; label: string }[] = [
  { value: '', label: 'Todas' },
  { value: 'Pendente', label: statusShortLabels.Pendente },
  { value: 'EmAndamento', label: statusShortLabels.EmAndamento },
  { value: 'Concluida', label: statusShortLabels.Concluida },
  { value: 'Cancelada', label: statusShortLabels.Cancelada },
]

const titles = {
  Residente: { title: 'Minhas coletas', description: 'Historico completo das suas solicitacoes de retirada.' },
  Coletor: { title: 'Minhas rotas', description: 'Coletas que voce aceitou e ja concluiu.' },
  AdminVoluntario: { title: 'Todas as coletas', description: 'Visao global da operacao para auditoria.' },
}

export function ColetasListPage() {
  const [data, setData] = useState<PagedResult<Coleta> | null>(null)
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState<ColetaStatus | ''>('')
  const [term, setTerm] = useState('')
  const [page, setPage] = useState(1)

  const { user } = useAuth()
  const copy = user ? titles[user.role] : titles.Residente

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setData(await coletaService.list({ status: status || undefined, term: term || undefined, page, pageSize: 12 }))
    } catch (error) {
      toast.error(getErrorMessage(error, 'Nao foi possivel carregar as coletas.'))
    } finally {
      setLoading(false)
    }
  }, [status, term, page])

  // Digitar filtra sozinho depois de uma pequena pausa, sem botao de busca.
  useEffect(() => {
    const timer = setTimeout(() => void load(), term ? 400 : 0)
    return () => clearTimeout(timer)
  }, [load, term])

  return (
    <>
      <PageHeader
        title={copy.title}
        description={copy.description}
        action={
          user?.role === 'Residente' ? (
            <Link to="/coletas/nova">
              <Button icon={FiPlusCircle}>Nova coleta</Button>
            </Link>
          ) : undefined
        }
      />

      <div className="mb-6 space-y-4">
        <Input
          icon={FiSearch}
          placeholder="Buscar por codigo, bairro ou observacao..."
          value={term}
          onChange={(e) => {
            setTerm(e.target.value)
            setPage(1)
          }}
          aria-label="Buscar coletas"
        />

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por status">
          {filters.map((filter) => (
            <button
              key={filter.value || 'todas'}
              type="button"
              onClick={() => {
                setStatus(filter.value)
                setPage(1)
              }}
              aria-pressed={status === filter.value}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
                status === filter.value
                  ? 'bg-eco-600 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-sand-200 hover:bg-sand-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800',
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={term || status ? FiSearch : FiInbox}
          title={term || status ? 'Nenhum resultado' : 'Nenhuma coleta ainda'}
          description={
            term || status
              ? 'Tente outro termo ou remova os filtros.'
              : user?.role === 'Coletor'
                ? 'Assim que voce aceitar uma coleta no mural, ela aparece aqui.'
                : 'Suas solicitacoes de coleta vao aparecer nesta lista.'
          }
          action={
            user?.role === 'Coletor' ? (
              <Link to="/mural">
                <Button icon={FiPackage}>Ver mural de coletas</Button>
              </Link>
            ) : user?.role === 'Residente' ? (
              <Link to="/coletas/nova">
                <Button icon={FiPlusCircle}>Agendar coleta</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {data.items.map((coleta) => (
              <ColetaCard
                key={coleta.id}
                coleta={coleta}
                showResidente={user?.role !== 'Residente'}
                action={
                  <Link to={`/coletas/${coleta.id}`}>
                    <Button variant="outline" size="sm">
                      Ver detalhes
                    </Button>
                  </Link>
                }
              />
            ))}
          </div>

          {data.totalPages > 1 && (
            <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Paginacao">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Anterior
              </Button>
              <span className="text-sm text-slate-600 dark:text-slate-400">
                Pagina {data.page} de {data.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Proxima
              </Button>
            </nav>
          )}
        </>
      )}
    </>
  )
}
