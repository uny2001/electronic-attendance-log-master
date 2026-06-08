import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiLessonType, ApiSubjectFull, ApiTeachingAssignment } from '../../../types'
import { GroupSearchSelect } from '../shared/GroupSearchSelect'
import { UserSearchSelect } from '../shared/UserSearchSelect'
import { lessonTypeOptions } from './assignmentLabels'

type TeachingAssignmentDetailsModalProps = {
  assignment: ApiTeachingAssignment | null
  subjects: ApiSubjectFull[]
  submitting: boolean
  onClose: () => void
  onSubmittingChange: (value: boolean) => void
  onSaved: (message: string) => void
  onError: (message: string) => void
}

type AssignmentForm = {
  subjectId: string
  groupId: string
  teacherUserId: string
  lessonType: ApiLessonType
  isActive: boolean
}

function assignmentToForm(assignment: ApiTeachingAssignment | null, subjects: ApiSubjectFull[]): AssignmentForm {
  return {
    subjectId: assignment?.subject.id ?? subjects[0]?.id ?? '',
    groupId: assignment?.group.id ?? '',
    teacherUserId: assignment?.teacher.id ?? '',
    lessonType: assignment?.lessonType ?? 'LECTURE',
    isActive: assignment?.isActive ?? true,
  }
}

function validateAssignment(form: AssignmentForm) {
  if (!form.subjectId) return 'Выберите дисциплину.'
  if (!form.groupId) return 'Выберите группу.'
  if (!form.teacherUserId) return 'Выберите преподавателя.'
  return ''
}

export function TeachingAssignmentDetailsModal({
  assignment,
  subjects,
  submitting,
  onClose,
  onSubmittingChange,
  onSaved,
  onError,
}: TeachingAssignmentDetailsModalProps) {
  const [form, setForm] = useState<AssignmentForm>(() => assignmentToForm(assignment, subjects))
  const [touched, setTouched] = useState(false)
  const validationMessage = useMemo(() => validateAssignment(form), [form])
  const canSave = !submitting && !validationMessage

  useEffect(() => {
    setTouched(false)
    setForm(assignmentToForm(assignment, subjects))
  }, [assignment, subjects])

  function updateField(field: keyof AssignmentForm, value: string | boolean) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function updateSubject(subjectId: string) {
    setForm((current) => ({ ...current, subjectId }))
  }

  async function saveAssignment() {
    setTouched(true)

    const nextValidationMessage = validateAssignment(form)
    if (nextValidationMessage) {
      onError(nextValidationMessage)
      return
    }

    try {
      onSubmittingChange(true)

      if (assignment) {
        await apiClient.updateTeachingAssignment(assignment.id, form)
        onSaved('Назначение обновлено.')
      } else {
        await apiClient.createTeachingAssignment({
          subjectId: form.subjectId,
          groupId: form.groupId,
          teacherUserId: form.teacherUserId,
          lessonType: form.lessonType,
        })
        onSaved('Назначение создано.')
      }
    } catch {
      onError('Не получилось сохранить назначение. Проверьте поля и повторите.')
    } finally {
      onSubmittingChange(false)
    }
  }

  async function deactivateAssignment() {
    if (!assignment) return

    const confirmed = window.confirm('Отключить назначение? История журнала сохранится.')
    if (!confirmed) return

    try {
      onSubmittingChange(true)
      await apiClient.deleteTeachingAssignment(assignment.id)
      onSaved('Назначение отключено.')
    } catch {
      onError('Не получилось отключить назначение. Попробуйте еще раз.')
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
        aria-labelledby="admin-teaching-assignment-editor-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="admin-users-detail-head">
          <div>
            <h4 id="admin-teaching-assignment-editor-title">{assignment ? 'Карточка назначения' : 'Новое назначение'}</h4>
            <p>Свяжите дисциплину, группу, преподавателя и тип занятия.</p>
          </div>
          <button className="admin-users-modal-close" type="button" disabled={submitting} onClick={onClose}>
            Закрыть
          </button>
        </div>

        <div className="admin-users-form-section">
          <h5>Основное</h5>
          <div className="admin-users-form-grid">
            <label className="admin-users-field">
              <span>Дисциплина</span>
              <select value={form.subjectId} onChange={(event) => updateSubject(event.target.value)}>
                <option value="">Выберите дисциплину</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </label>
            <GroupSearchSelect
              label="Группа"
              value={form.groupId}
              selectedGroup={assignment?.group ?? null}
              emptyLabel="Выберите группу"
              placeholder="Название группы"
              onChange={(groupId) => updateField('groupId', groupId)}
            />
            <label className="admin-users-field">
              <span>Тип занятия</span>
              <select value={form.lessonType} onChange={(event) => updateField('lessonType', event.target.value as ApiLessonType)}>
                {lessonTypeOptions
                  .filter((type) => type.value)
                  .map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
              </select>
            </label>
            <UserSearchSelect
              label="Преподаватель"
              value={form.teacherUserId}
              role="teacher"
              selectedUser={assignment?.teacher ?? null}
              emptyLabel="Выберите преподавателя"
              placeholder="Фамилия или email преподавателя"
              onChange={(teacherUserId) => updateField('teacherUserId', teacherUserId)}
            />
          </div>
        </div>

        {assignment && (
          <div className="admin-users-form-section">
            <label className="admin-assignment-toggle">
              <input type="checkbox" checked={form.isActive} onChange={(event) => updateField('isActive', event.target.checked)} />
              <span>Назначение активно</span>
            </label>
          </div>
        )}

        {touched && validationMessage && <div className="admin-users-form-error">{validationMessage}</div>}

        <div className="admin-users-actions">
          <button className="admin-users-primary" disabled={!canSave} onClick={() => void saveAssignment()}>
            {submitting ? 'Сохранение...' : 'Сохранить'}
          </button>
          {assignment?.isActive && (
            <button className="admin-users-danger" disabled={submitting} onClick={() => void deactivateAssignment()}>
              Отключить
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
