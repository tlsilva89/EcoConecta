import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import type { UserRole } from '@/core/models'
import { useAuth } from '@/core/shared/AuthContext'
import { getHomeRoute } from '@/core/shared/formatters'
import { Spinner } from '@/core/components/Feedback'

/**
 * Guarda de rota autenticada. As permissoes reais vivem no backend (RBAC por
 * claim); aqui apenas evitamos exibir telas que o usuario nao poderia usar.
 */
export function RequireAuth({ children, roles }: { children: ReactNode; roles?: UserRole[] }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Spinner label="Carregando..." />
      </div>
    )
  }

  if (!user) {
    // Guardamos a rota de origem para retomar apos o login.
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={getHomeRoute(user.role)} replace />
  }

  return <>{children}</>
}

/** Impede que quem ja esta logado volte para as telas de login/cadastro. */
export function RedirectIfAuthenticated({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Spinner label="Carregando..." />
      </div>
    )
  }

  if (user) return <Navigate to={getHomeRoute(user.role)} replace />

  return <>{children}</>
}
