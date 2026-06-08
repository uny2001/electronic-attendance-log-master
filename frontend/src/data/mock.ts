import type { AttendanceRow, HistoryItem, NotificationItem, View } from '../types'

export const defaultView: View = 'journal'

export const attendanceRows: AttendanceRow[] = [
  {
    student: 'Абрамов Кирилл Сергеевич',
    status: 'Присутствовал',
    note: 'Без замечаний',
    changedBy: 'Преподаватель',
  },
  {
    student: 'Белоусова Арина Максимовна',
    status: 'Опоздание',
    note: 'Комментарий отправлен родителю',
    changedBy: 'Куратор',
  },
  {
    student: 'Громов Илья Павлович',
    status: 'Справка на проверке',
    note: 'Документ загружен студентом',
    changedBy: 'Студент',
  },
  {
    student: 'Егорова София Андреевна',
    status: 'Отсутствовал',
    note: 'Причина не указана',
    changedBy: 'Преподаватель',
  },
]

export const notifications: NotificationItem[] = [
  {
    title: 'Комментарий преподавателя',
    text: 'Студент отсутствовал на 2 паре. Просьба связаться с куратором.',
    meta: 'Родитель • Email и система',
  },
  {
    title: 'Справка проверена',
    text: 'Документ принят куратором. Отсутствие отмечено как уважительное.',
    meta: 'Родитель и студент • Email и система',
  },
  {
    title: 'Сообщение о поведении',
    text: 'Преподаватель оставил замечание по дисциплине.',
    meta: 'Родитель • Email',
  },
]

export const historyRows: HistoryItem[] = [
  { step: 'Загрузка документа', author: 'Студент', time: '15 апреля, 08:40' },
  { step: 'Проверка документа', author: 'Куратор', time: '15 апреля, 10:15' },
  { step: 'Отправка уведомления', author: 'Система', time: '15 апреля, 10:16' },
]
