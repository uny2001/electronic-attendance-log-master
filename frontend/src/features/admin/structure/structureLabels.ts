import type { ApiGroupFull } from '../../../types'

export function getGroupStatusLabel(status?: ApiGroupFull['status']) {
  if (status === 'GRADUATED') return 'Выпущена'
  if (status === 'ARCHIVED') return 'В архиве'
  return 'Активна'
}

export function formatDate(value?: string | null) {
  if (!value) return 'Не указано'

  return new Intl.DateTimeFormat('ru-RU').format(new Date(value))
}
