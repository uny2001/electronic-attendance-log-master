import type { ApiMedicalDocument } from '../../../types'

export function getMedicalDocumentStatusLabel(status: ApiMedicalDocument['status']) {
  if (status === 'APPROVED') return 'Принята'
  if (status === 'REJECTED') return 'Отклонена'
  return 'На проверке'
}

export const documentStatusOptions: Array<{ value: '' | ApiMedicalDocument['status']; label: string }> = [
  { value: '', label: 'Все статусы' },
  { value: 'PENDING', label: 'На проверке' },
  { value: 'APPROVED', label: 'Принятые' },
  { value: 'REJECTED', label: 'Отклоненные' },
]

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
