import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { FiAward, FiGrid, FiPackage, FiShield, FiStar, FiTrendingUp, FiTruck } from 'react-icons/fi'
import type { ColetorDashboard } from '@/core/models'
import { dashboardService } from '@/core/services/userService'
import { getErrorMessage } from '@/core/services/httpClient'
import { useAuth } from '@/core/shared/AuthContext'
import { formatKg } from '@/core/shared/formatters'
import { PageHeader } from '@/core/components/PageHeader'
import { StatCard } from '@/core/components/StatCard'
import { ColetaCard } from '@/core/components/ColetaCard'
import { Button } from '@/core/components/Button'
import { EmptyState, Skeleton } from '@/core/components/Feedback'

export function ColetorDashboardPage() {
  const [data, setData] = useState<ColetorDashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()

  useEffect(() => {
    dashboardService
      .coletor()
      .then(setData)
      .catch((error) => toast.error(getErrorMessage(error, 'Nao foi possivel carregar seu painel.')))
      .finally(() => setLoading(false))
  }, [])

  const firstName = user?.name.split(' ')[0] ?? ''

  return (
    <>
      <PageHeader
        title={`Ola, ${firstName}!`}
        description="Veja as coletas que voce assumiu e as oportunidades abertas na sua regiao."
        action={
          <Link to="/mural">
            <Button size="lg" icon={FiGrid}>
              Ver mural de coletas
            </Button>
          </Link>
        }
      />

      {/* O selo de verificacao e o que da confianca ao morador: cobramos ativamente */}
      {user && !user.isVerified && (
        <div className="mb-6 flex flex-wrap items-start gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900 dark:bg-amber-950/40">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300">
            <FiShield className="size-5" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-amber-900 dark:text-amber-200">Cadastro em analise</h2>
            <p className="mt-1 text-sm leading-relaxed text-amber-800 dark:text-amber-300">
              Voce ja pode aceitar coletas, mas o selo de verificado so aparece depois que a equipe conferir seus
              dados. Perfis verificados sao os preferidos pelos moradores — mantenha foto, documento e veiculo
              atualizados no seu perfil.
            </p>
            <Link to="/perfil" className="mt-2 inline-block text-sm font-semibold text-amber-900 underline dark:text-amber-200">
              Revisar meu cadastro
            </Link>
          </div>
        </div>
      )}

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
              label="Oportunidades abertas"
              value={data.oportunidadesAbertas}
              icon={FiGrid}
              tone="amber"
              hint="Pendentes na sua cidade"
            />
            <StatCard label="Em andamento" value={data.minhasEmAndamento} icon={FiTruck} tone="blue" />
            <StatCard
              label="Concluidas no mes"
              value={data.concluidasNoMes}
              icon={FiTrendingUp}
              tone="eco"
              hint={`${data.totalConcluidas} no total`}
            />
            <StatCard
              label="Total coletado"
              value={formatKg(data.totalKgColetado)}
              icon={FiAward}
              tone="purple"
            />
          </section>

          <section className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">Suas coletas em andamento</h2>

              {data.agendaDeHoje.length === 0 ? (
                <EmptyState
                  icon={FiPackage}
                  title="Nenhuma coleta assumida"
                  description="Abra o mural para ver as solicitacoes pendentes perto de voce e aceitar a primeira."
                  action={
                    <Link to="/mural">
                      <Button icon={FiGrid}>Ver oportunidades</Button>
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-4">
                  {data.agendaDeHoje.map((coleta) => (
                    <ColetaCard
                      key={coleta.id}
                      coleta={coleta}
                      showResidente
                      action={
                        <Link to={`/coletas/${coleta.id}`}>
                          <Button size="sm">Abrir</Button>
                        </Link>
                      }
                    />
                  ))}
                </div>
              )}
            </div>

            <div>
              <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">Sua reputacao</h2>

              <div className="card text-center">
                <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                  <FiStar className="size-7" aria-hidden />
                </div>

                <p className="mt-3 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {data.ratingCount > 0 ? data.ratingAverage.toFixed(1) : '--'}
                </p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {data.ratingCount === 0
                    ? 'Ainda sem avaliacoes'
                    : `Media de ${data.ratingCount} ${data.ratingCount === 1 ? 'avaliacao' : 'avaliacoes'}`}
                </p>

                <p className="mt-4 border-t border-sand-200 pt-4 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  Chegar no horario combinado e o que mais pesa na nota dos moradores.
                </p>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </>
  )
}
