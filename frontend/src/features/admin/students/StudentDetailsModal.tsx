import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiUser } from '../../../types'
import { formatPersonName } from '../../../utils/view'
import { GroupSearchSelect } from '../shared/GroupSearchSelect'
import { getAccountStatusLabel, getStudentStatusLabel, studentStatusOptions, type StudentStatus } from './studentLabels'

type StudentDetailsModalProps = {
  student: ApiUser
  submitting: boolean
  onClose: () => void
  onSubmittingChange: (value: boolean) => void
  onSaved: (message: string) => void
  onError: (message: string) => void
}

type StudentProfileForm = {
  groupId: string
  recordBookNumber: string
  status: StudentStatus
}

function getInitialForm(student: ApiUser): StudentProfileForm {
  return {
    groupId: student.studentProfile?.group?.id ?? student.studentProfile?.groupId ?? '',
    recordBookNumber: student.studentProfile?.recordBookNumber ?? '',
    status: student.studentProfile?.status ?? 'ACTIVE',
  }
}

function validateProfile(form: StudentProfileForm) {
  if (!form.groupId) return 'Выберите группу.'
  if (form.recordBookNumber.trim().length > 64) return 'Номер зачетки слишком длинный.'
  return ''
}

export function StudentDetailsModal({
  student,
  submitting,
  onClose,
  onSubmittingChange,
  onSaved,
  onError,
}: StudentDetailsModalProps) {
  const [form, setForm] = useState<StudentProfileForm>(() => getInitialForm(student))
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    setTouched(false)
    setForm(getInitialForm(student))
  }, [student])

  const validationMessage = useMemo(() => validateProfile(form), [form])
  const canSave = !submitting && !validationMessage

  function updateField(field: keyof StudentProfileForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function saveProfile() {
    setTouched(true)

    const nextValidationMessage = validateProfile(form)
    if (nextValidationMessage) {
      onError(nextValidationMessage)
      return
    }

    try {
      onSubmittingChange(true)
      await apiClient.upsertStudentProfile(student.id, {
        groupId: form.groupId,
        recordBookNumber: form.recordBookNumber.trim() || undefined,
        status: form.status,
      })
      onSaved('Учебный профиль сохранен.')
    } catch {
      onError('Не получилось сохранить учебный профиль. Проверьте поля и повторите.')
    } finally {
      onSubmittingChange(false)
    }
  }

  async function deleteProfile() {
    const confirmed = window.confirm(`Удалить учебный профиль студента ${formatPersonName(student)}?`)
    if (!confirmed) return

    try {
      onSubmittingChange(true)
      await apiClient.deleteStudentProfile(student.id)
      onSaved('Учебный профиль удален.')
    } catch {
      onError('Не получилось удалить учебный профиль. Попробуйте еще раз.')
    } finally {
      onSubmittingChange(false)
    }
  }

  return (
    <div className="admin-users-modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="admin-users-panel admin-users-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-student-editor-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="admin-users-detail-head">
          <div>
            <h4 id="admin-student-editor-title">Карточка студента</h4>
            <p>{formatPersonName(student)}</p>
          </div>
          <button className="admin-users-modal-close" type="button" disabled={submitting} onClick={onClose}>
            Закрыть
          </button>
        </div>

        <div className="admin-users-form-section">
          <h5>Аккаунт</h5>
          <div className="admin-students-summary">
            <div>
              <span>Email</span>
              <strong>{student.email}</strong>
            </div>
            <div>
              <span>Телефон</span>
              <strong>{student.phone || 'Не указан'}</strong>
            </div>
            <div>
              <span>Статус аккаунта</span>
              <strong>{getAccountStatusLabel(student.status)}</strong>
            </div>
          </div>
        </div>

        <div className="admin-users-form-section">
          <h5>Учебный профиль</h5>
          {!student.studentProfile && (
            <div className="admin-students-note">Студент еще не привязан к группе.</div>
          )}
          <div className="admin-users-form-grid">
            <GroupSearchSelect
              label="Группа"
              value={form.groupId}
              selectedGroup={student.studentProfile?.group ?? null}
              emptyLabel="Выберите группу"
              placeholder="Название группы"
              onChange={(groupId) => updateField('groupId', groupId)}
            />
            <label className="admin-users-field">
              <span>Номер зачетки</span>
              <input value={form.recordBookNumber} onChange={(event) => updateField('recordBookNumber', event.target.value)} />
            </label>
            <label className="admin-users-field">
              <span>Статус обучения</span>
              <select
                value={form.status}
                onChange={(event) => updateField('status', event.target.value as StudentStatus)}
              >
                {studentStatusOptions
                  .filter((status) => status.value)
                  .map((status) => (
                    <option key={status.value} value={status.value}>
                      {getStudentStatusLabel(status.value as StudentStatus)}
                    </option>
                  ))}
              </select>
            </label>
          </div>
        </div>

        {touched && validationMessage && <div className="admin-users-form-error">{validationMessage}</div>}

        <div className="admin-users-actions">
          <button className="admin-users-primary" disabled={!canSave} onClick={() => void saveProfile()}>
            {submitting ? 'Сохранение...' : 'Сохранить профиль'}
          </button>
          {student.studentProfile && (
            <button className="admin-users-danger" disabled={submitting} onClick={() => void deleteProfile()}>
              Удалить профиль
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
