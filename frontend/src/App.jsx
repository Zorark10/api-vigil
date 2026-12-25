import { useCallback, useState } from 'react'
import { useHashRoute, usePolling, navigate } from './lib/hooks.js'
import { getIncidents } from './lib/api.js'
import { AuthProvider, useAuth } from './lib/auth-context.jsx'
import { MonitorsPage } from './pages/monitors-page.jsx'
import { MonitorDetailPage } from './pages/monitor-detail-page.jsx'
import { IncidentsPage } from './pages/incidents-page.jsx'
import { NotificationsPage } from './pages/notifications-page.jsx'
import { LoginPage } from './components/login-page.jsx'
import { RegisterPage } from './components/register-page.jsx'
import { Brand, Icon } from './components/mark.jsx'

function AuthGate() {
  const { user, initializing } = useAuth()
  const route = useHashRoute()

  if (initializing) {
    return (
      <div className="login-wrap" aria-busy="true">
        <p className="page-note">Checking session…</p>
      </div>
    )
  }

  if (!user) {
    return route.name === 'register' ? <RegisterPage /> : <LoginPage />
  }

  return <Dashboard key={user.username} route={route} user={user} />
}

function Dashboard({ route, user }) {
  const { logout } = useAuth()
  const [openIncidents, setOpenIncidents] = useState([])


  const loadOpen = useCallback(async () => {
    try {
      const open = await getIncidents('OPEN', 0, 50)
      setOpenIncidents(open.content ?? [])
    } catch {
      /* silent — nav count is decorative */
    }
  }, [])

  usePolling(loadOpen, 10000)

  return <Workspace route={route} user={user} openIncidents={openIncidents} logout={logout} />
}

export function Workspace({ route, user, openIncidents, logout }) {
  const section = ['incidents', 'notifications'].includes(route.name) ? route.name : 'monitors'
  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Product navigation">
        <Brand />
        <nav className="nav" aria-label="Workspace">
          {['Monitors', 'Incidents', 'Notifications'].map(label => {
            const key = label.toLowerCase()
            return (
              <a key={key} aria-current={section === key ? 'page' : undefined}
                href={key === 'monitors' ? '#/' : '#/' + key} className="nav-item">
                <Icon name={label} />{label}
                {key === 'incidents' && openIncidents.length > 0 &&
                  <span className="nav-count" aria-label={openIncidents.length + ' open'}>{openIncidents.length}</span>}
              </a>
            )
          })}
        </nav>
        <div className="sidebar-user">
          <span className="user-avatar" aria-hidden="true">{(user.username || 'U').slice(0, 1).toUpperCase()}</span>
          <span className="sidebar-user-name mono" title={user.username}>{user.username}</span>
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={() => { logout(); navigate('#/login') }}
          >
            Sign out
          </button>
        </div>
      </aside>
      <main className="sheet" id="content">
        <div className="topline">
          <span>{user.username}</span> / <a href={section === 'monitors' ? '#/' : '#/' + section}>{section}</a>
          {route.name === 'monitor-detail' && ' / Details'}
        </div>
        {route.name === 'monitor-detail' ? (
          <MonitorDetailPage key={route.id} id={route.id} />
        ) : route.name === 'incidents' ? (
          <IncidentsPage />
        ) : route.name === 'notifications' ? (
          <NotificationsPage />
        ) : (
          <MonitorsPage openIncidents={openIncidents} />
        )}
      </main>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  )
}
