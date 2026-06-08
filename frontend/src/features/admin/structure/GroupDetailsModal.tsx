import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiDepartment, ApiGroupFull } from '../../../types'
import { formatPersonName } from '../../../utils/view'
import { UserSearchSelect } from '../shared/UserSearchSelect'

type GroupDetailsModalProps = {
  group: ApiGroupFull | null
  departments: ApiDepartment[]
  submitting: boolean
  onClose: () => void
  onSubmittingChange: (value: boolean) => void
  onSaved: (message: string) => void
  onError: (message: string) => void
}

type GroupForm = {
  name: string
  course: string
  departmentId: string
  curatorUserId: string
}

const emptyGroupForm: GroupForm = {
  name: '',
  course: '1',
  departmentId: '',
  curatorUserId: '',
}

function groupToForm(group: ApiGroupFull | null): GroupForm {
  if (!group) return emptyGroupForm

  return {
    name: group.name,
    course: group.course ? String(group.course) : '1',
    departmentId: group.department?.id ?? '',
    curatorUserId: group.curator?.id ?? '',
  }
}

function validateGroup(form: GroupForm) {
  if (!form.name.trim()) return 'Введите название группы.'

  const course = Number(form.course)
  if (!Number.isInteger(course) || course < 1 || course > 6) return 'Курс должен быть от 1 до 6.'

  return ''
}

export function GroupDetailsModal({
  group,
  departments,
  submitting,
  onClose,
  onSubmittingChange,
  onSaved,
  onError,
}: GroupDetailsModalProps) {
  const [form, setForm] = useState<GroupForm>(() => groupToForm(group))
  const [touched, setTouched] = useState(false)
  const validationMessage = useMemo(() => validateGroup(form), [form])
  const canSave = !submitting && !validationMessage

  useEffect(() => {
    setTouched(false)
    setForm(groupToForm(group))
  }, [group])

  function updateField(field: keyof GroupForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function saveGroup() {
    setTouched(true)

    const nextValidationMessage = validateGroup(form)
    if (nextValidationMessage) {
      onError(nextValidationMessage)
      return
    }

    const payload = {
      name: form.name.trim(),
      course: Number(form.course),
      departmentId: form.departmentId,
      curatorUserId: form.curatorUserId,
    }

    try {
      onSubmittingChange(true)

      if (group) {
        await apiClient.updateGroup(group.id, payload)
        onSaved('Группа обновлена.')
      } else {
        await apiClient.createGroup(payload)
        onSaved('Группа создана.')
      }
    } catch {
      onError('Не получилось сохранить группу. Проверьте поля и повторите.')
    } finally {
      onSubmittingChange(false)
    }
  }

  async function deleteGroup() {
    if (!group) return

    const confirmed = window.confirm(`Удалить группу ${group.name}? Группу нельзя удалить, если с ней уже работали.`)
    if (!confirmed) return

    try {
      onSubmittingChange(true)
      await apiClient.deleteGroup(group.id)
      onSaved('Группа удалена.')
    } catch {
      onError('Группу нельзя удалить, если с ней уже работали.')
    } finally {
      onSubmittingChange(false)
    }
  }

  async function graduateGroup() {
    if (!group) return

    const confirmed = window.confirm(`Выпустить группу ${group.name}? Активные студенты этой группы станут выпускниками.`)
    if (!confirmed) return

    try {
      onSubmittingChange(true)
      await apiClient.graduateGroup(group.id)
      onSaved('Группа выпущена.')
    } catch {
      onError('Не получилось выпустить группу. Попробуйте еще раз.')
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
        aria-labelledby="admin-group-editor-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="admin-users-detail-head">
          <div>
            <h4 id="admin-group-editor-title">{group ? 'Карточка группы' : 'Новая группа'}</h4>
            <p>{group?.curator ? `Куратор: ${formatPersonName(group.curator)}` : 'Заполните данные группы.'}</p>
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
              <input
                value={form.name}
                onBlur={() => setTouched(true)}
                onChange={(event) => updateField('name', event.target.value)}
              />
            </label>
            <label className="admin-users-field">
              <span>Курс</span>
              <input
                type="number"
                min="1"
                max="6"
                value={form.course}
                onBlur={() => setTouched(true)}
                onChange={(event) => updateField('course', event.target.value)}
              />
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
            <UserSearchSelect
              label="Куратор"
              value={form.curatorUserId}
              role="curator"
              selectedUser={group?.curator ?? null}
              emptyLabel="Без куратора"
              placeholder="Фамилия или email куратора"
              onChange={(userId) => updateField('curatorUserId', userId)}
            />
          </div>
        </div>

        {touched && validationMessage && <div className="admin-users-form-error">{validationMessage}</div>}

        <div className="admin-users-actions">
          <button className="admin-users-primary" disabled={!canSave} onClick={() => void saveGroup()}>
            {submitting ? 'Сохранение...' : 'Сохранить'}
          </button>
          {group && group.status === 'ACTIVE' && (
            <button className="admin-users-secondary" disabled={submitting} onClick={() => void graduateGroup()}>
              Выпустить группу
            </button>
          )}
          {group && (
            <button className="admin-users-secondary" disabled title="В разработке">
              В архив
            </button>
          )}
          {group && (
            <button className="admin-users-danger" disabled={submitting} onClick={() => void deleteGroup()}>
              Удалить
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
