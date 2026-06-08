import { useState } from 'react'
import type { ApiRole } from '../../../types'
import { mapRoleLabel } from '../../../utils/view'
import { GroupSearchSelect } from '../shared/GroupSearchSelect'
import { UserSearchSelect } from '../shared/UserSearchSelect'

type RecipientMode = 'user' | 'group' | 'role'

type NotificationSenderProps = {
  roles: ApiRole[]
  submitting: boolean
  onSend: (payload: {
    recipientUserIds?: string[]
    groupIds?: string[]
    roleCodes?: string[]
    type: string
    title: string
    message: string
    channelSystem: boolean
    channelEmail: boolean
  }) => void
}

export function NotificationSender({ roles, submitting, onSend }: NotificationSenderProps) {
  const [recipientMode, setRecipientMode] = useState<RecipientMode>('user')
  const [recipientId, setRecipientId] = useState('')
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [channelSystem, setChannelSystem] = useState(true)
  const [channelEmail, setChannelEmail] = useState(false)

  const canSend = Boolean(recipientId && title.trim() && message.trim() && (channelSystem || channelEmail))

  function changeRecipientMode(nextMode: RecipientMode) {
    setRecipientMode(nextMode)
    setRecipientId('')
  }

  function send() {
    const basePayload = {
      type: 'manual',
      title: title.trim(),
      message: message.trim(),
      channelSystem,
      channelEmail,
    }

    if (recipientMode === 'user') onSend({ ...basePayload, recipientUserIds: [recipientId] })
    if (recipientMode === 'group') onSend({ ...basePayload, groupIds: [recipientId] })
    if (recipientMode === 'role') onSend({ ...basePayload, roleCodes: [recipientId] })
  }

  return (
    <section className="admin-users-panel">
      <div className="admin-users-list-head">
        <div>
          <h4>Отправить уведомление</h4>
          <p>Выберите один способ отправки и проверьте текст перед отправкой.</p>
        </div>
      </div>

      <div className="admin-notification-send-grid">
        <div className="admin-users-form-section">
          <h5>Получатели</h5>
          <div className="admin-structure-tabs admin-notification-recipient-tabs">
            <button className={recipientMode === 'user' ? 'active' : ''} onClick={() => changeRecipientMode('user')}>
              Пользователь
            </button>
            <button className={recipientMode === 'group' ? 'active' : ''} onClick={() => changeRecipientMode('group')}>
              Группа
            </button>
            <button className={recipientMode === 'role' ? 'active' : ''} onClick={() => changeRecipientMode('role')}>
              Роль
            </button>
          </div>

          {recipientMode === 'user' ? (
            <UserSearchSelect
              label="Кому"
              value={recipientId}
              emptyLabel="Выберите получателя"
              placeholder="Фамилия или email получателя"
              onChange={setRecipientId}
            />
          ) : recipientMode === 'group' ? (
            <GroupSearchSelect
              label="Кому"
              value={recipientId}
              emptyLabel="Выберите группу"
              placeholder="Название группы"
              onChange={setRecipientId}
            />
          ) : (
            <label className="admin-users-field">
              <span>Кому</span>
              <select value={recipientId} onChange={(event) => setRecipientId(event.target.value)}>
                <option value="">Выберите получателя</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.code}>
                    {mapRoleLabel(role.code)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="admin-users-form-section">
          <h5>Сообщение</h5>
          <div className="admin-users-form-grid">
            <label className="admin-users-field admin-documents-comment">
              <span>Заголовок</span>
              <input value={title} onChange={(event) => setTitle(event.target.value)} />
            </label>
            <label className="admin-users-field admin-documents-comment">
              <span>Текст</span>
              <textarea value={message} onChange={(event) => setMessage(event.target.value)} />
            </label>
          </div>
        </div>

        <div className="admin-users-form-section">
          <h5>Каналы</h5>
          <div className="admin-notification-channel-grid">
            <label className="admin-assignment-toggle">
              <input type="checkbox" checked={channelSystem} onChange={(event) => setChannelSystem(event.target.checked)} />
              <span>Система</span>
            </label>
            <label className="admin-assignment-toggle">
              <input type="checkbox" checked={channelEmail} onChange={(event) => setChannelEmail(event.target.checked)} />
              <span>Email</span>
            </label>
          </div>
        </div>
      </div>

      <div className="admin-users-actions">
        <button className="admin-users-primary" disabled={!canSend || submitting} onClick={send}>
          {submitting ? 'Отправка...' : 'Отправить'}
        </button>
      </div>
    </section>
  )
}
