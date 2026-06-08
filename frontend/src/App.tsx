import { useEffect, useState } from 'react'
import './App.css'
import { apiClient } from './api/client'
import { AppSidebar } from './components/layout/AppSidebar'
import { AppTopbar } from './components/layout/AppTopbar'
import { defaultView } from './data/mock'
import { AdminPage } from './pages/AdminPage'
import { JournalPage } from './pages/JournalPage'
import { LoginPage } from './pages/LoginPage'
import { NotificationsPage } from './pages/NotificationsPage'
import { ProfilePage } from './pages/ProfilePage'
import { ReportsPage } from './pages/ReportsPage'
import { StudentPage } from './pages/StudentPage'
import type { ApiAuthUser, ApiCurrentUser, View } from './types'
import { getTitle } from './utils/view'

function mapCurrentUser(user: ApiCurrentUser): ApiAuthUser {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    middleName: user.middleName,
    roles: user.roles.map((item) => item.role.code),
  }
}

function getDefaultView(user: ApiAuthUser): View {
  if (user.roles.includes('admin')) {
    return 'admin'
  }

  if (user.roles.includes('teacher') || user.roles.includes('curator')) {
    return 'journal'
  }

  if (user.roles.includes('student') || user.roles.includes('parent')) {
    return 'student'
  }

  return defaultView
}

function getAllowedView(user: ApiAuthUser | null, requestedView: View): View {
  if (!user) {
    return 'login'
  }

  if (requestedView === 'admin' && !user.roles.includes('admin')) {
    return getDefaultView(user)
  }

  if (requestedView === 'journal' && !user.roles.some((role) => ['admin', 'teacher', 'curator'].includes(role))) {
    return getDefaultView(user)
  }

  if (requestedView === 'reports' && !user.roles.some((role) => ['teacher', 'curator'].includes(role))) {
    return getDefaultView(user)
  }

  if (
    ['student', 'studentAttendance', 'studentDocuments', 'studentComments'].includes(requestedView) &&
    !user.roles.some((role) => ['curator', 'student', 'parent'].includes(role))
  ) {
    return getDefaultView(user)
  }

  return requestedView
}

function App() {
  const [view, setView] = useState<View>(defaultView)
  const [authUser, setAuthUser] = useState<ApiAuthUser | null>(null)
  const [authLoading, setAuthLoading] = useState(true)

  useEffect(() => {
    async function restoreSession() {
      if (!apiClient.getAuthToken()) {
        setAuthLoading(false)
        setView('login')
        return
      }

      try {
        const user = await apiClient.getMe()
        const mappedUser = mapCurrentUser(user)
        setAuthUser(mappedUser)
        setView(getDefaultView(mappedUser))
      } catch {
        apiClient.clearAuthToken()
        setAuthUser(null)
        setView('login')
      } finally {
        setAuthLoading(false)
      }
    }

    void restoreSession()
  }, [])

  function handleLoginSuccess(user: ApiAuthUser) {
    setAuthUser(user)
    setView(getDefaultView(user))
  }

  function handleLogout() {
    apiClient.clearAuthToken()
    setAuthUser(null)
    setView('login')
  }

  const currentView = authUser ? getAllowedView(authUser, view) : 'login'

  if (authLoading) {
    return (
      <main className="login-main">
        <section className="screen">
          <div className="panel empty-state">Восстанавливаем сессию...</div>
        </section>
      </main>
    )
  }

  if (currentView === 'login') {
    return (
      <main className="login-main">
        <LoginPage onLoginSuccess={handleLoginSuccess} />
      </main>
    )
  }

  return (
    <div className="app-shell">
      <AppSidebar
        view={currentView}
        isAuthenticated={Boolean(authUser)}
        roleCodes={authUser?.roles}
        onChangeView={setView}
      />

      <main className="main">
        <AppTopbar title={getTitle(currentView)} user={authUser} onOpenProfile={() => setView('profile')} onLogout={handleLogout} />

        {currentView === 'journal' ? (
          <JournalPage currentUser={authUser} />
        ) : currentView === 'student' ? (
          <StudentPage currentUser={authUser} mode="overview" />
        ) : currentView === 'studentAttendance' ? (
          <StudentPage currentUser={authUser} mode="attendance" />
        ) : currentView === 'studentDocuments' ? (
          <StudentPage currentUser={authUser} mode="documents" />
        ) : currentView === 'studentComments' ? (
          <StudentPage currentUser={authUser} mode="comments" />
        ) : currentView === 'reports' ? (
          <ReportsPage currentUser={authUser} />
        ) : currentView === 'admin' ? (
          <AdminPage currentUser={authUser} />
        ) : currentView === 'profile' ? (
          <ProfilePage currentUser={authUser} />
        ) : (
          <NotificationsPage currentUser={authUser} />
        )}
      </main>
    </div>
  )
}

export default App
