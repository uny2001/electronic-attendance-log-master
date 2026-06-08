import type { ApiUser } from '../../../types'

export type UserFormState = {
  email: string
  password: string
  lastName: string
  firstName: string
  middleName: string
  phone: string
  roleCodes: string[]
}

export const emptyUserForm: UserFormState = {
  email: '',
  password: '',
  lastName: '',
  firstName: '',
  middleName: '',
  phone: '',
  roleCodes: ['teacher'],
}

export function isAllowedRoleCombination(roleCodes: string[]) {
  const uniqueRoles = Array.from(new Set(roleCodes)).sort()

  if (uniqueRoles.length === 1) return true
  if (uniqueRoles.length === 2) return uniqueRoles[0] === 'curator' && uniqueRoles[1] === 'teacher'

  return false
}

export function userToForm(user: ApiUser): UserFormState {
  return {
    email: user.email,
    password: '',
    lastName: user.lastName,
    firstName: user.firstName,
    middleName: user.middleName ?? '',
    phone: user.phone ?? '',
    roleCodes: user.roles?.map((item) => item.role.code) ?? [],
  }
}

export function validateUserForm(form: UserFormState, mode: 'create' | 'edit') {
  if (!form.lastName.trim()) return 'Введите фамилию.'
  if (!form.firstName.trim()) return 'Введите имя.'
  if (!form.email.trim()) return 'Введите email.'
  if (!form.email.includes('@')) return 'Проверьте email: в нем должен быть знак @.'
  if (mode === 'create' && !form.password.trim()) return 'Введите временный пароль.'
  if (form.password && form.password.length < 6) return 'Пароль должен быть не короче 6 символов.'
  if (form.roleCodes.length === 0) return 'Выберите хотя бы одну роль.'
  if (!isAllowedRoleCombination(form.roleCodes)) return 'Выберите одну роль или вариант «Преподаватель + Куратор».'

  return ''
}
