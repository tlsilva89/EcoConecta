import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  FiArrowLeft,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiMapPin,
  FiMessageSquare,
  FiPhone,
  FiSlash,
  FiTruck,
  FiXCircle,
} from 'react-icons/fi'
import type { Coleta } from '@/core/models'
import { coletaService } from '@/core/services/coletaService'
import { getErrorMessage } from '@/core/services/httpClient'
import { useAuth } from '@/core/shared/AuthContext'
import {
  formatAddress,
  formatDateLong,
  formatDateTime,
  periodLabels,
  vehicleLabels,
  volumeLabels,
} from '@/core/shared/formatters'
import { Button } from '@/core/components/Button'
import { Input } from '@/core/components/Input'
import { Avatar } from '@/core/components/Avatar'
import { MaterialChips } from '@/core/components/ColetaCard'
import { Badge, Spinner, StarRating, StatusBadge } from '@/core/components/Feedback'
import { useConfirm } from '@/core/components/ConfirmDialog'
import { RatingForm } from './RatingForm'

export function ColetaDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [coleta, setColeta] = useState<Coleta | null>(null)
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(false)
  const [weight, setWeight] = useState('')

  const { user } = useAuth()
  const confirm = useConfirm()
  const navigate = useNavigate()

  const load = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      setColeta(await coletaService.getById(Number(id)))
    } catch (error) {
      toast.error(getErrorMessage(error, 'Nao foi possivel carregar a coleta.'))
      navigate('/coletas', { replace: true })
    } finally {
      setLoading(false)
    }
  }, [id, navigate])

  useEffect(() => {
    void load()
  }, [load])

  if (loading) return <Spinner label="Carregando coleta..." />
  if (!coleta || !user) return null

  const isOwner = coleta.residente.id === user.id
  const isAssignedColetor = coleta.coletor?.id === user.id
  const canAccept = user.role === 'Coletor' && coleta.status === 'Pendente'
  const canComplete = isAssignedColetor && coleta.status === 'EmAndamento'
  const canCancel = isOwner && coleta.status === 'Pendente'
  const canRate = isOwner && coleta.status === 'Concluida'

  const handleAccept = async () => {
    const confirmed = await confirm({
      title: `Aceitar a coleta ${coleta.publicCode}?`,
      description: `Voce se torna responsavel por retirar o material em ${formatAddress(coleta.pickupAddress)}, ${formatDateLong(coleta.scheduledDate)}, no periodo da ${coleta.scheduledPeriod.toLowerCase()}.`,
      confirmLabel: 'Aceitar coleta',
    })
    if (!confirmed) return

    setActing(true)
    try {
      setColeta(await coletaService.accept(coleta.id))
      toast.success('Coleta aceita! O morador ja foi avisado que voce esta a caminho.')
    } catch (error) {
      // 409 significa que outro coletor chegou primeiro (RN-09).
      toast.error(getErrorMessage(error, 'Nao foi possivel aceitar a coleta.'))
      void load()
    } finally {
      setActing(false)
    }
  }

  const handleComplete = async () => {
    const confirmed = await confirm({
      title: 'Confirmar que o material foi recolhido?',
      description: 'A coleta sera encerrada e o morador podera avaliar o seu atendimento.',
      confirmLabel: 'Marcar como concluida',
    })
    if (!confirmed) return

    setActing(true)
    try {
      const parsed = weight ? Number(weight.replace(',', '.')) : undefined
      setColeta(await coletaService.complete(coleta.id, Number.isFinite(parsed!) ? parsed : undefined))
      toast.success('Coleta concluida. Obrigado pelo seu trabalho!')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Nao foi possivel concluir a coleta.'))
    } finally {
      setActing(false)
    }
  }

  const handleCancel = async () => {
    const confirmed = await confirm({
      title: 'Cancelar esta coleta?',
      description: 'A solicitacao sai do mural dos coletores. Voce pode agendar outra quando quiser.',
      confirmLabel: 'Sim, cancelar',
      cancelLabel: 'Manter agendamento',
      tone: 'danger',
    })
    if (!confirmed) return

    setActing(true)
    try {
      setColeta(await coletaService.cancel(coleta.id, 'Cancelada pelo residente'))
      toast.success('Coleta cancelada.')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Nao foi possivel cancelar.'))
      void load()
    } finally {
      setActing(false)
    }
  }

  const timeline = [
    { label: 'Solicitacao criada', at: coleta.createdAt, icon: FiClock, done: true },
    { label: 'Coletor aceitou', at: coleta.acceptedAt, icon: FiTruck, done: Boolean(coleta.acceptedAt) },
    { label: 'Material recolhido', at: coleta.completedAt, icon: FiCheckCircle, done: Boolean(coleta.completedAt) },
  ]

  return (
    <>
      <Link
        to="/coletas"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-eco-700 dark:text-slate-400 dark:hover:text-eco-400"
      >
        <FiArrowLeft className="size-4" aria-hidden />
        Voltar para a lista
      </Link>

      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {coleta.publicCode}
            </h1>
            <StatusBadge status={coleta.status} />
          </div>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Criada em {formatDateTime(coleta.createdAt)}
          </p>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card">
            <h2 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Materiais</h2>
            <MaterialChips coleta={coleta} />

            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Volume
                </dt>
                <dd className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                  {volumeLabels[coleta.volumeCategory]}
                </dd>
              </div>

              {coleta.collectedWeightKg != null && (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Peso recolhido
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-eco-700 dark:text-eco-400">
                    {coleta.collectedWeightKg} kg
                  </dd>
                </div>
              )}
            </dl>

            {coleta.observations && (
              <div className="mt-6 rounded-xl bg-sand-100 p-4 dark:bg-slate-800">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <FiMessageSquare className="size-3.5" aria-hidden />
                  Observacoes do morador
                </p>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{coleta.observations}</p>
              </div>
            )}
          </section>

          <section className="card">
            <h2 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Retirada</h2>

            <dl className="space-y-4">
              <div className="flex gap-3">
                <FiMapPin className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Endereco
                  </dt>
                  <dd className="mt-0.5 text-sm text-slate-800 dark:text-slate-200">
                    {formatAddress(coleta.pickupAddress)}
                  </dd>
                  <dd className="text-sm text-slate-500 dark:text-slate-400">CEP {coleta.pickupAddress.zipCode}</dd>
                </div>
              </div>

              <div className="flex gap-3">
                <FiCalendar className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Data e periodo
                  </dt>
                  <dd className="mt-0.5 text-sm text-slate-800 dark:text-slate-200">
                    {formatDateLong(coleta.scheduledDate)} · {periodLabels[coleta.scheduledPeriod]}
                  </dd>
                </div>
              </div>
            </dl>
          </section>

          {/* Linha do tempo da maquina de estados */}
          <section className="card">
            <h2 className="mb-5 text-base font-bold text-slate-900 dark:text-white">Andamento</h2>

            {coleta.status === 'Cancelada' ? (
              <div className="flex items-start gap-3 rounded-xl bg-slate-100 p-4 dark:bg-slate-800">
                <FiSlash className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    Coleta cancelada em {formatDateTime(coleta.cancelledAt)}
                  </p>
                  {coleta.cancelReason && (
                    <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{coleta.cancelReason}</p>
                  )}
                </div>
              </div>
            ) : (
              <ol className="space-y-5">
                {timeline.map(({ label, at, icon: Icon, done }, index) => (
                  <li key={label} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <span
                        className={
                          done
                            ? 'grid size-8 place-items-center rounded-full bg-eco-600 text-white'
                            : 'grid size-8 place-items-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800'
                        }
                      >
                        <Icon className="size-4" aria-hidden />
                      </span>
                      {index < timeline.length - 1 && (
                        <span
                          className={
                            done ? 'mt-1 w-px flex-1 bg-eco-300' : 'mt-1 w-px flex-1 bg-slate-200 dark:bg-slate-700'
                          }
                        />
                      )}
                    </div>
                    <div className="pb-1">
                      <p
                        className={
                          done
                            ? 'text-sm font-semibold text-slate-900 dark:text-white'
                            : 'text-sm font-medium text-slate-400 dark:text-slate-500'
                        }
                      >
                        {label}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {at ? formatDateTime(at) : 'Aguardando'}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {canRate && (
            <RatingForm coleta={coleta} onRated={setColeta} />
          )}
        </div>

        {/* Coluna lateral: pessoas e acoes */}
        <div className="space-y-6">
          {coleta.coletor ? (
            <section className="card">
              <h2 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Quem vai coletar</h2>

              <div className="flex items-start gap-3">
                <Avatar
                  name={coleta.coletor.name}
                  photoUrl={coleta.coletor.photoUrl}
                  size="lg"
                  verified={coleta.coletor.isVerified}
                />
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-white">{coleta.coletor.name}</p>
                  <StarRating value={coleta.coletor.ratingAverage} count={coleta.coletor.ratingCount} />
                  {coleta.coletor.cooperativeName && (
                    <p className="mt-1 truncate text-sm text-slate-600 dark:text-slate-400">
                      {coleta.coletor.cooperativeName}
                    </p>
                  )}
                </div>
              </div>

              {/* Dados que respondem ao medo de receber estranhos (pesquisa, slide 6) */}
              <dl className="mt-4 space-y-2 border-t border-sand-200 pt-4 text-sm dark:border-slate-800">
                {coleta.coletor.vehicleType && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500 dark:text-slate-400">Veiculo</dt>
                    <dd className="font-medium text-slate-800 dark:text-slate-200">
                      {vehicleLabels[coleta.coletor.vehicleType] ?? coleta.coletor.vehicleType}
                    </dd>
                  </div>
                )}
                {coleta.coletor.vehiclePlate && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500 dark:text-slate-400">Placa</dt>
                    <dd className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                      {coleta.coletor.vehiclePlate}
                    </dd>
                  </div>
                )}
                {isOwner && coleta.coletor.phone && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500 dark:text-slate-400">Contato</dt>
                    <dd>
                      <a
                        href={`tel:${coleta.coletor.phone.replace(/\D/g, '')}`}
                        className="inline-flex items-center gap-1.5 font-medium text-eco-700 hover:underline dark:text-eco-400"
                      >
                        <FiPhone className="size-3.5" aria-hidden />
                        {coleta.coletor.phone}
                      </a>
                    </dd>
                  </div>
                )}
              </dl>

              {!coleta.coletor.isVerified && (
                <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                  Este coletor ainda nao passou pela verificacao da equipe. Confira o documento na chegada.
                </p>
              )}
            </section>
          ) : (
            coleta.status === 'Pendente' && (
              <section className="card">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Procurando coletor</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Os coletores de {coleta.pickupAddress.city} foram notificados. Assim que alguem aceitar, voce recebe
                  um aviso com o nome e a foto de quem vai passar.
                </p>
              </section>
            )
          )}

          {/* Na visao do coletor e do admin, quem pediu importa */}
          {!isOwner && (
            <section className="card">
              <h2 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Solicitante</h2>
              <div className="flex items-center gap-3">
                <Avatar name={coleta.residente.name} photoUrl={coleta.residente.photoUrl} size="md" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900 dark:text-white">{coleta.residente.name}</p>
                  {isAssignedColetor && coleta.residente.phone && (
                    <a
                      href={`tel:${coleta.residente.phone.replace(/\D/g, '')}`}
                      className="inline-flex items-center gap-1.5 text-sm text-eco-700 hover:underline dark:text-eco-400"
                    >
                      <FiPhone className="size-3.5" aria-hidden />
                      {coleta.residente.phone}
                    </a>
                  )}
                </div>
              </div>
            </section>
          )}

          {(canAccept || canComplete || canCancel) && (
            <section className="card space-y-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Acoes</h2>

              {canAccept && (
                <>
                  <Button fullWidth size="lg" icon={FiTruck} loading={acting} onClick={handleAccept}>
                    Aceitar esta coleta
                  </Button>
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    Ao aceitar, a coleta sai do mural dos outros coletores e passa a ser sua.
                  </p>
                </>
              )}

              {canComplete && (
                <>
                  <Input
                    label="Peso recolhido (kg)"
                    inputMode="decimal"
                    placeholder="Ex: 12,5"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    hint="Opcional. Alimenta o relatorio de impacto do projeto."
                  />
                  <Button fullWidth size="lg" icon={FiCheckCircle} loading={acting} onClick={handleComplete}>
                    Marcar como concluida
                  </Button>
                </>
              )}

              {canCancel && (
                <Button fullWidth variant="danger" icon={FiXCircle} loading={acting} onClick={handleCancel}>
                  Cancelar coleta
                </Button>
              )}
            </section>
          )}

          {isOwner && coleta.status === 'EmAndamento' && (
            <p className="rounded-xl bg-blue-50 p-4 text-xs leading-relaxed text-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
              Um coletor ja assumiu esta coleta, entao ela nao pode mais ser cancelada pelo app. Se precisar remarcar,
              fale diretamente com ele pelo telefone acima.
            </p>
          )}

          {coleta.rating && (
            <section className="card">
              <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-white">Avaliacao</h2>
              <StarRating value={coleta.rating.score} size="md" showEmpty={false} />
              {coleta.rating.comment && (
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  "{coleta.rating.comment}"
                </p>
              )}
              <Badge tone="eco" className="mt-3">
                Enviada em {formatDateTime(coleta.rating.createdAt)}
              </Badge>
            </section>
          )}
        </div>
      </div>
    </>
  )
}
