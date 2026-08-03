import { Link } from 'react-router-dom'
import { FiCalendar, FiClock, FiMapPin, FiPackage } from 'react-icons/fi'
import type { Coleta } from '@/core/models'
import { getMaterialIcon } from '@/core/shared/materialIcons'
import { formatAddress, formatRelativeDay, periodLabels, volumeLabels } from '@/core/shared/formatters'
import { Avatar } from './Avatar'
import { Badge, StarRating, StatusBadge } from './Feedback'

/** Chips coloridos dos materiais, reaproveitados no card e na tela de detalhe. */
export function MaterialChips({ coleta, limit }: { coleta: Coleta; limit?: number }) {
  const visible = limit ? coleta.materials.slice(0, limit) : coleta.materials
  const hidden = coleta.materials.length - visible.length

  return (
    <div className="flex flex-wrap gap-1.5">
      {visible.map((material) => {
        const Icon = getMaterialIcon(material.icon)
        return (
          <span
            key={material.id}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
            style={{ backgroundColor: `${material.colorHex}1a`, color: material.colorHex }}
          >
            <Icon className="size-3.5" aria-hidden />
            {material.name}
          </span>
        )
      })}
      {hidden > 0 && (
        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          +{hidden}
        </span>
      )}
    </div>
  )
}

export function ColetaCard({
  coleta,
  showResidente = false,
  action,
}: {
  coleta: Coleta
  /** No mural e na auditoria interessa quem pediu; no painel do residente, nao. */
  showResidente?: boolean
  action?: React.ReactNode
}) {
  const person = showResidente ? coleta.residente : coleta.coletor

  return (
    <article className="card transition-shadow hover:shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            to={`/coletas/${coleta.id}`}
            className="text-base font-bold text-slate-900 hover:text-eco-700 dark:text-white dark:hover:text-eco-400"
          >
            {coleta.publicCode}
          </Link>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
            <FiMapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{formatAddress(coleta.pickupAddress)}</span>
          </p>
        </div>
        <StatusBadge status={coleta.status} />
      </div>

      <div className="mt-4">
        <MaterialChips coleta={coleta} limit={4} />
      </div>

      <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
        <div className="flex items-center gap-1.5">
          <FiCalendar className="size-3.5 shrink-0 text-slate-400" aria-hidden />
          <dt className="sr-only">Data</dt>
          <dd className="font-medium text-slate-800 dark:text-slate-200">
            {formatRelativeDay(coleta.scheduledDate)}
          </dd>
        </div>
        <div className="flex items-center gap-1.5">
          <FiClock className="size-3.5 shrink-0 text-slate-400" aria-hidden />
          <dt className="sr-only">Periodo</dt>
          <dd>{periodLabels[coleta.scheduledPeriod]}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <FiPackage className="size-3.5 shrink-0 text-slate-400" aria-hidden />
          <dt className="sr-only">Volume</dt>
          <dd>{volumeLabels[coleta.volumeCategory].split(' (')[0]}</dd>
        </div>
      </dl>

      {(person || action) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sand-200 pt-4 dark:border-slate-800">
          {person ? (
            <div className="flex items-center gap-2.5">
              <Avatar name={person.name} photoUrl={person.photoUrl} size="sm" verified={person.isVerified} />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{person.name}</p>
                {showResidente ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">Solicitante</p>
                ) : (
                  <StarRating value={person.ratingAverage} count={person.ratingCount} />
                )}
              </div>
            </div>
          ) : (
            <Badge tone="amber">Nenhum coletor ainda</Badge>
          )}

          {action}
        </div>
      )}
    </article>
  )
}
