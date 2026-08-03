import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { FiSend } from 'react-icons/fi'
import type { Coleta } from '@/core/models'
import { coletaService } from '@/core/services/coletaService'
import { getErrorMessage } from '@/core/services/httpClient'
import { Button } from '@/core/components/Button'
import { Textarea } from '@/core/components/Input'
import { cn } from '@/core/shared/formatters'

const scoreLabels = ['', 'Muito ruim', 'Ruim', 'Regular', 'Bom', 'Excelente']

/**
 * A avaliacao alimenta a reputacao do coletor — o mecanismo que responde ao
 * receio de "receber estranhos em casa" apontado na pesquisa.
 */
export function RatingForm({ coleta, onRated }: { coleta: Coleta; onRated: (coleta: Coleta) => void }) {
  const [score, setScore] = useState(coleta.rating?.score ?? 0)
  const [hovered, setHovered] = useState(0)
  const [comment, setComment] = useState(coleta.rating?.comment ?? '')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()

    if (score < 1) {
      toast.error('Escolha de 1 a 5 estrelas.')
      return
    }

    setSaving(true)
    try {
      onRated(await coletaService.rate(coleta.id, score, comment.trim() || undefined))
      toast.success('Obrigado! Sua avaliacao ajuda outros moradores.')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Nao foi possivel enviar a avaliacao.'))
    } finally {
      setSaving(false)
    }
  }

  const active = hovered || score

  return (
    <section className="card">
      <h2 className="text-base font-bold text-slate-900 dark:text-white">
        {coleta.rating ? 'Editar sua avaliacao' : 'Como foi o atendimento?'}
      </h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Sua nota aparece no perfil de {coleta.coletor?.name.split(' ')[0] ?? 'quem coletou'} para os proximos moradores.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <div className="flex items-center gap-1" onMouseLeave={() => setHovered(0)}>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setScore(star)}
                onMouseEnter={() => setHovered(star)}
                aria-label={`${star} ${star === 1 ? 'estrela' : 'estrelas'}`}
                aria-pressed={score === star}
                className="rounded-lg p-1 transition-transform hover:scale-110"
              >
                <svg
                  viewBox="0 0 20 20"
                  className={cn('size-8', star <= active ? 'fill-amber-400' : 'fill-slate-200 dark:fill-slate-700')}
                >
                  <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
                </svg>
              </button>
            ))}
          </div>
          {active > 0 && (
            <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-300">{scoreLabels[active]}</p>
          )}
        </div>

        <Textarea
          label="Comentario"
          placeholder="Chegou no horario? Foi cuidadoso com o material? (opcional)"
          maxLength={500}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        <Button type="submit" loading={saving} icon={FiSend}>
          {coleta.rating ? 'Atualizar avaliacao' : 'Enviar avaliacao'}
        </Button>
      </form>
    </section>
  )
}
