import type { ApiNotification } from '../../../types'
import { formatPersonName } from '../../../utils/view'
import { UserSearchSelect } from '../shared/UserSearchSelect'
import { formatDateTime, formatNotificationChannels, getNotificationTypeLabel, readStatusOptions } from './notificationLabels'
import type { NotificationFilters } from './useNotificationsAdmin'

type NotificationJournalProps = {
  filters: NotificationFilters
  notifications: ApiNotification[]
  selectedNotificationId: string
  loading: boolean
  page: number
  totalPages: number
  pageRange: string
  onFiltersChange: (patch: Partial<NotificationFilters>) => void
  onSelectNotification: (notification: ApiNotification) => void
  onMarkRead: (notification: ApiNotification) => void
  onDelete: (notification: ApiNotification) => void
  onPageChange: (page: number) => void
}

export function NotificationJournal({
  filters,
  notifications,
  selectedNotificationId,
  loading,
  page,
  totalPages,
  pageRange,
  onFiltersChange,
  onSelectNotification,
  onMarkRead,
  onDelete,
  onPageChange,
}: NotificationJournalProps) {
  return (
    <>
      <section className="admin-users-filters" aria-label="Фильтры уведомлений">
        <UserSearchSelect
          label="Получатель"
          value={filters.recipientUserId}
          emptyLabel="Все получатели"
          placeholder="Фамилия или email получателя"
          onChange={(recipientUserId) => onFiltersChange({ recipientUserId })}
        />

        <label className="admin-users-field">
          <span>Тип</span>
          <select value={filters.type} onChange={(event) => onFiltersChange({ type: event.target.value })}>
            <option value="">Все типы</option>
            <option value="manual">Вручную</option>
            <option value="medical_document">Справки</option>
            <option value="teacher_comment">Комментарии</option>
            <option value="attendance_record">Посещаемость</option>
          </select>
        </label>

        <label className="admin-users-field">
          <span>Статус</span>
          <select value={filters.readStatus} onChange={(event) => onFiltersChange({ readStatus: event.target.value as NotificationFilters['readStatus'] })}>
            {readStatusOptions.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="admin-users-panel admin-users-list-panel">
        <div className="admin-users-list-head">
          <div>
            <h4>Журнал уведомлений</h4>
            <p>{pageRange}</p>
          </div>
        </div>

        <div className="admin-users-table-wrap">
          <table className="admin-users-table admin-notifications-table">
            <thead>
              <tr>
                <th>Получатель</th>
                <th>Заголовок</th>
                <th>Тип</th>
                <th>Каналы</th>
                <th>Статус</th>
                <th>Дата</th>
                <th>Действие</th>
              </tr>
            </thead>
            <tbody>
              {notifications.map((notification) => (
                <tr
                  key={notification.id}
                  className={selectedNotificationId === notification.id ? 'selected' : ''}
                  onClick={() => onSelectNotification(notification)}
                >
                  <td>
                    <strong>{formatPersonName(notification.recipient)}</strong>
                    <small>{notification.recipient.email}</small>
                  </td>
                  <td>
                    <strong>{notification.title}</strong>
                    <small>{notification.message}</small>
                  </td>
                  <td>{getNotificationTypeLabel(notification.type)}</td>
                  <td>{formatNotificationChannels(notification)}</td>
                  <td>
                    <span className={`admin-users-status ${notification.isRead ? 'INACTIVE' : 'PENDING'}`}>
                      {notification.isRead ? 'Прочитано' : 'Новое'}
                    </span>
                  </td>
                  <td>{formatDateTime(notification.createdAt)}</td>
                  <td>
                    <div className="admin-notification-actions">
                      {!notification.isRead && (
                        <button
                          className="admin-users-row-action"
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            onMarkRead(notification)
                          }}
                        >
                          Прочитано
                        </button>
                      )}
                      <button
                        className="admin-users-row-action"
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          onDelete(notification)
                        }}
                      >
                        Удалить
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!loading && notifications.length === 0 && (
            <div className="admin-users-empty">
              <h4>Уведомления не найдены</h4>
              <p>Измените фильтры или проверьте другой статус.</p>
            </div>
          )}

          {loading && <div className="admin-users-loading">Загрузка уведомлений...</div>}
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
    </>
  )
}
