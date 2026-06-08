import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../api/client'
import type { ApiAuthUser, ApiNotification, ApiNotificationSetting, ApiUser } from '../types'
import { formatNotificationChannels, formatPersonName } from '../utils/view'

type NotificationsPageProps = {
  currentUser: ApiAuthUser | null
}

export function NotificationsPage({ currentUser }: NotificationsPageProps) {
  const [users, setUsers] = useState<ApiUser[]>([])
  const [selectedUserId, setSelectedUserId] = useState('')
  const [notifications, setNotifications] = useState<ApiNotification[]>([])
  const [settings, setSettings] = useState<ApiNotificationSetting[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const isStaff = Boolean(
    currentUser && currentUser.roles.some((role) => ['teacher', 'curator'].includes(role)),
  )

  useEffect(() => {
    void loadUsers()
  }, [currentUser?.id])

  useEffect(() => {
    if (!selectedUserId) {
      setNotifications([])
      setSettings([])
      return
    }

    void loadNotifications(selectedUserId)
  }, [selectedUserId])

  const activeUser = useMemo(
    () => users.find((user) => user.id === selectedUserId),
    [selectedUserId, users],
  )

  async function loadUsers() {
    try {
      setLoading(true)
      setError('')

      if (isStaff) {
        const data = await apiClient.listUsers()
        setUsers(data)
        const preferred = data.find((user) => user.id === currentUser?.id) ?? data[0]
        if (preferred) {
          setSelectedUserId(preferred.id)
        }
      } else if (currentUser) {
        const me = await apiClient.getMe()
        const current: ApiUser = {
          id: me.id,
          email: me.email,
          phone: me.phone,
          firstName: me.firstName,
          lastName: me.lastName,
          middleName: me.middleName,
          studentProfile: me.studentProfile ?? null,
        }
        setUsers([current])
        setSelectedUserId(current.id)
      }
    } catch {
      setError('Не удалось загрузить пользователей для центра уведомлений.')
    } finally {
      setLoading(false)
    }
  }

  async function loadNotifications(userId: string) {
    try {
      setLoading(true)
      setError('')
      const [notificationData, settingsData] = await Promise.all([
        apiClient.listNotifications(userId),
        apiClient.listNotificationSettings(userId),
      ])

      setNotifications(notificationData)
      setSettings(settingsData)
    } catch {
      setError('Не удалось загрузить уведомления или настройки рассылки.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="screen">
      <div className="content-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Лента уведомлений</h3>
              <p className="panel-subtitle">Уведомления и настройки читаются из реальной базы данных.</p>
            </div>

            {isStaff ? (
              <select
                className="session-select"
                value={selectedUserId}
                onChange={(event) => setSelectedUserId(event.target.value)}
              >
                {users.length === 0 && <option value="">Нет пользователей</option>}
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {formatPersonName(user)}
                  </option>
                ))}
              </select>
            ) : (
              activeUser && <span className="tag neutral">{formatPersonName(activeUser)}</span>
            )}
          </div>

          {error && <div className="inline-alert error">{error}</div>}

          {loading && notifications.length === 0 ? (
            <div className="empty-state">Загрузка уведомлений...</div>
          ) : notifications.length === 0 ? (
            <div className="empty-state">
              <p>Для выбранного пользователя уведомлений пока нет.</p>
              <p>Они появятся после работы со справками, комментариями или посещаемостью.</p>
            </div>
          ) : (
            <div className="notification-list">
              {notifications.map((item) => (
                <article className="notification-card" key={item.id}>
                  <div className="notification-mark">!</div>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.message}</p>
                    <span className="meta">
                      {item.type} • {formatNotificationChannels(item)} •{' '}
                      {new Date(item.createdAt).toLocaleString('ru-RU')}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="panel side-panel">
          <h3>Настройки рассылки</h3>
          {activeUser && <p className="panel-subtitle">Пользователь: {formatPersonName(activeUser)}</p>}

          {loading && settings.length === 0 ? (
            <div className="empty-state">Загрузка настроек...</div>
          ) : settings.length === 0 ? (
            <div className="empty-state">Настройки уведомлений пока не заполнены.</div>
          ) : (
            settings.map((setting) => (
              <div className="setting" key={setting.id}>
                <span>{setting.eventType}</span>
                <span className={`switch ${setting.systemEnabled || setting.emailEnabled ? 'on' : 'off'}`}>
                  {setting.systemEnabled || setting.emailEnabled ? 'Вкл' : 'Выкл'}
                </span>
              </div>
            ))
          )}
        </aside>
      </div>
    </section>
  )
}
