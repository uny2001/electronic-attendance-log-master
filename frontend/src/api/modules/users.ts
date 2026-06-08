import type { ApiPaginated, ApiParentLink, ApiRole, ApiUser } from '../../types'
import { request, toQuery } from '../http'

export const usersApi = {
  listUsers() {
    return request<ApiUser[]>('/users')
  },
  searchUsers(filters: {
    page?: number
    pageSize?: number
    search?: string
    role?: string
    status?: ApiUser['status']
    studentStatus?: NonNullable<ApiUser['studentProfile']>['status']
    groupId?: string
  }) {
    return request<ApiPaginated<ApiUser>>(`/users/search${toQuery(filters)}`)
  },
  listRoles() {
    return request<ApiRole[]>('/users/roles')
  },
  listParentLinks() {
    return request<ApiParentLink[]>('/users/parent-links')
  },
  upsertStudentProfile(
    id: string,
    payload: {
      groupId: string
      recordBookNumber?: string
      status?: NonNullable<ApiUser['studentProfile']>['status']
    },
  ) {
    return request<ApiUser['studentProfile']>(`/users/${id}/student-profile`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  deleteStudentProfile(id: string) {
    return request<{ success?: boolean }>(`/users/${id}/student-profile`, {
      method: 'DELETE',
    })
  },
  createParentLink(payload: {
    studentUserId: string
    parentUserId: string
    relationship: ApiParentLink['relationship']
  }) {
    return request<ApiParentLink>('/users/parent-links', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  deleteParentLink(id: string) {
    return request<ApiParentLink>(`/users/parent-links/${id}`, {
      method: 'DELETE',
    })
  },
  createUser(payload: {
    email: string
    password: string
    lastName: string
    firstName: string
    middleName?: string
    phone?: string
    roleCode?: string
    roleCodes?: string[]
  }) {
    return request<ApiUser>('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  updateUser(
    id: string,
    payload: {
      email?: string
      password?: string
      lastName?: string
      firstName?: string
      middleName?: string
      phone?: string
      roleCode?: string
      roleCodes?: string[]
    },
  ) {
    return request<ApiUser>(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  deleteUser(id: string) {
    return request<ApiUser>(`/users/${id}`, {
      method: 'DELETE',
    })
  },
  hardDeleteUser(id: string) {
    return request<ApiUser>(`/users/${id}/hard`, {
      method: 'DELETE',
    })
  },
  bulkUpdateUserStatus(payload: { userIds: string[]; status: ApiUser['status'] }) {
    return request<{ count: number }>('/users/bulk/status', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  getUsersMeta() {
    return request<unknown>('/users/meta')
  },
}
