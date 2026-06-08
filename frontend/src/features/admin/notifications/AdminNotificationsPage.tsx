import { useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiNotification, ApiNotificationSetting } from '../../../types'
import { NotificationJournal } from './NotificationJournal'
import { NotificationSender } from './NotificationSender'
import { NotificationSettingsPanel } from './NotificationSettingsPanel'
import type { NotificationMode } from './useNotificationsAdmin'
import { useNotificationsAdmin } from './useNotificationsAdmin'

type BulkNotificationPayload = {
  recipientUserIds?: string[]
  groupIds?: string[]
  roleCodes?: string[]
  type: string
  title: string
  message: string
  channelSystem: boolean
  channelEmail: boolean
}

const tabs: Array<{ id: NotificationMode; title: string }> = [
  { id: 'journal', title: 'Журнал' },
  { id: 'send', title: 'Отправить' },
  { id: 'settings', title: 'Настройки' },
]

export function AdminNotificationsPage() {
  const {
    error,
    filters,
    loading,
    mode,
    notificationsResult,
    page,
    pageRange,
    refresh,
    roles,
    setFilters,
    setMode,
    setPage,
    settings,
  } = useNotificationsAdmin()

  const [selectedNotification, setSelectedNotification] = useState<ApiNotification | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')

  function changeMode(nextMode: NotificationMode) {
    setMode(nextMode)
    setMessage('')
    setActionError('')
    setSelectedNotification(null)
  }

  function updateFilters(patch: Partial<typeof filters>) {
    setFilters((current) => ({ ...current, ...patch }))
    setMessage('')
    setActionError('')
  }

  async function markRead(notification: ApiNotification) {
    try {
      setSubmitting(true)
      setActionError('')
      await apiClient.updateNotification(notification.id, { isRead: true })
      setMessage('Уведомление отмечено прочитанным.')
      refresh()
    } catch {
      setActionError('Не получилось изменить уведомление. Попробуйте еще раз.')
    } finally {
      setSubmitting(false)
    }
  }

  async function deleteNotification(notification: ApiNotification) {
    if (!window.confirm(`Удалить уведомление "${notification.title}"?`)) return

    try {
      setSubmitting(true)
      setActionError('')
      await apiClient.deleteNotification(notification.id)
      setMessage('Уведомление удалено.')
      if (selectedNotification?.id === notification.id) setSelectedNotification(null)
      refresh()
    } catch {
      setActionError('Не получилось удалить уведомление. Попробуйте еще раз.')
    } finally {
      setSubmitting(false)
    }
  }

  async function sendNotification(payload: BulkNotificationPayload) {
    try {
      setSubmitting(true)
      setMessage('')
      setActionError('')
      const result = await apiClient.createBulkNotification(payload)
      setMessage(`Уведомление отправлено. Получателей: ${result.count}.`)
      refresh()
    } catch {
      setActionError('Не получилось отправить уведомление. Проверьте данные и попробуйте еще раз.')
    } finally {
      setSubmitting(false)
    }
  }

  async function saveSetting(payload: {
    userId: string
    eventType: string
    systemEnabled: boolean
    emailEnabled: boolean
  }) {
    try {
      setSubmitting(true)
      setMessage('')
      setActionError('')
      await apiClient.upsertNotificationSetting(payload)
      setMessage('Настройка сохранена.')
      refresh()
    } catch {
      setActionError('Не получилось сохранить настройку. Проверьте данные и попробуйте еще раз.')
    } finally {
      setSubmitting(false)
    }
  }

  async function deleteSetting(setting: ApiNotificationSetting) {
    if (!window.confirm('Удалить настройку уведомлений?')) return

    try {
      setSubmitting(true)
      setActionError('')
      await apiClient.deleteNotificationSetting(setting.id)
      setMessage('Настройка удалена.')
      refresh()
    } catch {
      setActionError('Не получилось удалить настройку. Попробуйте еще раз.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="admin-users-screen">
      <div className="admin-users-head">
        <div>
          <p className="admin-feature-eyebrow">Уведомления</p>
          <h4>Рассылки и настройки</h4>
          <p>Просматривайте уведомления, отправляйте сообщения и управляйте каналами доставки.</p>
        </div>
      </div>

      <div className="admin-structure-tabs">
        {tabs.map((tab) => (
          <button key={tab.id} className={mode === tab.id ? 'active' : ''} onClick={() => changeMode(tab.id)}>
            {tab.title}
          </button>
        ))}
      </div>

      {(error || actionError) && <div className="admin-users-alert error">{actionError || error}</div>}
      {message && <div className="admin-users-alert success">{message}</div>}

      {mode === 'journal' ? (
        <NotificationJournal
          filters={filters}
          notifications={notificationsResult.items}
          selectedNotificationId={selectedNotification?.id ?? ''}
          loading={loading || submitting}
          page={page}
          totalPages={notificationsResult.totalPages}
          pageRange={pageRange}
          onFiltersChange={updateFilters}
          onSelectNotification={setSelectedNotification}
          onMarkRead={(notification) => void markRead(notification)}
          onDelete={(notification) => void deleteNotification(notification)}
          onPageChange={setPage}
        />
      ) : mode === 'send' ? (
        <NotificationSender
          roles={roles}
          submitting={submitting}
          onSend={(payload) => void sendNotification(payload)}
        />
      ) : (
        <NotificationSettingsPanel
          settings={settings}
          submitting={submitting}
          onSave={(payload) => void saveSetting(payload)}
          onDelete={(setting) => void deleteSetting(setting)}
        />
      )}
    </section>
  )
}
