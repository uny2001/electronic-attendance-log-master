import type { ApiUser } from '../../../types'

export type StudentStatus = NonNullable<NonNullable<ApiUser['studentProfile']>['status']>

export function getStudentStatusLabel(status?: StudentStatus) {
  if (status === 'ACADEMIC_LEAVE') return 'Академический отпуск'
  if (status === 'EXPELLED') return 'Отчислен'
  if (status === 'GRADUATED') return 'Выпускник'
  if (status === 'TRANSFERRED') return 'Переведен'
  return 'Обучается'
}

export function getAccountStatusLabel(status?: ApiUser['status']) {
  if (status === 'INACTIVE') return 'Отключен'
  if (status === 'BLOCKED') return 'Заблокирован'
  return 'Активен'
}

export const studentStatusOptions: Array<{ value: '' | StudentStatus; label: string }> = [
  { value: '', label: 'Все статусы' },
  { value: 'ACTIVE', label: 'Обучаются' },
  { value: 'ACADEMIC_LEAVE', label: 'Академический отпуск' },
  { value: 'EXPELLED', label: 'Отчислены' },
  { value: 'GRADUATED', label: 'Выпускники' },
  { value: 'TRANSFERRED', label: 'Переведены' },
]

export const accountStatusOptions: Array<{ value: '' | NonNullable<ApiUser['status']>; label: string }> = [
  { value: '', label: 'Все аккаунты' },
  { value: 'ACTIVE', label: 'Активные' },
  { value: 'INACTIVE', label: 'Отключенные' },
  { value: 'BLOCKED', label: 'Заблокированные' },
]
