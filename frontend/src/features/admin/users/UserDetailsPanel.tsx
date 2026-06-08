import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiRole, ApiUser } from '../../../types'
import { formatPersonName, mapRoleLabel } from '../../../utils/view'
import { emptyUserForm, userToForm, validateUserForm, type UserFormState } from './userValidation'

type UserDetailsPanelProps = {
  user: ApiUser | null
  roles: ApiRole[]
  mode: 'create' | 'edit'
  submitting: boolean
  onClose: () => void
  onSubmittingChange: (value: boolean) => void
  onSaved: (message: string) => void
  onError: (message: string) => void
}

function buildPayload(form: UserFormState) {
  return {
    email: form.email.trim().toLowerCase(),
    password: form.password || undefined,
    lastName: form.lastName.trim(),
    firstName: form.firstName.trim(),
    middleName: form.middleName.trim() || undefined,
    phone: form.phone.trim() || undefined,
    roleCodes: form.roleCodes,
  }
}

function getStatusLabel(status?: ApiUser['status']) {
  if (status === 'INACTIVE') return 'Отключен'
  if (status === 'BLOCKED') return 'Заблокирован'
  return 'Активен'
}

function getStatusDescription(status?: ApiUser['status']) {
  if (status === 'INACTIVE') return 'Пользователь не может входить в систему.'
  if (status === 'BLOCKED') return 'Вход временно закрыт.'
  return 'Пользователь может входить и работать в системе.'
}

function getRoleValue(roleCodes: string[]) {
  return Array.from(new Set(roleCodes)).sort().join('+')
}

function getRoleOptions(roles: ApiRole[]) {
  const availableCodes = new Set(roles.map((role) => role.code))
  const singleRoleOptions = roles.map((role) => ({
    value: role.code,
    label: mapRoleLabel(role.code),
    roleCodes: [role.code],
  }))

  if (availableCodes.has('teacher') && availableCodes.has('curator')) {
    singleRoleOptions.push({
      value: 'curator+teacher',
      label: 'Преподаватель + Куратор',
      roleCodes: ['teacher', 'curator'],
    })
  }

  return singleRoleOptions
}

export function UserDetailsPanel({
  user,
  roles,
  mode,
  submitting,
  onClose,
  onSubmittingChange,
  onSaved,
  onError,
}: UserDetailsPanelProps) {
  const [form, setForm] = useState<UserFormState>(emptyUserForm)
  const [touched, setTouched] = useState(false)
  const userStatus = user?.status ?? 'ACTIVE'
  const roleOptions = useMemo(() => getRoleOptions(roles), [roles])

  useEffect(() => {
    setTouched(false)
    setForm(user && mode === 'edit' ? userToForm(user) : emptyUserForm)
  }, [mode, user])

  const validationMessage = useMemo(() => validateUserForm(form, mode), [form, mode])
  const canSave = !submitting && !validationMessage

  function updateField(field: keyof UserFormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function updateRoles(value: string) {
    const option = roleOptions.find((item) => item.value === value)
    setForm((current) => ({ ...current, roleCodes: option?.roleCodes ?? [] }))
  }

  async function saveUser() {
    setTouched(true)

    const nextValidationMessage = validateUserForm(form, mode)
    if (nextValidationMessage) {
      onError(nextValidationMessage)
      return
    }

    try {
      onSubmittingChange(true)
      const payload = buildPayload(form)

      if (mode === 'edit' && user) {
        await apiClient.updateUser(user.id, payload)
        onSaved('Пользователь обновлен.')
      } else {
        await apiClient.createUser({ ...payload, password: form.password })
        onSaved('Пользователь создан.')
      }
    } catch {
      onError('Не получилось сохранить. Проверьте поля и повторите.')
    } finally {
      onSubmittingChange(false)
    }
  }

  async function changeUserStatus(nextStatus: ApiUser['status'], confirmText: string, successMessage: string) {
    if (!user) return

    const confirmed = window.confirm(confirmText)
    if (!confirmed) return

    try {
      onSubmittingChange(true)
      await apiClient.bulkUpdateUserStatus({ userIds: [user.id], status: nextStatus })
      onSaved(successMessage)
    } catch {
      onError('Не получилось изменить доступ. Попробуйте еще раз.')
    } finally {
      onSubmittingChange(false)
    }
  }

  function blockUser() {
    if (!user) return
    void changeUserStatus(
      'BLOCKED',
      `Заблокировать пользователя ${formatPersonName(user)}? Он не сможет войти в систему.`,
      'Пользователь заблокирован.',
    )
  }

  function activateUser() {
    if (!user) return
    void changeUserStatus(
      'ACTIVE',
      `Открыть доступ пользователю ${formatPersonName(user)}? Он снова сможет работать в системе.`,
      'Доступ открыт.',
    )
  }

  function deactivateUser() {
    if (!user) return
    void changeUserStatus(
      'INACTIVE',
      `Отключить пользователя ${formatPersonName(user)}? Он не сможет работать в системе.`,
      'Пользователь отключен.',
    )
  }

  return (
    <div className="admin-users-modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="admin-users-panel admin-users-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-user-editor-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="admin-users-detail-head">
          <div>
            <h4 id="admin-user-editor-title">{mode === 'create' ? 'Новый пользователь' : 'Карточка пользователя'}</h4>
            <p>{user ? `${formatPersonName(user)} · ${user.email}` : 'Заполните данные и выберите роли.'}</p>
          </div>
          <button className="admin-users-modal-close" type="button" disabled={submitting} onClick={onClose}>
            Закрыть
          </button>
        </div>

        <div className="admin-users-form-section">
          <h5>Основное</h5>
          <div className="admin-users-form-grid">
            <label className="admin-users-field">
              <span>Фамилия</span>
              <input value={form.lastName} onBlur={() => setTouched(true)} onChange={(event) => updateField('lastName', event.target.value)} />
            </label>
            <label className="admin-users-field">
              <span>Имя</span>
              <input value={form.firstName} onBlur={() => setTouched(true)} onChange={(event) => updateField('firstName', event.target.value)} />
            </label>
            <label className="admin-users-field">
              <span>Отчество</span>
              <input value={form.middleName} onChange={(event) => updateField('middleName', event.target.value)} />
            </label>
            <label className="admin-users-field">
              <span>Email</span>
              <input
                inputMode="email"
                value={form.email}
                onBlur={() => setTouched(true)}
                onChange={(event) => updateField('email', event.target.value)}
              />
            </label>
            <label className="admin-users-field">
              <span>Телефон</span>
              <input value={form.phone} onChange={(event) => updateField('phone', event.target.value)} />
            </label>
            <label className="admin-users-field">
              <span>{mode === 'create' ? 'Временный пароль' : 'Новый пароль'}</span>
              <input
                type="password"
                placeholder={mode === 'edit' ? 'Не менять' : 'Минимум 6 символов'}
                value={form.password}
                onBlur={() => setTouched(true)}
                onChange={(event) => updateField('password', event.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="admin-users-form-section">
          <h5>Роли</h5>
          <label className="admin-users-field">
            <span>Роль</span>
            <select value={getRoleValue(form.roleCodes)} onChange={(event) => updateRoles(event.target.value)}>
              <option value="">Выберите роль</option>
              {roleOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {mode === 'edit' && user && (
          <div className="admin-users-form-section">
            <h5>Доступ к системе</h5>
            <div className="admin-users-access-card">
              <div>
                <span className={`admin-users-status ${userStatus}`}>
                  {getStatusLabel(user.status)}
                </span>
                <p>{getStatusDescription(user.status)}</p>
              </div>
              <div className="admin-users-access-actions">
                {(userStatus === 'INACTIVE' || userStatus === 'BLOCKED') && (
                  <button className="admin-users-primary" type="button" disabled={submitting} onClick={activateUser}>
                    Активировать
                  </button>
                )}
                {userStatus === 'ACTIVE' && (
                  <button className="admin-users-secondary" type="button" disabled={submitting} onClick={blockUser}>
                    Заблокировать
                  </button>
                )}
                {userStatus === 'ACTIVE' && (
                  <button className="admin-users-danger" type="button" disabled={submitting} onClick={deactivateUser}>
                    Отключить
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {touched && validationMessage && <div className="admin-users-form-error">{validationMessage}</div>}

        <div className="admin-users-actions">
          <button className="admin-users-primary" disabled={!canSave} onClick={() => void saveUser()}>
            {submitting ? 'Сохранение...' : 'Сохранить'}
          </button>
        </div>
      </section>
    </div>
  )
}
