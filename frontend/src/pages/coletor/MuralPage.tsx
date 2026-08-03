import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { FiFilter, FiMapPin, FiSearch, FiTruck } from 'react-icons/fi'
import type { Coleta, Material, PagedResult } from '@/core/models'
import { coletaService } from '@/core/services/coletaService'
import { getErrorMessage } from '@/core/services/httpClient'
import { useAuth } from '@/core/shared/AuthContext'
import { cn } from '@/core/shared/formatters'
import { getMaterialIcon } from '@/core/shared/materialIcons'
import { PageHeader } from '@/core/components/PageHeader'
import { Button } from '@/core/components/Button'
import { Input } from '@/core/components/Input'
import { ColetaCard } from '@/core/components/ColetaCard'
import { EmptyState, Skeleton } from '@/core/components/Feedback'
import { useConfirm } from '@/core/components/ConfirmDialog'

/**
 * Mural de oportunidades (RN-06): apenas coletas Pendentes e sem dono.
 * Por padrao filtra pela cidade do coletor — mostrar a base inteira nao ajuda
 * quem trabalha a pe ou de carroca.
 */
export function MuralPage() {
  const [data, setData] = useState<PagedResult<Coleta> | null>(null)
  const [materials, setMaterials] = useState<Material[]>([])
  const [loading, setLoading] = useState(true)
  const [accepting, setAccepting] = useState<number | null>(null)

  const [onlyMyCity, setOnlyMyCity] = useState(true)
  const [materialId, setMaterialId] = useState<number | undefined>()
  const [term, setTerm] = useState('')
  const [page, setPage] = useState(1)

  const { user } = useAuth()
  const confirm = useConfirm()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setData(
        await coletaService.listMural({
          city: onlyMyCity ? user?.address.city : undefined,
          materialId,
          term: term || undefined,
          page,
          pageSize: 12,
        }),
      )
    } catch (error) {
      toast.error(getErrorMessage(error, 'Nao foi possivel carregar o mural.'))
    } finally {
      setLoading(false)
    }
  }, [onlyMyCity, materialId, term, page, user?.address.city])

  useEffect(() => {
    coletaService.listMaterials().then(setMaterials).catch(() => setMaterials([]))
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => void load(), term ? 400 : 0)
    return () => clearTimeout(timer)
  }, [load, term])

  const handleAccept = async (coleta: Coleta) => {
    const confirmed = await confirm({
      title: `Aceitar a coleta ${coleta.publicCode}?`,
      description: `Retirada em ${coleta.pickupAddress.neighborhood}, ${coleta.pickupAddress.city}. Ao aceitar, a coleta sai do mural dos outros coletores.`,
      confirmLabel: 'Aceitar coleta',
    })
    if (!confirmed) return

    setAccepting(coleta.id)
    try {
      await coletaService.accept(coleta.id)
      toast.success('Coleta aceita! Confira os detalhes em "Minhas rotas".')
      await load()
    } catch (error) {
      // RN-09: outro coletor pode ter aceitado no mesmo instante.
      toast.error(getErrorMessage(error, 'Nao foi possivel aceitar a coleta.'))
      await load()
    } finally {
      setAccepting(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Mural de coletas"
        description="Solicitacoes abertas esperando um coletor. Quem aceitar primeiro fica responsavel."
      />

      <div className="mb-6 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            icon={FiSearch}
            placeholder="Buscar por bairro, codigo ou observacao..."
            value={term}
            onChange={(e) => {
              setTerm(e.target.value)
              setPage(1)
            }}
            aria-label="Buscar coletas no mural"
          />

          <button
            type="button"
            onClick={() => {
              setOnlyMyCity((v) => !v)
              setPage(1)
            }}
            aria-pressed={onlyMyCity}
            className={cn(
              'flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition-colors',
              onlyMyCity
                ? 'bg-eco-600 text-white'
                : 'bg-white text-slate-600 ring-1 ring-sand-200 hover:bg-sand-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700',
            )}
          >
            <FiMapPin className="size-4" aria-hidden />
            {onlyMyCity ? `Somente ${user?.address.city}` : 'Todas as cidades'}
          </button>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por material">
          <button
            type="button"
            onClick={() => {
              setMaterialId(undefined)
              setPage(1)
            }}
            aria-pressed={materialId === undefined}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
              materialId === undefined
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'bg-white text-slate-600 ring-1 ring-sand-200 hover:bg-sand-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700',
            )}
          >
            <FiFilter className="size-3.5" aria-hidden />
            Todos
          </button>

          {materials.map((material) => {
            const Icon = getMaterialIcon(material.icon)
            const active = materialId === material.id

            return (
              <button
                key={material.id}
                type="button"
                onClick={() => {
                  setMaterialId(active ? undefined : material.id)
                  setPage(1)
                }}
                aria-pressed={active}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition-colors"
                style={
                  active
                    ? { backgroundColor: material.colorHex, color: '#fff', borderColor: material.colorHex }
                    : { backgroundColor: `${material.colorHex}14`, color: material.colorHex }
                }
              >
                <Icon className="size-3.5" aria-hidden />
                {material.name}
              </button>
            )
          })}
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
          icon={FiTruck}
          title="Nenhuma coleta disponivel agora"
          description={
            onlyMyCity
              ? `Nao ha solicitacoes pendentes em ${user?.address.city} neste momento. Tente ampliar para todas as cidades.`
              : 'Nao ha solicitacoes pendentes com os filtros atuais.'
          }
          action={
            onlyMyCity ? (
              <Button variant="outline" onClick={() => setOnlyMyCity(false)}>
                Ver todas as cidades
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
            {data.totalItems} {data.totalItems === 1 ? 'coleta disponivel' : 'coletas disponiveis'}
          </p>

          <div className="grid gap-4 md:grid-cols-2">
            {data.items.map((coleta) => (
              <ColetaCard
                key={coleta.id}
                coleta={coleta}
                showResidente
                action={
                  <Button
                    size="sm"
                    icon={FiTruck}
                    loading={accepting === coleta.id}
                    disabled={accepting !== null && accepting !== coleta.id}
                    onClick={() => handleAccept(coleta)}
                  >
                    Aceitar
                  </Button>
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
