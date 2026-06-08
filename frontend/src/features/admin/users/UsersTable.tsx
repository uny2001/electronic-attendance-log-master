import type { ApiUser } from '../../../types'
import { formatPersonName, mapRoleLabel } from '../../../utils/view'

type UsersTableProps = {
  users: ApiUser[]
  selectedUserId: string
  loading: boolean
  page: number
  totalPages: number
  pageRange: string
  onSelectUser: (user: ApiUser) => void
  onCreateUser: () => void
  onPageChange: (page: number) => void
}

function getRoleNames(user: ApiUser) {
  return user.roles?.map((item) => mapRoleLabel(item.role.code)).join(', ') || 'Без роли'
}

function getStatusLabel(status?: ApiUser['status']) {
  if (status === 'INACTIVE') return 'Отключен'
  if (status === 'BLOCKED') return 'Заблокирован'
  return 'Активен'
}

export function UsersTable({
  users,
  selectedUserId,
  loading,
  page,
  totalPages,
  pageRange,
  onSelectUser,
  onCreateUser,
  onPageChange,
}: UsersTableProps) {
  return (
    <section className="admin-users-panel admin-users-list-panel">
      <div className="admin-users-list-head">
        <div>
          <h4>Пользователи</h4>
          <p>{pageRange}</p>
        </div>
        <button className="admin-users-primary" onClick={onCreateUser}>
          Создать
        </button>
      </div>

      <div className="admin-users-table-wrap">
        <table className="admin-users-table">
          <thead>
            <tr>
              <th>ФИО</th>
              <th>Контакты</th>
              <th>Роли</th>
              <th>Статус аккаунта</th>
              <th>Действие</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr
                key={user.id}
                className={selectedUserId === user.id ? 'selected' : ''}
                onClick={() => onSelectUser(user)}
              >
                <td>
                  <strong>{formatPersonName(user)}</strong>
                </td>
                <td>
                  <strong>{user.email}</strong>
                  <small>{user.phone || 'Телефон не указан'}</small>
                </td>
                <td>{getRoleNames(user)}</td>
                <td>
                  <span className={`admin-users-status ${user.status ?? 'ACTIVE'}`}>{getStatusLabel(user.status)}</span>
                </td>
                <td>
                  <button
                    className="admin-users-row-action"
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      onSelectUser(user)
                    }}
                  >
                    Открыть
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && users.length === 0 && (
          <div className="admin-users-empty">
            <h4>Пользователи не найдены</h4>
            <p>Измените фильтры или создайте новую учетную запись.</p>
          </div>
        )}

        {loading && <div className="admin-users-loading">Загрузка пользователей...</div>}
      </div>

      <div className="admin-users-pagination">
        <button disabled={page <= 1 || loading} onClick={() => onPageChange(page - 1)}>
          Назад
        </button>
        <span>
          Страница {page} из {Math.max(totalPages, 1)}
        </span>
        <button disabled={page >= totalPages || loading} onClick={() => onPageChange(page + 1)}>
          Вперед
        </button>
      </div>
    </section>
  )
}
