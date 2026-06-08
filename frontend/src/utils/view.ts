import type { View } from '../types'

export function getTitle(view: View) {
  if (view === 'login') return 'Авторизация'
  if (view === 'student') return 'Обзор'
  if (view === 'studentAttendance') return 'История посещаемости'
  if (view === 'studentDocuments') return 'Справки'
  if (view === 'studentComments') return 'Комментарии'
  if (view === 'notifications') return 'Центр уведомлений'
  if (view === 'admin') return 'Администрирование'
  if (view === 'reports') return 'Отчёты по посещаемости'
  if (view === 'profile') return 'Профиль'
  return 'Журнал посещаемости'
}

export function getTagClass(status: string) {
  if (status === 'Присутствовал' || status === 'Принято') return 'success'
  if (status === 'Справка на проверке' || status === 'На проверке') return 'warning'
  if (status === 'Опоздание') return 'neutral'
  return 'danger'
}

export function mapAttendanceStatus(status: string) {
  if (status === 'PRESENT') return 'Присутствовал'
  if (status === 'LATE') return 'Опоздание'
  if (status === 'EXCUSED_PENDING') return 'Справка на проверке'
  if (status === 'EXCUSED_APPROVED') return 'Уважительная причина'
  if (status === 'EXCUSED_REJECTED') return 'Справка отклонена'
  return 'Отсутствовал'
}

export function formatPersonName(person: {
  firstName: string
  lastName: string
  middleName?: string | null
}) {
  return [person.lastName, person.firstName, person.middleName].filter(Boolean).join(' ')
}

export function mapRoleLabel(role: string) {
  if (role === 'admin') return 'Администратор'
  if (role === 'teacher') return 'Преподаватель'
  if (role === 'curator') return 'Куратор'
  if (role === 'student') return 'Студент'
  if (role === 'parent') return 'Родитель'
  return role
}

export function mapMedicalStatus(status: string) {
  if (status === 'APPROVED') return 'Принято'
  if (status === 'REJECTED') return 'Отклонено'
  return 'На проверке'
}

export function formatNotificationChannels(notification: {
  channelSystem: boolean
  channelEmail: boolean
}) {
  const channels: string[] = []

  if (notification.channelSystem) channels.push('Система')
  if (notification.channelEmail) channels.push('Email')

  return channels.join(' и ') || 'Не указано'
}

export function mapLessonType(lessonType?: string | null) {
  if (lessonType === 'LECTURE') return 'Лекция'
  if (lessonType === 'PRACTICE') return 'Практика'
  if (lessonType === 'LAB') return 'Лабораторная'
  if (lessonType === 'SEMINAR') return 'Семинар'
  if (lessonType === 'OTHER') return 'Другое'
  return 'Без типа'
}
