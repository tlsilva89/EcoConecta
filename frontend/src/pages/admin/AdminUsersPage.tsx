import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { FiSearch, FiShield, FiSlash, FiUserCheck, FiUsers } from 'react-icons/fi'
import type { PagedResult, User, UserRole } from '@/core/models'
import { userService } from '@/core/services/userService'
import { getErrorMessage } from '@/core/services/httpClient'
import { useAuth } from '@/core/shared/AuthContext'
import { cn, formatDate, roleLabels, vehicleLabels } from '@/core/shared/formatters'
import { PageHeader } from '@/core/components/PageHeader'
import { Button } from '@/core/components/Button'
import { Input } from '@/core/components/Input'
import { Avatar } from '@/core/components/Avatar'
import { Badge, EmptyState, Skeleton, StarRating } from '@/core/components/Feedback'
import { useConfirm } from '@/core/components/ConfirmDialog'

const roleFilters: { value: UserRole | ''; label: string }[] = [
  { value: '', label: 'Todos' },
  { value: 'Residente', label: 'Residentes' },
  { value: 'Coletor', label: 'Coletores' },
  { value: 'AdminVoluntario', label: 'Admins' },
]

/** RN-07: auditoria global de usuarios, exclusiva do Admin Voluntario. */
export function AdminUsersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [data, setData] = useState<PagedResult<User> | null>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<number | null>(null)

  const [role, setRole] = useState<UserRole | ''>('')
  const [term, setTerm] = useState('')
  const [page, setPage] = useState(1)

  // O painel linka para ?verificacao=pendente; respeitamos esse atalho.
  const [onlyUnverified, setOnlyUnverified] = useState(searchParams.get('verificacao') === 'pendente')

  const { user: currentUser } = useAuth()
  const confirm = useConfirm()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setData(
        await userService.list({
          role: onlyUnverified ? 'Coletor' : role || undefined,
          term: term || undefined,
          verified: onlyUnverified ? false : undefined,
          page,
          pageSize: 12,
        }),
      )
    } catch (error) {
      toast.error(getErrorMessage(error, 'Nao foi possivel carregar os usuarios.'))
    } finally {
      setLoading(false)
    }
  }, [role, term, page, onlyUnverified])

  useEffect(() => {
    const timer = setTimeout(() => void load(), term ? 400 : 0)
    return () => clearTimeout(timer)
  }, [load, term])

  const toggleVerification = async (target: User) => {
    const verifying = !target.isVerified

    const confirmed = await confirm({
      title: verifying ? `Verificar ${target.name}?` : `Remover a verificacao de ${target.name}?`,
      description: verifying
        ? 'Confirme que voce checou a foto, o documento e o veiculo informados. O selo passa a aparecer para os moradores.'
        : 'O selo sai do perfil e os moradores verao um aviso de cadastro nao verificado.',
      confirmLabel: verifying ? 'Verificar coletor' : 'Remover selo',
      tone: verifying ? 'default' : 'warning',
    })
    if (!confirmed) return

    setUpdating(target.id)
    try {
      await userService.setVerification(target.id, verifying)
      toast.success(verifying ? 'Coletor verificado.' : 'Verificacao removida.')
      await load()
    } catch (error) {
      toast.error(getErrorMessage(error, 'Nao foi possivel atualizar a verificacao.'))
    } finally {
      setUpdating(null)
    }
  }

  const toggleActive = async (target: User) => {
    const activating = !target.isActive

    const confirmed = await confirm({
      title: activating ? `Reativar ${target.name}?` : `Desativar ${target.name}?`,
      description: activating
        ? 'A pessoa volta a conseguir entrar na plataforma.'
        : 'A conta deixa de conseguir fazer login. As coletas ja registradas sao preservadas.',
      confirmLabel: activating ? 'Reativar conta' : 'Desativar conta',
      tone: activating ? 'default' : 'danger',
    })
    if (!confirmed) return

    setUpdating(target.id)
    try {
      await userService.setActive(target.id, activating)
      toast.success(activating ? 'Conta reativada.' : 'Conta desativada.')
      await load()
    } catch (error) {
      toast.error(getErrorMessage(error, 'Nao foi possivel atualizar a conta.'))
    } finally {
      setUpdating(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Usuarios"
        description="Consulta e verificacao dos cadastros da plataforma."
      />

      <div className="mb-6 space-y-4">
        <Input
          icon={FiSearch}
          placeholder="Buscar por nome, e-mail, bairro ou cidade..."
          value={term}
          onChange={(e) => {
            setTerm(e.target.value)
            setPage(1)
          }}
          aria-label="Buscar usuarios"
        />

        <div className="flex flex-wrap gap-2">
          {roleFilters.map((filter) => (
            <button
              key={filter.value || 'todos'}
              type="button"
              onClick={() => {
                setRole(filter.value)
                setOnlyUnverified(false)
                setSearchParams({})
                setPage(1)
              }}
              aria-pressed={!onlyUnverified && role === filter.value}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
                !onlyUnverified && role === filter.value
                  ? 'bg-eco-600 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-sand-200 hover:bg-sand-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700',
              )}
            >
              {filter.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              const next = !onlyUnverified
              setOnlyUnverified(next)
              setSearchParams(next ? { verificacao: 'pendente' } : {})
              setPage(1)
            }}
            aria-pressed={onlyUnverified}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
              onlyUnverified
                ? 'bg-amber-500 text-white'
                : 'bg-white text-amber-700 ring-1 ring-amber-200 hover:bg-amber-50 dark:bg-slate-900 dark:text-amber-400 dark:ring-amber-900',
            )}
          >
            <FiShield className="size-3.5" aria-hidden />
            Aguardando verificacao
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={FiUsers}
          title="Nenhum usuario encontrado"
          description="Ajuste a busca ou os filtros para ver outros cadastros."
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
            {data.totalItems} {data.totalItems === 1 ? 'usuario' : 'usuarios'}
          </p>

          <ul className="space-y-3">
            {data.items.map((person) => (
              <li key={person.id} className="card">
                <div className="flex flex-wrap items-start gap-4">
                  <Avatar name={person.name} photoUrl={person.photoUrl} size="lg" verified={person.isVerified} />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-slate-900 dark:text-white">{person.name}</h2>
                      <Badge tone={person.role === 'Coletor' ? 'eco' : person.role === 'Residente' ? 'blue' : 'purple'}>
                        {roleLabels[person.role]}
                      </Badge>
                      {!person.isActive && <Badge tone="red">Desativado</Badge>}
                      {person.role === 'Coletor' && !person.isVerified && (
                        <Badge tone="amber">Aguardando verificacao</Badge>
                      )}
                    </div>

                    <p className="mt-1 truncate text-sm text-slate-600 dark:text-slate-400">{person.email}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {person.address.neighborhood}, {person.address.city}
                      {person.address.state ? `/${person.address.state}` : ''} · desde {formatDate(person.createdAt)}
                    </p>

                    {person.role === 'Coletor' && (
                      <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        {person.vehicleType && (
                          <div className="flex gap-1">
                            <dt>Veiculo:</dt>
                            <dd className="font-medium text-slate-700 dark:text-slate-300">
                              {vehicleLabels[person.vehicleType] ?? person.vehicleType}
                            </dd>
                          </div>
                        )}
                        {person.vehiclePlate && (
                          <div className="flex gap-1">
                            <dt>Placa:</dt>
                            <dd className="font-mono font-bold text-slate-700 dark:text-slate-300">
                              {person.vehiclePlate}
                            </dd>
                          </div>
                        )}
                        {person.documentNumber && (
                          <div className="flex gap-1">
                            <dt>Documento:</dt>
                            <dd className="font-mono text-slate-700 dark:text-slate-300">{person.documentNumber}</dd>
                          </div>
                        )}
                        {person.cooperativeName && (
                          <div className="flex gap-1">
                            <dt>Cooperativa:</dt>
                            <dd className="font-medium text-slate-700 dark:text-slate-300">
                              {person.cooperativeName}
                            </dd>
                          </div>
                        )}
                      </dl>
                    )}

                    {person.role === 'Coletor' && person.ratingCount > 0 && (
                      <div className="mt-2">
                        <StarRating value={person.ratingAverage} count={person.ratingCount} />
                      </div>
                    )}

                    {person.bio && (
                      <p className="mt-2 line-clamp-2 text-sm italic leading-relaxed text-slate-500 dark:text-slate-400">
                        "{person.bio}"
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col gap-2">
                    {person.role === 'Coletor' && (
                      <Button
                        size="sm"
                        variant={person.isVerified ? 'outline' : 'primary'}
                        icon={person.isVerified ? FiSlash : FiUserCheck}
                        loading={updating === person.id}
                        onClick={() => toggleVerification(person)}
                      >
                        {person.isVerified ? 'Remover selo' : 'Verificar'}
                      </Button>
                    )}

                    {person.id !== currentUser?.id && (
                      <Button
                        size="sm"
                        variant={person.isActive ? 'ghost' : 'secondary'}
                        loading={updating === person.id}
                        onClick={() => toggleActive(person)}
                      >
                        {person.isActive ? 'Desativar' : 'Reativar'}
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>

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
