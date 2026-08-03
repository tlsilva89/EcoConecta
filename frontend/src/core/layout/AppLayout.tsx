import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import type { IconType } from 'react-icons'
import {
  FiBarChart2,
  FiGrid,
  FiHome,
  FiLogOut,
  FiMenu,
  FiMoon,
  FiPackage,
  FiPlusCircle,
  FiSun,
  FiTruck,
  FiUser,
  FiUsers,
  FiX,
} from 'react-icons/fi'
import type { UserRole } from '@/core/models'
import { useAuth } from '@/core/shared/AuthContext'
import { useTheme } from '@/core/shared/ThemeContext'
import { cn, roleLabels } from '@/core/shared/formatters'
import { Avatar } from '@/core/components/Avatar'
import { useConfirm } from '@/core/components/ConfirmDialog'
import { NotificationBell } from './NotificationBell'
import { EcoLogo } from './EcoLogo'

interface NavItem {
  to: string
  label: string
  icon: IconType
  roles: UserRole[]
}

/** Menu unico, filtrado por perfil — evita divergencia entre navbar e sidebar. */
const navItems: NavItem[] = [
  { to: '/inicio', label: 'Inicio', icon: FiHome, roles: ['Residente'] },
  { to: '/coletas/nova', label: 'Agendar coleta', icon: FiPlusCircle, roles: ['Residente'] },
  { to: '/coletas', label: 'Minhas coletas', icon: FiPackage, roles: ['Residente'] },

  { to: '/coletor', label: 'Inicio', icon: FiHome, roles: ['Coletor'] },
  { to: '/mural', label: 'Mural de coletas', icon: FiGrid, roles: ['Coletor'] },
  { to: '/coletas', label: 'Minhas rotas', icon: FiTruck, roles: ['Coletor'] },

  { to: '/admin', label: 'Painel', icon: FiBarChart2, roles: ['AdminVoluntario'] },
  { to: '/admin/usuarios', label: 'Usuarios', icon: FiUsers, roles: ['AdminVoluntario'] },
  { to: '/coletas', label: 'Todas as coletas', icon: FiPackage, roles: ['AdminVoluntario'] },

  { to: '/perfil', label: 'Meu perfil', icon: FiUser, roles: ['Residente', 'Coletor', 'AdminVoluntario'] },
]

export function AppLayout() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const confirm = useConfirm()

  // Navegar fecha o menu mobile; sem isso a rota muda "atras" do overlay.
  useEffect(() => setMenuOpen(false), [location.pathname])

  if (!user) return null

  const items = navItems.filter((item) => item.roles.includes(user.role))

  const handleLogout = async () => {
    const confirmed = await confirm({
      title: 'Sair da conta?',
      description: 'Voce precisara informar e-mail e senha para entrar novamente.',
      confirmLabel: 'Sair',
      cancelLabel: 'Continuar conectado',
      tone: 'warning',
    })

    if (confirmed) {
      logout()
      navigate('/login')
    }
  }

  return (
    <div className="min-h-dvh lg:flex">
      {/*
        Sticky + h-dvh mantem a sidebar sempre inteira na tela. Sem isso ela
        acompanha a altura do conteudo e o botao "Sair" fica no fim da pagina,
        so alcancavel depois de rolar tudo.
      */}
      <aside className="hidden w-64 shrink-0 border-r border-sand-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col dark:border-slate-800 dark:bg-slate-900">
        <div className="shrink-0 px-5 py-6">
          <EcoLogo />
        </div>
        <SidebarNav items={items} />
        <SidebarFooter user={user} onLogout={handleLogout} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barra superior */}
        <header className="sticky top-0 z-30 border-b border-sand-200 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/85">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menu"
              className="grid size-10 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <FiMenu className="size-5" aria-hidden />
            </button>

            <div className="lg:hidden">
              <EcoLogo compact />
            </div>

            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
                className="grid size-10 place-items-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {theme === 'dark' ? <FiSun className="size-5" aria-hidden /> : <FiMoon className="size-5" aria-hidden />}
              </button>

              <NotificationBell />

              <Link
                to="/perfil"
                className="ml-1 flex items-center gap-2.5 rounded-xl p-1 pr-3 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Avatar name={user.name} photoUrl={user.photoUrl} size="sm" verified={user.isVerified} />
                <span className="hidden text-left sm:block">
                  <span className="block text-sm font-semibold leading-tight text-slate-900 dark:text-white">
                    {user.name.split(' ')[0]}
                  </span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">{roleLabels[user.role]}</span>
                </span>
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-6xl animate-fade-up">
            <Outlet />
          </div>
        </main>

        <footer className="border-t border-sand-200 px-4 py-5 text-center text-xs text-slate-400 sm:px-6 dark:border-slate-800 dark:text-slate-500">
          EcoConecta · Plataforma de conexao para reciclagem
        </footer>
      </div>

      {/* Menu lateral em telas pequenas */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
          />
          <div className="absolute left-0 top-0 flex h-full w-72 flex-col bg-white shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between px-5 py-6">
              <EcoLogo />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Fechar menu"
                className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <FiX className="size-5" aria-hidden />
              </button>
            </div>
            <SidebarNav items={items} />
            <SidebarFooter user={user} onLogout={handleLogout} />
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Decide qual item do menu fica destacado.
 *
 * Usamos Link em vez de NavLink justamente para ter uma unica fonte de verdade:
 * o casamento por prefixo do NavLink acende "Painel" (/admin) junto com
 * "Usuarios" (/admin/usuarios) e ainda marca aria-current nos dois.
 * Aqui a correspondencia e exata, com uma excecao: "/coletas" tambem representa
 * o detalhe "/coletas/:id" — mas nao "/coletas/nova", que tem item proprio.
 */
function isNavItemActive(to: string, pathname: string): boolean {
  if (to === '/coletas') return pathname === '/coletas' || /^\/coletas\/\d+$/.test(pathname)
  return pathname === to
}

function SidebarNav({ items }: { items: NavItem[] }) {
  const { pathname } = useLocation()

  return (
    <nav aria-label="Menu principal" className="flex-1 overflow-y-auto px-3">
      <ul className="space-y-1">
        {items.map(({ to, label, icon: Icon }) => {
          const active = isNavItemActive(to, pathname)

          return (
            <li key={`${to}-${label}`}>
              <Link
                to={to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-eco-50 text-eco-800 dark:bg-eco-950 dark:text-eco-200'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                )}
              >
                <Icon className="size-4.5 shrink-0" aria-hidden />
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function SidebarFooter({ user, onLogout }: { user: { name: string; email: string }; onLogout: () => void }) {
  return (
    <div className="shrink-0 border-t border-sand-200 p-3 dark:border-slate-800">
      <p className="truncate px-3 pb-2 text-xs text-slate-400 dark:text-slate-500">{user.email}</p>
      <button
        type="button"
        onClick={onLogout}
        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-300 dark:hover:bg-red-950 dark:hover:text-red-400"
      >
        <FiLogOut className="size-4.5" aria-hidden />
        Sair
      </button>
    </div>
  )
}
