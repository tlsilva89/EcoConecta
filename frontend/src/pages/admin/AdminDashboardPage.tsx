import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import {
  FiActivity,
  FiAward,
  FiCheckCircle,
  FiClock,
  FiMapPin,
  FiPackage,
  FiShield,
  FiTruck,
  FiUsers,
  FiWind,
} from 'react-icons/fi'
import type { AdminDashboard } from '@/core/models'
import { dashboardService } from '@/core/services/userService'
import { getErrorMessage } from '@/core/services/httpClient'
import { formatKg, formatNumber } from '@/core/shared/formatters'
import { getMaterialIcon } from '@/core/shared/materialIcons'
import { PageHeader } from '@/core/components/PageHeader'
import { StatCard, BarStat } from '@/core/components/StatCard'
import { Button } from '@/core/components/Button'
import { Skeleton } from '@/core/components/Feedback'

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboard | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dashboardService
      .admin()
      .then(setData)
      .catch((error) => toast.error(getErrorMessage(error, 'Nao foi possivel carregar o painel.')))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <>
        <PageHeader title="Painel de auditoria" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </>
    )
  }

  if (!data) return null

  const maxMaterial = Math.max(1, ...data.materiaisMaisDescartados.map((m) => m.total))
  const maxBairro = Math.max(1, ...data.topBairros.map((b) => b.total))
  const maxMes = Math.max(1, ...data.coletasPorMes.map((m) => m.total))

  return (
    <>
      <PageHeader
        title="Painel de auditoria"
        description="Visao global da operacao do EcoConecta para acompanhamento e prestacao de contas."
        action={
          <Link to="/admin/usuarios">
            <Button icon={FiUsers}>Gerenciar usuarios</Button>
          </Link>
        }
      />

      {/* Verificacao pendente e a acao mais urgente do admin */}
      {data.coletoresPendentesVerificacao > 0 && (
        <Link
          to="/admin/usuarios?verificacao=pendente"
          className="mb-6 flex items-start gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 transition-colors hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/40 dark:hover:bg-amber-950/60"
        >
          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300">
            <FiShield className="size-5" aria-hidden />
          </div>
          <div>
            <h2 className="font-semibold text-amber-900 dark:text-amber-200">
              {data.coletoresPendentesVerificacao}{' '}
              {data.coletoresPendentesVerificacao === 1 ? 'coletor aguarda' : 'coletores aguardam'} verificacao
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-amber-800 dark:text-amber-300">
              Confirmar foto, documento e veiculo e o que sustenta a confianca dos moradores. Clique para revisar.
            </p>
          </div>
        </Link>
      )}

      <div className="space-y-8">
        <section>
          <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">Comunidade</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Usuarios cadastrados" value={data.totalUsuarios} icon={FiUsers} tone="slate" />
            <StatCard label="Residentes" value={data.totalResidentes} icon={FiPackage} tone="blue" />
            <StatCard
              label="Coletores"
              value={data.totalColetores}
              icon={FiTruck}
              tone="eco"
              hint={`${data.totalColetores - data.coletoresPendentesVerificacao} verificados`}
            />
            <StatCard label="Admins voluntarios" value={data.totalAdmins} icon={FiShield} tone="purple" />
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">Operacao</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total de coletas" value={data.totalColetas} icon={FiPackage} tone="slate" />
            <StatCard label="Pendentes" value={data.pendentes} icon={FiClock} tone="amber" />
            <StatCard label="Em andamento" value={data.emAndamento} icon={FiTruck} tone="blue" />
            <StatCard
              label="Concluidas"
              value={data.concluidas}
              icon={FiCheckCircle}
              tone="eco"
              hint={`${data.canceladas} canceladas`}
            />
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            label="Taxa de conclusao"
            value={`${formatNumber(data.taxaConclusao)}%`}
            icon={FiActivity}
            tone="eco"
            hint="Sobre as coletas nao canceladas"
          />
          <StatCard
            label="Tempo medio ate o aceite"
            value={`${formatNumber(data.tempoMedioAceiteHoras)} h`}
            icon={FiClock}
            tone="amber"
            hint="Da criacao ate um coletor assumir"
          />
          <StatCard
            label="Material reciclado"
            value={formatKg(data.totalKgReciclado)}
            icon={FiAward}
            tone="purple"
          />
        </section>

        {/* Impacto ambiental: o numero que vai para relatorio e apresentacao */}
        <section className="overflow-hidden rounded-2xl bg-eco-700 p-6 text-white sm:p-8">
          <div className="flex flex-wrap items-center gap-6">
            <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15">
              <FiWind className="size-7" aria-hidden />
            </div>
            <div>
              <p className="text-sm font-medium text-eco-200">Impacto ambiental estimado do projeto</p>
              <p className="mt-1 text-3xl font-extrabold tracking-tight">
                {formatNumber(data.co2EvitadoKg)} kg de CO<sub>2</sub> evitados
              </p>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-eco-100">
                Estimativa sobre {formatKg(data.totalKgReciclado)} de material desviados do aterro em{' '}
                {data.concluidas} coletas concluidas. Fator medio de 1,5 kg de CO<sub>2</sub> por kg reciclado.
              </p>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="card">
            <h2 className="mb-5 text-base font-bold text-slate-900 dark:text-white">Materiais mais coletados</h2>

            {data.materiaisMaisDescartados.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Ainda sem dados suficientes.</p>
            ) : (
              <div className="space-y-4">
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

          <section className="card">
            <h2 className="mb-5 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <FiMapPin className="size-4 text-slate-400" aria-hidden />
              Bairros mais ativos
            </h2>

            {data.topBairros.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Ainda sem dados suficientes.</p>
            ) : (
              <div className="space-y-4">
                {data.topBairros.map((bairro) => (
                  <BarStat
                    key={`${bairro.city}-${bairro.neighborhood}`}
                    label={`${bairro.neighborhood} · ${bairro.city}`}
                    value={bairro.total}
                    max={maxBairro}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="card">
          <h2 className="mb-5 text-base font-bold text-slate-900 dark:text-white">Coletas por mes</h2>

          {data.coletasPorMes.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Ainda sem dados suficientes.</p>
          ) : (
            <>
              {/*
                Cada coluna precisa de h-full: sem altura definida no pai, a altura
                percentual das barras nao resolve e o grafico sai em branco.
              */}
              <div className="flex h-56 items-end gap-3">
                {data.coletasPorMes.map((month) => (
                  <div key={month.period} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <span className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                      {month.total}
                    </span>
                    <div
                      className="flex w-full max-w-16 flex-col justify-end rounded-t-lg bg-slate-200 transition-[height] dark:bg-slate-700"
                      style={{ height: `${Math.max(6, (month.total / maxMes) * 100)}%` }}
                      title={`${month.total} coletas, ${month.concluidas} concluidas`}
                    >
                      <div
                        className="w-full rounded-t-lg bg-eco-500"
                        style={{ height: `${month.total > 0 ? (month.concluidas / month.total) * 100 : 0}%` }}
                      />
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{formatMonth(month.period)}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex gap-4 border-t border-sand-200 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm bg-eco-500" aria-hidden />
                  Concluidas
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm bg-slate-200 dark:bg-slate-700" aria-hidden />
                  Demais status
                </span>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  )
}

/** "2026-08" -> "ago/26" */
function formatMonth(period: string): string {
  const [year, month] = period.split('-')
  const date = new Date(Number(year), Number(month) - 1, 1)
  return `${date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}/${year.slice(2)}`
}
