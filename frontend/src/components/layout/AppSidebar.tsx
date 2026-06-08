import type { View } from '../../types'

type AppSidebarProps = {
  view: View
  isAuthenticated: boolean
  roleCodes?: string[]
  onChangeView: (view: View) => void
}

export function AppSidebar({ view, isAuthenticated, roleCodes = [], onChangeView }: AppSidebarProps) {
  const canSeeJournal = roleCodes.some((role) => ['admin', 'teacher', 'curator'].includes(role))
  const canSeeReports = roleCodes.some((role) => ['teacher', 'curator'].includes(role))
  const canSeeAdmin = roleCodes.includes('admin')
  const canSeeStudent = roleCodes.some((role) => ['curator', 'student', 'parent'].includes(role))
  const studentSectionLabel = roleCodes.includes('curator') ? 'Группа' : 'Обзор'

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">EA</div>
        <div>
          <p className="kicker">Электронный журнал</p>
          <h1>Колледж</h1>
        </div>
      </div>

      <nav className="menu" aria-label="Основные разделы">
        {!isAuthenticated && (
          <button className={view === 'login' ? 'menu-item active' : 'menu-item'} onClick={() => onChangeView('login')}>
            Вход
          </button>
        )}

        {isAuthenticated && (
          <>
            {canSeeJournal && (
              <button
                className={view === 'journal' ? 'menu-item active' : 'menu-item'}
                onClick={() => onChangeView('journal')}
              >
                Журнал
              </button>
            )}
            {canSeeStudent && (
              <>
                <button
                  className={view === 'student' ? 'menu-item active' : 'menu-item'}
                  onClick={() => onChangeView('student')}
                >
                  {studentSectionLabel}
                </button>
                <button
                  className={view === 'studentAttendance' ? 'menu-item active' : 'menu-item'}
                  onClick={() => onChangeView('studentAttendance')}
                >
                  Посещаемость
                </button>
                <button
                  className={view === 'studentDocuments' ? 'menu-item active' : 'menu-item'}
                  onClick={() => onChangeView('studentDocuments')}
                >
                  Справки
                </button>
                <button
                  className={view === 'studentComments' ? 'menu-item active' : 'menu-item'}
                  onClick={() => onChangeView('studentComments')}
                >
                  Комментарии
                </button>
              </>
            )}
            {canSeeReports && (
              <button
                className={view === 'reports' ? 'menu-item active' : 'menu-item'}
                onClick={() => onChangeView('reports')}
              >
                Отчёты
              </button>
            )}
            {canSeeAdmin && (
              <button
                className={view === 'admin' ? 'menu-item active' : 'menu-item'}
                onClick={() => onChangeView('admin')}
              >
                Администрирование
              </button>
            )}
            <button
              className={view === 'profile' ? 'menu-item active' : 'menu-item'}
              onClick={() => onChangeView('profile')}
            >
              Профиль
            </button>
          </>
        )}
      </nav>
    </aside>
  )
}
