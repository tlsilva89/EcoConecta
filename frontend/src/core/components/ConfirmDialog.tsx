import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { FiAlertTriangle, FiHelpCircle, FiTrash2 } from 'react-icons/fi'
import { Button } from './Button'

/**
 * Dialogo de confirmacao para acoes criticas (cancelar coleta, desativar conta).
 * Construido com Tailwind em vez de biblioteca externa para manter o mesmo
 * visual do restante da aplicacao e o foco preso dentro do modal.
 */
interface ConfirmOptions {
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'danger' | 'warning' | 'default'
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>

const ConfirmContext = createContext<ConfirmFn | null>(null)

const tones = {
  danger: { icon: FiTrash2, iconClass: 'bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400', variant: 'danger' as const },
  warning: { icon: FiAlertTriangle, iconClass: 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400', variant: 'primary' as const },
  default: { icon: FiHelpCircle, iconClass: 'bg-eco-50 text-eco-600 dark:bg-eco-950 dark:text-eco-400', variant: 'primary' as const },
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const resolverRef = useRef<((value: boolean) => void) | null>(null)
  const confirmButtonRef = useRef<HTMLButtonElement>(null)

  const confirm = useCallback<ConfirmFn>((opts) => {
    setOptions(opts)
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve
    })
  }, [])

  const close = useCallback((result: boolean) => {
    resolverRef.current?.(result)
    resolverRef.current = null
    setOptions(null)
  }, [])

  // Esc fecha o dialogo e o foco vai direto para o botao de confirmacao.
  useEffect(() => {
    if (!options) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close(false)
    }

    document.addEventListener('keydown', onKeyDown)
    confirmButtonRef.current?.focus()

    return () => document.removeEventListener('keydown', onKeyDown)
  }, [options, close])

  const tone = tones[options?.tone ?? 'default']
  const ToneIcon = tone.icon

  return (
    <ConfirmContext value={confirm}>
      {children}

      {options && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) close(false)
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby={options.description ? 'confirm-description' : undefined}
            className="w-full max-w-md animate-pop rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900"
          >
            <div className={`mb-4 grid size-12 place-items-center rounded-full ${tone.iconClass}`}>
              <ToneIcon className="size-6" aria-hidden />
            </div>

            <h2 id="confirm-title" className="text-lg font-bold text-slate-900 dark:text-white">
              {options.title}
            </h2>

            {options.description && (
              <p id="confirm-description" className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {options.description}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => close(false)}>
                {options.cancelLabel ?? 'Voltar'}
              </Button>
              <Button ref={confirmButtonRef} variant={tone.variant} onClick={() => close(true)}>
                {options.confirmLabel ?? 'Confirmar'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext>
  )
}

export function useConfirm(): ConfirmFn {
  const context = use(ConfirmContext)
  if (!context) throw new Error('useConfirm precisa estar dentro de ConfirmProvider.')
  return context
}
