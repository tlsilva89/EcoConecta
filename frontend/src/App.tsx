import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider, useAuth } from '@/core/shared/AuthContext'
import { ThemeProvider, useTheme } from '@/core/shared/ThemeContext'
import { ConfirmProvider } from '@/core/components/ConfirmDialog'
import { AppLayout } from '@/core/layout/AppLayout'
import { RedirectIfAuthenticated, RequireAuth } from '@/routes/guards'
import { getHomeRoute } from '@/core/shared/formatters'

import { LoginPage } from '@/pages/auth/LoginPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { RecoverPasswordPage } from '@/pages/auth/RecoverPasswordPage'
import { ResidenteDashboardPage } from '@/pages/residente/ResidenteDashboardPage'
import { NovaColetaPage } from '@/pages/residente/NovaColetaPage'
import { ColetasListPage } from '@/pages/coletas/ColetasListPage'
import { ColetaDetailPage } from '@/pages/coletas/ColetaDetailPage'
import { ColetorDashboardPage } from '@/pages/coletor/ColetorDashboardPage'
import { MuralPage } from '@/pages/coletor/MuralPage'
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage'
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage'
import { PerfilPage } from '@/pages/PerfilPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ConfirmProvider>
            <AppToaster />

            <Routes>
              {/* Publicas */}
              <Route
                path="/login"
                element={
                  <RedirectIfAuthenticated>
                    <LoginPage />
                  </RedirectIfAuthenticated>
                }
              />
              <Route
                path="/cadastro"
                element={
                  <RedirectIfAuthenticated>
                    <RegisterPage />
                  </RedirectIfAuthenticated>
                }
              />
              <Route
                path="/recuperar-senha"
                element={
                  <RedirectIfAuthenticated>
                    <RecoverPasswordPage />
                  </RedirectIfAuthenticated>
                }
              />

              {/* Autenticadas — o layout aplica a navegacao por perfil */}
              <Route
                element={
                  <RequireAuth>
                    <AppLayout />
                  </RequireAuth>
                }
              >
                <Route
                  path="/inicio"
                  element={
                    <RequireAuth roles={['Residente']}>
                      <ResidenteDashboardPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/coletas/nova"
                  element={
                    <RequireAuth roles={['Residente']}>
                      <NovaColetaPage />
                    </RequireAuth>
                  }
                />

                <Route
                  path="/coletor"
                  element={
                    <RequireAuth roles={['Coletor']}>
                      <ColetorDashboardPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/mural"
                  element={
                    <RequireAuth roles={['Coletor']}>
                      <MuralPage />
                    </RequireAuth>
                  }
                />

                <Route
                  path="/admin"
                  element={
                    <RequireAuth roles={['AdminVoluntario']}>
                      <AdminDashboardPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/admin/usuarios"
                  element={
                    <RequireAuth roles={['AdminVoluntario']}>
                      <AdminUsersPage />
                    </RequireAuth>
                  }
                />

                {/* Compartilhadas pelos tres perfis */}
                <Route path="/coletas" element={<ColetasListPage />} />
                <Route path="/coletas/:id" element={<ColetaDetailPage />} />
                <Route path="/perfil" element={<PerfilPage />} />
              </Route>

              <Route path="/" element={<HomeRedirect />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </ConfirmProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}

/** A raiz leva cada perfil ao seu painel; visitante vai para o login. */
function HomeRedirect() {
  const { user, loading } = useAuth()
  if (loading) return null
  return <Navigate to={user ? getHomeRoute(user.role) : '/login'} replace />
}

/** Os toasts precisam acompanhar o tema escolhido. */
function AppToaster() {
  const { theme } = useTheme()
  return <Toaster position="top-right" richColors closeButton theme={theme} duration={4500} />
}

export default App
