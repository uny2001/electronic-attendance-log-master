import type { ApiDepartment, ApiGroupFull, ApiPaginated, ApiUser } from '../../types'
import { request, toQuery } from '../http'

export const groupsApi = {
  listGroups(includeArchived = false) {
    const query = includeArchived ? '?includeArchived=true' : ''
    return request<ApiGroupFull[]>(`/groups${query}`)
  },
  listArchivedGroups() {
    return request<ApiGroupFull[]>('/groups/archive')
  },
  listExpiredArchiveGroups() {
    return request<ApiGroupFull[]>('/groups/archive/expired')
  },
  getArchivedGroup(id: string) {
    return request<ApiGroupFull>(`/groups/archive/${id}`)
  },
  searchGroups(filters: {
    page?: number
    pageSize?: number
    search?: string
    departmentId?: string
    course?: number
    status?: ApiGroupFull['status']
  }) {
    return request<ApiPaginated<ApiGroupFull>>(`/groups/search${toQuery(filters)}`)
  },
  listDepartments() {
    return request<ApiDepartment[]>('/groups/departments')
  },
  createDepartment(payload: { name: string }) {
    return request<ApiDepartment>('/groups/departments', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  updateDepartment(id: string, payload: { name?: string }) {
    return request<ApiDepartment>(`/groups/departments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  deleteDepartment(id: string) {
    return request<ApiDepartment>(`/groups/departments/${id}`, {
      method: 'DELETE',
    })
  },
  createGroup(payload: {
    name: string
    course?: number
    departmentId?: string
    curatorUserId?: string
  }) {
    return request<ApiGroupFull>('/groups', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  updateGroup(
    id: string,
    payload: {
      name?: string
      course?: number
      departmentId?: string
      curatorUserId?: string
    },
  ) {
    return request<ApiGroupFull>(`/groups/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  deleteGroup(id: string) {
    return request<ApiGroupFull>(`/groups/${id}`, {
      method: 'DELETE',
    })
  },
  graduateGroup(id: string, payload: { graduatedAt?: string } = {}) {
    return request<ApiGroupFull>(`/groups/${id}/graduate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  archiveGroup(id: string, payload: { archivedAt?: string } = {}) {
    return request<ApiGroupFull>(`/groups/${id}/archive`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  addStudentsToGroupBulk(
    id: string,
    payload: { students: Array<{ userId: string; recordBookNumber?: string }> },
  ) {
    return request<ApiUser['studentProfile'][]>(`/groups/${id}/students/bulk`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  removeStudentsFromGroupBulk(id: string, payload: { userIds: string[] }) {
    return request<{ count: number }>(`/groups/${id}/students/remove-bulk`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  getGroupsMeta() {
    return request<unknown>('/groups/meta')
  },
}
