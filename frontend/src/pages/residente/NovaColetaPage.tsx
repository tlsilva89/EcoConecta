import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { FiAlertCircle, FiCheck, FiEdit2, FiMapPin, FiStar, FiSun, FiSunrise, FiSunset } from 'react-icons/fi'
import type { Address, Material, ScheduledPeriod, VolumeCategory } from '@/core/models'
import { coletaService } from '@/core/services/coletaService'
import { getErrorMessage } from '@/core/services/httpClient'
import { useAuth } from '@/core/shared/AuthContext'
import { cn, formatAddress, volumeLabels } from '@/core/shared/formatters'
import { getMaterialIcon } from '@/core/shared/materialIcons'
import { PageHeader } from '@/core/components/PageHeader'
import { Button } from '@/core/components/Button'
import { Input, Textarea } from '@/core/components/Input'
import { AddressFields, validateAddress, type AddressErrors } from '@/core/components/AddressFields'
import { Badge, Skeleton } from '@/core/components/Feedback'

const volumes: VolumeCategory[] = ['Pequeno', 'Medio', 'Grande']

const periods: { value: ScheduledPeriod; label: string; range: string; icon: typeof FiSunrise }[] = [
  { value: 'Manha', label: 'Manha', range: '8h - 12h', icon: FiSunrise },
  { value: 'Tarde', label: 'Tarde', range: '12h - 18h', icon: FiSun },
  { value: 'Noite', label: 'Noite', range: '18h - 21h', icon: FiSunset },
]

export function NovaColetaPage() {
  const [materials, setMaterials] = useState<Material[]>([])
  const [loadingMaterials, setLoadingMaterials] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [addressErrors, setAddressErrors] = useState<AddressErrors>({})

  const [selected, setSelected] = useState<number[]>([])
  const [volume, setVolume] = useState<VolumeCategory>('Medio')
  const [period, setPeriod] = useState<ScheduledPeriod>('Manha')
  const [date, setDate] = useState('')
  const [observations, setObservations] = useState('')
  const [useCustomAddress, setUseCustomAddress] = useState(false)
  const [customAddress, setCustomAddress] = useState<Address | null>(null)

  const { user } = useAuth()
  const navigate = useNavigate()

  // A janela util vai de hoje ate 3 meses a frente, mesmo limite validado na API.
  const { today, maxDate } = useMemo(() => {
    const now = new Date()
    const limit = new Date(now.getFullYear(), now.getMonth() + 3, now.getDate())
    return { today: toInputDate(now), maxDate: toInputDate(limit) }
  }, [])

  useEffect(() => {
    coletaService
      .listMaterials()
      .then(setMaterials)
      .catch((error) => toast.error(getErrorMessage(error, 'Nao foi possivel carregar os materiais.')))
      .finally(() => setLoadingMaterials(false))
  }, [])

  // Sugestao gentil: amanha costuma ser a escolha mais comum.
  useEffect(() => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    setDate(toInputDate(tomorrow))
  }, [])

  const toggleMaterial = (id: number) => {
    setSelected((current) => (current.includes(id) ? current.filter((m) => m !== id) : [...current, id]))
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()

    const next: Record<string, string> = {}
    if (selected.length === 0) next.materials = 'Escolha ao menos um material.'
    if (!date) next.date = 'Escolha a data da coleta.'
    else if (date < today) next.date = 'A data nao pode estar no passado.'

    const nextAddressErrors = useCustomAddress && customAddress ? validateAddress(customAddress) : {}

    setErrors(next)
    setAddressErrors(nextAddressErrors)

    if (Object.keys(next).length > 0 || Object.keys(nextAddressErrors).length > 0) {
      toast.error('Revise os campos destacados.')
      return
    }

    setSubmitting(true)
    try {
      const coleta = await coletaService.create({
        materialIds: selected,
        volumeCategory: volume,
        observations: observations.trim() || undefined,
        scheduledDate: date,
        scheduledPeriod: period,
        pickupAddress: useCustomAddress ? customAddress : null,
      })

      toast.success(`Coleta ${coleta.publicCode} criada! Os coletores da regiao ja foram avisados.`)
      navigate(`/coletas/${coleta.id}`)
    } catch (error) {
      toast.error(getErrorMessage(error, 'Nao foi possivel agendar a coleta.'))
    } finally {
      setSubmitting(false)
    }
  }

  const highValueSelected = materials.filter((m) => selected.includes(m.id) && m.isHighValue)

  return (
    <>
      <PageHeader
        title="Agendar nova coleta"
        description="Diga o que voce tem para descartar e escolha quando o coletor pode passar."
      />

      <form onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Materiais */}
          <section className="card">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">O que voce vai descartar?</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Pode marcar quantos quiser. Itens de maior valor tem destaque.
            </p>

            {loadingMaterials ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-20" />
                ))}
              </div>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {materials.map((material) => {
                  const Icon = getMaterialIcon(material.icon)
                  const isSelected = selected.includes(material.id)

                  return (
                    <label
                      key={material.id}
                      className={cn(
                        'relative flex cursor-pointer gap-3 rounded-xl border p-3 transition-colors',
                        isSelected
                          ? 'border-eco-600 bg-eco-50 ring-1 ring-eco-600 dark:bg-eco-950'
                          : 'border-sand-200 hover:border-eco-300 hover:bg-sand-50 dark:border-slate-700 dark:hover:bg-slate-800',
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleMaterial(material.id)}
                        className="sr-only"
                      />

                      <span
                        className="grid size-10 shrink-0 place-items-center rounded-lg"
                        style={{ backgroundColor: `${material.colorHex}1a`, color: material.colorHex }}
                      >
                        <Icon className="size-5" aria-hidden />
                      </span>

                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">
                            {material.name}
                          </span>
                          {material.isHighValue && <FiStar className="size-3 shrink-0 text-amber-500" aria-hidden />}
                        </span>
                        {material.description && (
                          <span className="mt-0.5 block text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                            {material.description}
                          </span>
                        )}
                      </span>

                      {isSelected && (
                        <span className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-eco-600 text-white">
                          <FiCheck className="size-3" aria-hidden />
                        </span>
                      )}
                    </label>
                  )
                })}
              </div>
            )}

            {errors.materials && (
              <p role="alert" className="mt-3 flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                <FiAlertCircle className="size-3.5" aria-hidden />
                {errors.materials}
              </p>
            )}

            {highValueSelected.length > 0 && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/40">
                <p className="text-xs leading-relaxed text-amber-900 dark:text-amber-200">
                  <strong>Preparo especial:</strong>{' '}
                  {highValueSelected.map((m) => m.description).filter(Boolean).join(' · ')}
                </p>
              </div>
            )}
          </section>

          {/* Volume */}
          <section className="card">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Qual o volume?</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Ajuda o coletor a saber se precisa de veiculo maior.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {volumes.map((option) => (
                <label
                  key={option}
                  className={cn(
                    'cursor-pointer rounded-xl border p-3 text-center transition-colors',
                    volume === option
                      ? 'border-eco-600 bg-eco-50 ring-1 ring-eco-600 dark:bg-eco-950'
                      : 'border-sand-200 hover:bg-sand-50 dark:border-slate-700 dark:hover:bg-slate-800',
                  )}
                >
                  <input
                    type="radio"
                    name="volume"
                    checked={volume === option}
                    onChange={() => setVolume(option)}
                    className="sr-only"
                  />
                  <span className="block text-sm font-semibold text-slate-900 dark:text-white">{option}</span>
                  <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                    {volumeLabels[option].match(/\((.*)\)/)?.[1]}
                  </span>
                </label>
              ))}
            </div>
          </section>

          {/* Endereco */}
          <section className="card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Endereco de retirada</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Por padrao usamos o endereco do seu cadastro.
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={FiEdit2}
                onClick={() => {
                  const next = !useCustomAddress
                  setUseCustomAddress(next)
                  if (next && user) setCustomAddress({ ...user.address, complement: user.address.complement ?? '' })
                }}
              >
                {useCustomAddress ? 'Usar meu endereco' : 'Usar outro endereco'}
              </Button>
            </div>

            {useCustomAddress && customAddress ? (
              <div className="mt-4">
                <AddressFields
                  value={customAddress}
                  onChange={setCustomAddress}
                  errors={addressErrors}
                  legend="Endereco desta coleta"
                />
              </div>
            ) : (
              user && (
                <p className="mt-4 flex items-start gap-2 rounded-xl bg-sand-100 p-3 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <FiMapPin className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
                  {formatAddress(user.address)}
                </p>
              )
            )}
          </section>
        </div>

        {/* Coluna de agendamento */}
        <div className="space-y-6">
          <section className="card lg:sticky lg:top-24">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Quando podemos passar?</h2>

            <div className="mt-4 space-y-4">
              <Input
                label="Data"
                type="date"
                min={today}
                max={maxDate}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                error={errors.date}
                required
              />

              <fieldset>
                <legend className="label">Periodo</legend>
                <div className="space-y-2">
                  {periods.map(({ value, label, range, icon: Icon }) => (
                    <label
                      key={value}
                      className={cn(
                        'flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors',
                        period === value
                          ? 'border-eco-600 bg-eco-50 ring-1 ring-eco-600 dark:bg-eco-950'
                          : 'border-sand-200 hover:bg-sand-50 dark:border-slate-700 dark:hover:bg-slate-800',
                      )}
                    >
                      <input
                        type="radio"
                        name="period"
                        checked={period === value}
                        onChange={() => setPeriod(value)}
                        className="sr-only"
                      />
                      <Icon
                        className={cn('size-5 shrink-0', period === value ? 'text-eco-600' : 'text-slate-400')}
                        aria-hidden
                      />
                      <span>
                        <span className="block text-sm font-semibold text-slate-900 dark:text-white">{label}</span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400">{range}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <Textarea
                label="Observacoes"
                placeholder="Ex: portao azul, tocar o interfone 12. O vidro esta embalado."
                maxLength={1000}
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                hint="Opcional, mas ajuda muito o coletor."
              />

              {selected.length > 0 && (
                <div className="rounded-xl bg-sand-100 p-3 dark:bg-slate-800">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Resumo
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {materials
                      .filter((m) => selected.includes(m.id))
                      .map((m) => (
                        <Badge key={m.id} tone="eco">
                          {m.name}
                        </Badge>
                      ))}
                  </div>
                </div>
              )}

              <Button type="submit" size="lg" fullWidth loading={submitting} icon={FiCheck}>
                Confirmar agendamento
              </Button>

              <p className="text-center text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                A coleta e gratuita. Voce pode cancelar enquanto nenhum coletor tiver aceitado.
              </p>
            </div>
          </section>
        </div>
      </form>
    </>
  )
}

/** yyyy-MM-dd no fuso local — toISOString() usaria UTC e trocaria o dia. */
function toInputDate(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}
