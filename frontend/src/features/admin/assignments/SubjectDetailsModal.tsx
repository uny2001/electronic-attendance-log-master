import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiDepartment, ApiSubjectFull } from '../../../types'

type SubjectDetailsModalProps = {
  subject: ApiSubjectFull | null
  departments: ApiDepartment[]
  submitting: boolean
  onClose: () => void
  onSubmittingChange: (value: boolean) => void
  onSaved: (message: string) => void
  onError: (message: string) => void
}

type SubjectForm = {
  name: string
  departmentId: string
}

function subjectToForm(subject: ApiSubjectFull | null): SubjectForm {
  return {
    name: subject?.name ?? '',
    departmentId: subject?.department?.id ?? '',
  }
}

function validateSubject(form: SubjectForm) {
  if (!form.name.trim()) return 'Введите название дисциплины.'
  if (form.name.trim().length > 160) return 'Название слишком длинное.'
  return ''
}

export function SubjectDetailsModal({
  subject,
  departments,
  submitting,
  onClose,
  onSubmittingChange,
  onSaved,
  onError,
}: SubjectDetailsModalProps) {
  const [form, setForm] = useState<SubjectForm>(() => subjectToForm(subject))
  const [touched, setTouched] = useState(false)
  const validationMessage = useMemo(() => validateSubject(form), [form])
  const canSave = !submitting && !validationMessage

  useEffect(() => {
    setTouched(false)
    setForm(subjectToForm(subject))
  }, [subject])

  function updateField(field: keyof SubjectForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function saveSubject() {
    setTouched(true)

    const nextValidationMessage = validateSubject(form)
    if (nextValidationMessage) {
      onError(nextValidationMessage)
      return
    }

    const payload = {
      name: form.name.trim(),
      departmentId: form.departmentId,
    }

    try {
      onSubmittingChange(true)

      if (subject) {
        await apiClient.updateSubject(subject.id, payload)
        onSaved('Дисциплина обновлена.')
      } else {
        await apiClient.createSubject(payload)
        onSaved('Дисциплина создана.')
      }
    } catch {
      onError('Не получилось сохранить дисциплину. Проверьте поля и повторите.')
    } finally {
      onSubmittingChange(false)
    }
  }

  async function deleteSubject() {
    if (!subject) return

    const confirmed = window.confirm(`Удалить дисциплину ${subject.name}? Дисциплину нельзя удалить, если с ней уже работали.`)
    if (!confirmed) return

    try {
      onSubmittingChange(true)
      await apiClient.deleteSubject(subject.id)
      onSaved('Дисциплина удалена.')
    } catch {
      onError('Дисциплину нельзя удалить, если по ней уже есть занятия, назначения или комментарии.')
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
        aria-labelledby="admin-subject-editor-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="admin-users-detail-head">
          <div>
            <h4 id="admin-subject-editor-title">{subject ? 'Карточка дисциплины' : 'Новая дисциплина'}</h4>
            <p>{subject?.name ?? 'Сначала сохраните дисциплину, затем создайте назначение.'}</p>
          </div>
          <button className="admin-users-modal-close" type="button" disabled={submitting} onClick={onClose}>
            Закрыть
          </button>
        </div>

        <div className="admin-users-form-section">
          <h5>Основное</h5>
          <div className="admin-users-form-grid">
            <label className="admin-users-field">
              <span>Название</span>
              <input value={form.name} onBlur={() => setTouched(true)} onChange={(event) => updateField('name', event.target.value)} />
            </label>
            <label className="admin-users-field">
              <span>Отделение</span>
              <select value={form.departmentId} onChange={(event) => updateField('departmentId', event.target.value)}>
                <option value="">Без отделения</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {touched && validationMessage && <div className="admin-users-form-error">{validationMessage}</div>}

        <div className="admin-users-actions">
          <button className="admin-users-primary" disabled={!canSave} onClick={() => void saveSubject()}>
            {submitting ? 'Сохранение...' : 'Сохранить'}
          </button>
          {subject && (
            <button className="admin-users-danger" disabled={submitting} onClick={() => void deleteSubject()}>
              Удалить
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
