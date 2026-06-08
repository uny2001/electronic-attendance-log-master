import type { ApiNotification } from '../../../types'

export const notificationEventOptions = [
  { value: 'medical_document', label: 'Справки' },
  { value: 'teacher_comment', label: 'Комментарии' },
  { value: 'attendance_record', label: 'Посещаемость' },
  { value: 'manual', label: 'Вручную' },
]

export const readStatusOptions = [
  { value: '', label: 'Все' },
  { value: 'unread', label: 'Новые' },
  { value: 'read', label: 'Прочитанные' },
] as const

export type ReadStatusFilter = (typeof readStatusOptions)[number]['value']

export function getNotificationTypeLabel(type: string) {
  return notificationEventOptions.find((option) => option.value === type)?.label ?? type
}

export function formatNotificationChannels(notification: Pick<ApiNotification, 'channelSystem' | 'channelEmail'>) {
  const channels: string[] = []
  if (notification.channelSystem) channels.push('Система')
  if (notification.channelEmail) channels.push('Email')
  return channels.join(', ') || 'Не указано'
}

export function formatDateTime(value?: string | null) {
  if (!value) return 'Не указано'

  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}
