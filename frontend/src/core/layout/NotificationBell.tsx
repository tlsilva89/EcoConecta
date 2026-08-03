import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiBell, FiCheckCircle, FiInfo, FiAlertTriangle, FiXCircle } from 'react-icons/fi'
import type { AppNotification } from '@/core/models'
import { notificationService } from '@/core/services/userService'
import { environment } from '@/core/config/environment'
import { cn, formatRelativeTime } from '@/core/shared/formatters'

const typeIcons = {
  info: { icon: FiInfo, className: 'text-blue-500' },
  success: { icon: FiCheckCircle, className: 'text-eco-600' },
  warning: { icon: FiAlertTriangle, className: 'text-amber-500' },
  danger: { icon: FiXCircle, className: 'text-red-500' },
}

export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<AppNotification[]>([])
  const [unread, setUnread] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  const loadCount = useCallback(async () => {
    try {
      setUnread(await notificationService.countUnread())
    } catch {
      // Falha no polling nao merece toast: o sino simplesmente nao atualiza.
    }
  }, [])

  // Polling leve: mantem o contador vivo sem exigir WebSocket nesta fase.
  useEffect(() => {
    void loadCount()
    const interval = setInterval(loadCount, environment.NOTIFICATION_POLL_INTERVAL)
    return () => clearInterval(interval)
  }, [loadCount])

  useEffect(() => {
    if (!open) return

    const onClickOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onClickOutside)
    document.addEventListener('keydown', onEscape)
    return () => {
      document.removeEventListener('mousedown', onClickOutside)
      document.removeEventListener('keydown', onEscape)
    }
  }, [open])

  const togglePanel = async () => {
    const next = !open
    setOpen(next)

    if (next) {
      try {
        setItems(await notificationService.list())
        await notificationService.markAsRead()
        setUnread(0)
      } catch {
        setItems([])
      }
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={togglePanel}
        aria-label={unread > 0 ? `Notificacoes: ${unread} nao lidas` : 'Notificacoes'}
        aria-expanded={open}
        className="relative grid size-10 place-items-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        <FiBell className="size-5" aria-hidden />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-4 text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 origin-top-right animate-pop overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-sand-200 px-4 py-3 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Notificacoes</h2>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Nenhuma notificacao por enquanto.
              </p>
            ) : (
              <ul>
                {items.map((item) => {
                  const style = typeIcons[item.type] ?? typeIcons.info
                  const Icon = style.icon

                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false)
                          if (item.coletaId) navigate(`/coletas/${item.coletaId}`)
                          else if (item.link) navigate(item.link)
                        }}
                        className={cn(
                          'flex w-full gap-3 border-b border-sand-100 px-4 py-3 text-left transition-colors',
                          'hover:bg-sand-50 dark:border-slate-800 dark:hover:bg-slate-800',
                          !item.isRead && 'bg-eco-50/60 dark:bg-eco-950/40',
                        )}
                      >
                        <Icon className={cn('mt-0.5 size-4 shrink-0', style.className)} aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-slate-900 dark:text-white">
                            {item.title}
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            {item.message}
                          </span>
                          <span className="mt-1 block text-[11px] text-slate-400 dark:text-slate-500">
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
