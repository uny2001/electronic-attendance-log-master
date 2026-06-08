import { useState } from 'react'
import type { ApiNotificationSetting } from '../../../types'
import { formatPersonName } from '../../../utils/view'
import { UserSearchSelect } from '../shared/UserSearchSelect'
import { formatNotificationChannels, getNotificationTypeLabel, notificationEventOptions } from './notificationLabels'

type NotificationSettingsPanelProps = {
  settings: ApiNotificationSetting[]
  submitting: boolean
  onSave: (payload: { userId: string; eventType: string; systemEnabled: boolean; emailEnabled: boolean }) => void
  onDelete: (setting: ApiNotificationSetting) => void
}

export function NotificationSettingsPanel({ settings, submitting, onSave, onDelete }: NotificationSettingsPanelProps) {
  const [userId, setUserId] = useState('')
  const [eventType, setEventType] = useState('medical_document')
  const [systemEnabled, setSystemEnabled] = useState(true)
  const [emailEnabled, setEmailEnabled] = useState(false)
  const canSave = Boolean(userId && eventType)

  return (
    <section className="admin-users-panel">
      <div className="admin-users-list-head">
        <div>
          <h4>Настройки каналов</h4>
          <p>Настройка применяется к выбранному пользователю и событию.</p>
        </div>
      </div>

      <div className="admin-notification-settings-layout">
        <div className="admin-users-form-section">
          <h5>Настроить</h5>
          <div className="admin-users-form-grid">
            <UserSearchSelect
              label="Пользователь"
              value={userId}
              emptyLabel="Выберите пользователя"
              placeholder="Фамилия или email пользователя"
              onChange={setUserId}
            />
            <label className="admin-users-field">
              <span>Событие</span>
              <select value={eventType} onChange={(event) => setEventType(event.target.value)}>
                {notificationEventOptions.map((event) => (
                  <option key={event.value} value={event.value}>
                    {event.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="admin-notification-channel-grid">
            <label className="admin-assignment-toggle">
              <input type="checkbox" checked={systemEnabled} onChange={(event) => setSystemEnabled(event.target.checked)} />
              <span>Система</span>
            </label>
            <label className="admin-assignment-toggle">
              <input type="checkbox" checked={emailEnabled} onChange={(event) => setEmailEnabled(event.target.checked)} />
              <span>Email</span>
            </label>
          </div>
          <div className="admin-users-actions">
            <button
              className="admin-users-primary"
              disabled={!canSave || submitting}
              onClick={() => onSave({ userId, eventType, systemEnabled, emailEnabled })}
            >
              {submitting ? 'Сохранение...' : 'Сохранить настройку'}
            </button>
          </div>
        </div>

        <div className="admin-users-table-wrap">
          <table className="admin-users-table admin-notification-settings-table">
            <thead>
              <tr>
                <th>Пользователь</th>
                <th>Событие</th>
                <th>Каналы</th>
                <th>Действие</th>
              </tr>
            </thead>
            <tbody>
              {settings.map((setting) => (
                <tr key={setting.id}>
                  <td>
                    <strong>{formatPersonName(setting.user)}</strong>
                    <small>{setting.user.email}</small>
                  </td>
                  <td>{getNotificationTypeLabel(setting.eventType)}</td>
                  <td>{formatNotificationChannels({ channelSystem: setting.systemEnabled, channelEmail: setting.emailEnabled })}</td>
                  <td>
                    <button className="admin-users-row-action" disabled={submitting} onClick={() => onDelete(setting)}>
                      Удалить
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {settings.length === 0 && (
            <div className="admin-users-empty">
              <h4>Настроек нет</h4>
              <p>Создайте настройку для пользователя и события.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
