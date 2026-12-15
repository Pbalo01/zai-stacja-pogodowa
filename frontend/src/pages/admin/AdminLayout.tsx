import { Suspense } from 'react'
import { NavLink, Outlet } from 'react-router'

const SECTIONS = [
  { path: '/admin/serie', label: 'Serie' },
  { path: '/admin/czujniki', label: 'Czujniki' },
  { path: '/admin/konto', label: 'Konto' },
]

export function AdminLayout() {
  return (
    <div className="admin">
      <h1>Administracja</h1>
      <nav aria-label="Sekcje administracji" className="tabs-nav">
        <ul>
          {SECTIONS.map((section) => (
            <li key={section.path}>
              <NavLink to={section.path}>{section.label}</NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <Suspense
        fallback={
          <p className="status" role="status">
            Ładowanie…
          </p>
        }
      >
        <Outlet />
      </Suspense>
    </div>
  )
}
