import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { FiAward, FiCheckCircle, FiClock, FiPackage, FiPlusCircle, FiTruck, FiWind } from 'react-icons/fi'
import type { ResidenteDashboard } from '@/core/models'
import { dashboardService } from '@/core/services/userService'
import { getErrorMessage } from '@/core/services/httpClient'
import { useAuth } from '@/core/shared/AuthContext'
import { formatKg, formatNumber } from '@/core/shared/formatters'
import { getMaterialIcon } from '@/core/shared/materialIcons'
import { PageHeader } from '@/core/components/PageHeader'
import { StatCard } from '@/core/components/StatCard'
import { ColetaCard } from '@/core/components/ColetaCard'
import { Button } from '@/core/components/Button'
import { EmptyState, Skeleton } from '@/core/components/Feedback'

export function ResidenteDashboardPage() {
  const [data, setData] = useState<ResidenteDashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()

  useEffect(() => {
    dashboardService
      .residente()
      .then(setData)
      .catch((error) => toast.error(getErrorMessage(error, 'Nao foi possivel carregar seu painel.')))
      .finally(() => setLoading(false))
  }, [])

  const firstName = user?.name.split(' ')[0] ?? ''
  const maxMaterial = Math.max(1, ...(data?.materiaisMaisDescartados.map((m) => m.total) ?? [1]))

  return (
    <>
      <PageHeader
        title={`Ola, ${firstName}!`}
        description="Acompanhe suas coletas e veja o impacto ambiental que voce ja gerou."
        action={
          <Link to="/coletas/nova">
            <Button size="lg" icon={FiPlusCircle}>
              Agendar nova coleta
            </Button>
          </Link>
        }
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : data ? (
        <div className="space-y-8">
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Aguardando coletor"
              value={data.pendentes}
              icon={FiClock}
              tone="amber"
              hint={data.pendentes > 0 ? 'Coletores da regiao ja foram avisados' : 'Nenhuma solicitacao aberta'}
            />
            <StatCard label="A caminho" value={data.emAndamento} icon={FiTruck} tone="blue" />
            <StatCard label="Concluidas" value={data.concluidas} icon={FiCheckCircle} tone="eco" />
            <StatCard
              label="Total reciclado"
              value={formatKg(data.totalKgReciclado)}
              icon={FiAward}
              tone="purple"
              hint="Material que nao foi para o aterro"
            />
          </section>

          {/* O numero de impacto e o que mantem o morador engajado depois da primeira coleta */}
          {data.totalKgReciclado > 0 && (
            <section className="overflow-hidden rounded-2xl bg-eco-700 p-6 text-white sm:p-8">
              <div className="flex flex-wrap items-center gap-6">
                <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15">
                  <FiWind className="size-7" aria-hidden />
                </div>
                <div>
                  <p className="text-sm font-medium text-eco-200">Seu impacto ate agora</p>
                  <p className="mt-1 text-3xl font-extrabold tracking-tight">
                    {formatNumber(data.co2EvitadoKg)} kg de CO<sub>2</sub> evitados
                  </p>
                  <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-eco-100">
                    Estimativa a partir dos {formatKg(data.totalKgReciclado)} que voce ja destinou corretamente em{' '}
                    {data.concluidas} {data.concluidas === 1 ? 'coleta' : 'coletas'}.
                  </p>
                </div>
              </div>
            </section>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            <section className="lg:col-span-2">
              <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">Coletas em andamento</h2>

              {data.proximasColetas.length === 0 ? (
                <EmptyState
                  icon={FiPackage}
                  title="Nenhuma coleta aberta"
                  description="Tem papelao, plastico ou aquele eletronico velho parado em casa? Agende uma retirada gratuita."
                  action={
                    <Link to="/coletas/nova">
                      <Button icon={FiPlusCircle}>Agendar coleta</Button>
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-4">
                  {data.proximasColetas.map((coleta) => (
                    <ColetaCard key={coleta.id} coleta={coleta} />
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">Seus materiais</h2>

              {data.materiaisMaisDescartados.length === 0 ? (
                <div className="card text-sm text-slate-500 dark:text-slate-400">
                  Assim que voce concluir a primeira coleta, este resumo mostra o que voce mais recicla.
                </div>
              ) : (
                <div className="card space-y-4">
                  {data.materiaisMaisDescartados.map((material) => {
                    const Icon = getMaterialIcon(material.icon)
                    return (
                      <div key={material.slug}>
                        <div className="mb-1.5 flex items-center gap-2">
                          <Icon className="size-4 shrink-0" style={{ color: material.colorHex }} aria-hidden />
                          <span className="flex-1 truncate text-sm text-slate-700 dark:text-slate-300">
                            {material.name}
                          </span>
                          <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                            {material.total}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full transition-[width] duration-500"
                            style={{
                              width: `${Math.max(6, Math.round((material.total / maxMaterial) * 100))}%`,
                              backgroundColor: material.colorHex,
                            }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      ) : null}
    </>
  )
}
