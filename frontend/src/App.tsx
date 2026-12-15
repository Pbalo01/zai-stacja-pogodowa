import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { RequireAuth } from './auth/RequireAuth'
import { Layout } from './components/Layout'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'

const AdminLayout = lazy(() => import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })))
const SeriesAdminPage = lazy(() => import('./pages/admin/SeriesAdminPage').then((m) => ({ default: m.SeriesAdminPage })))
const SensorsAdminPage = lazy(() => import('./pages/admin/SensorsAdminPage').then((m) => ({ default: m.SensorsAdminPage })))
const AccountPage = lazy(() => import('./pages/admin/AccountPage').then((m) => ({ default: m.AccountPage })))

const loading = (
  <p className="status" role="status">
    Ładowanie…
  </p>
)

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route
          path="admin"
          element={
            <RequireAuth>
              <Suspense fallback={loading}>
                <AdminLayout />
              </Suspense>
            </RequireAuth>
          }
        >
          <Route index element={<Navigate to="serie" replace />} />
          <Route path="serie" element={<SeriesAdminPage />} />
          <Route path="czujniki" element={<SensorsAdminPage />} />
          <Route path="konto" element={<AccountPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
