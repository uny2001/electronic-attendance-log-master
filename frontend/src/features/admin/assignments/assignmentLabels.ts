import type { ApiLessonType } from '../../../types'

export const lessonTypeOptions: Array<{ value: '' | ApiLessonType; label: string }> = [
  { value: '', label: 'Все типы' },
  { value: 'LECTURE', label: 'Лекция' },
  { value: 'PRACTICE', label: 'Практика' },
  { value: 'LAB', label: 'Лабораторная' },
  { value: 'SEMINAR', label: 'Семинар' },
  { value: 'OTHER', label: 'Другое' },
]

export function getLessonTypeLabel(value?: ApiLessonType) {
  return lessonTypeOptions.find((option) => option.value === value)?.label ?? 'Без типа'
}

export const assignmentStatusOptions = [
  { value: 'active', label: 'Активные' },
  { value: 'inactive', label: 'Отключенные' },
  { value: 'all', label: 'Все' },
] as const

export type AssignmentStatusFilter = (typeof assignmentStatusOptions)[number]['value']
