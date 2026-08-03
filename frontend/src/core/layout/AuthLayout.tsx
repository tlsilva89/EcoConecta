import type { ReactNode } from 'react'
import { FiCheckCircle, FiClock, FiShield, FiTruck } from 'react-icons/fi'
import { EcoLogo } from './EcoLogo'

/**
 * Moldura das telas de autenticacao. O painel lateral apresenta os numeros da
 * pesquisa de campo: quem chega ao cadastro entende, em segundos, que problema
 * a plataforma resolve.
 */
const highlights = [
  { icon: FiTruck, title: 'Coleta na sua porta', text: '80% apontaram falta de tempo para levar o material ate um ponto de coleta.' },
  { icon: FiShield, title: 'Coletores verificados', text: 'Cadastro com foto, documento e veiculo. Voce sabe quem vai bater na sua porta.' },
  { icon: FiClock, title: 'Voce escolhe o horario', text: 'Agende o dia e o periodo que combinam com a sua rotina.' },
  { icon: FiCheckCircle, title: 'Ate o lixo eletronico', text: '40% guardam eletronicos em casa sem saber onde descartar. Aqui tem destino certo.' },
]

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: ReactNode
}) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-2">
      {/* Coluna do formulario */}
      <div className="flex min-h-dvh flex-col px-5 py-8 sm:px-10 lg:min-h-0">
        <EcoLogo to="/login" />

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <div className="animate-fade-up">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{subtitle}</p>
            )}

            <div className="mt-8">{children}</div>
          </div>
        </div>
      </div>

      {/* Painel de contexto: escondido no celular para nao competir com o formulario */}
      <aside className="relative hidden overflow-hidden bg-eco-800 lg:block">
        <div
          aria-hidden
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, var(--color-eco-400) 0, transparent 45%), radial-gradient(circle at 80% 70%, var(--color-eco-300) 0, transparent 40%)',
          }}
        />

        <div className="relative flex h-full flex-col justify-center px-12 py-16 text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-eco-300">
            Diagnostico de pesquisa · Sao Jose dos Campos
          </p>
          <h2 className="mt-4 max-w-md text-3xl font-extrabold leading-tight">
            Material reciclavel parado em casa por falta de logistica.
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-eco-100">
            85% dos entrevistados disseram que usariam uma plataforma para agendar coletas gratuitas na porta de casa.
            O EcoConecta existe para fechar essa ponta.
          </p>

          <ul className="mt-10 space-y-5">
            {highlights.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="mt-0.5 block max-w-sm text-sm leading-relaxed text-eco-100/90">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  )
}
