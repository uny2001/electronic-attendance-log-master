import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiDepartment } from '../../../types'

type DepartmentDetailsModalProps = {
  department: ApiDepartment | null
  submitting: boolean
  onClose: () => void
  onSubmittingChange: (value: boolean) => void
  onSaved: (message: string) => void
  onError: (message: string) => void
}

function validateDepartment(name: string) {
  if (!name.trim()) return 'Введите название отделения.'
  if (name.trim().length > 120) return 'Название слишком длинное.'
  return ''
}

export function DepartmentDetailsModal({
  department,
  submitting,
  onClose,
  onSubmittingChange,
  onSaved,
  onError,
}: DepartmentDetailsModalProps) {
  const [name, setName] = useState(department?.name ?? '')
  const [touched, setTouched] = useState(false)
  const validationMessage = useMemo(() => validateDepartment(name), [name])
  const canSave = !submitting && !validationMessage

  useEffect(() => {
    setTouched(false)
    setName(department?.name ?? '')
  }, [department])

  async function saveDepartment() {
    setTouched(true)

    const nextValidationMessage = validateDepartment(name)
    if (nextValidationMessage) {
      onError(nextValidationMessage)
      return
    }

    try {
      onSubmittingChange(true)

      if (department) {
        await apiClient.updateDepartment(department.id, { name: name.trim() })
        onSaved('Отделение обновлено.')
      } else {
        await apiClient.createDepartment({ name: name.trim() })
        onSaved('Отделение создано.')
      }
    } catch {
      onError('Не получилось сохранить отделение. Проверьте название и повторите.')
    } finally {
      onSubmittingChange(false)
    }
  }

  async function deleteDepartment() {
    if (!department) return

    const confirmed = window.confirm(`Удалить отделение ${department.name}? Отделение нельзя удалить, если к нему привязаны группы или дисциплины.`)
    if (!confirmed) return

    try {
      onSubmittingChange(true)
      await apiClient.deleteDepartment(department.id)
      onSaved('Отделение удалено.')
    } catch {
      onError('Отделение нельзя удалить, если к нему привязаны группы или дисциплины.')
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
        aria-labelledby="admin-department-editor-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="admin-users-detail-head">
          <div>
            <h4 id="admin-department-editor-title">{department ? 'Карточка отделения' : 'Новое отделение'}</h4>
            <p>{department?.name ?? 'Заполните название отделения.'}</p>
          </div>
          <button className="admin-users-modal-close" type="button" disabled={submitting} onClick={onClose}>
            Закрыть
          </button>
        </div>

        <div className="admin-users-form-section">
          <h5>Основное</h5>
          <label className="admin-users-field">
            <span>Название</span>
            <input value={name} onBlur={() => setTouched(true)} onChange={(event) => setName(event.target.value)} />
          </label>
        </div>

        {touched && validationMessage && <div className="admin-users-form-error">{validationMessage}</div>}

        <div className="admin-users-actions">
          <button className="admin-users-primary" disabled={!canSave} onClick={() => void saveDepartment()}>
            {submitting ? 'Сохранение...' : 'Сохранить'}
          </button>
          {department && (
            <button className="admin-users-danger" disabled={submitting} onClick={() => void deleteDepartment()}>
              Удалить
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
