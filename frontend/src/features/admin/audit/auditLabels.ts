export const auditEntityOptions = [
  { value: '', label: 'Все разделы' },
  { value: 'user', label: 'Пользователи' },
  { value: 'student_profile', label: 'Студенты' },
  { value: 'group', label: 'Группы' },
  { value: 'department', label: 'Отделения' },
  { value: 'subject', label: 'Дисциплины' },
  { value: 'teaching_assignment', label: 'Назначения' },
  { value: 'class_session', label: 'Занятия' },
  { value: 'attendance_record', label: 'Посещаемость' },
  { value: 'medical_document', label: 'Справки' },
  { value: 'notification', label: 'Уведомления' },
  { value: 'notification_setting', label: 'Настройки уведомлений' },
]

export const auditActionOptions = [
  { value: '', label: 'Все действия' },
  { value: 'create', label: 'Создание' },
  { value: 'update', label: 'Изменение' },
  { value: 'delete', label: 'Удаление' },
  { value: 'bulk_upsert', label: 'Массовое сохранение' },
  { value: 'approve', label: 'Принято' },
  { value: 'reject', label: 'Отклонено' },
  { value: 'graduate', label: 'Выпуск' },
  { value: 'archive', label: 'Архивирование' },
  { value: 'send', label: 'Отправка' },
]

export function getAuditEntityLabel(entityType: string) {
  return auditEntityOptions.find((option) => option.value === entityType)?.label ?? entityType
}

export function getAuditActionLabel(action: string) {
  return auditActionOptions.find((option) => option.value === action)?.label ?? action
}

export function formatAuditDateTime(value?: string | null) {
  if (!value) return 'Не указано'
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

export function formatAuditValue(value: unknown) {
  if (value === null || value === undefined) return 'Не указано'
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)

  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return 'Не удалось показать значение'
  }
}
