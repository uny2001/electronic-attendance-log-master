import type { ApiAuditLog, ApiNotification, ApiNotificationSetting, ApiPaginated } from '../../types'
import { request, toQuery } from '../http'

export const notificationsApi = {
  listNotifications(recipientUserId?: string) {
    const query = recipientUserId ? `?recipientUserId=${encodeURIComponent(recipientUserId)}` : ''
    return request<ApiNotification[]>(`/notifications${query}`)
  },
  searchNotifications(filters: {
    page?: number
    pageSize?: number
    recipientUserId?: string
    type?: string
    isRead?: boolean
  }) {
    return request<ApiPaginated<ApiNotification>>(`/notifications/search${toQuery(filters)}`)
  },
  createNotification(payload: {
    recipientUserId: string
    type: string
    title: string
    message: string
    channelSystem: boolean
    channelEmail: boolean
  }) {
    return request<ApiNotification>('/notifications', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  createBulkNotification(payload: {
    recipientUserIds?: string[]
    groupIds?: string[]
    roleCodes?: string[]
    type: string
    title: string
    message: string
    channelSystem?: boolean
    channelEmail?: boolean
  }) {
    return request<{ count: number; recipientUserIds: string[] }>('/notifications/bulk', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  updateNotification(
    id: string,
    payload: {
      type?: string
      title?: string
      message?: string
      channelSystem?: boolean
      channelEmail?: boolean
      isRead?: boolean
    },
  ) {
    return request<ApiNotification>(`/notifications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  deleteNotification(id: string) {
    return request<ApiNotification>(`/notifications/${id}`, {
      method: 'DELETE',
    })
  },
  listNotificationSettings(userId?: string) {
    const query = userId ? `?userId=${encodeURIComponent(userId)}` : ''
    return request<ApiNotificationSetting[]>(`/notifications/settings${query}`)
  },
  upsertNotificationSetting(payload: {
    userId: string
    eventType: string
    systemEnabled: boolean
    emailEnabled: boolean
  }) {
    return request<ApiNotificationSetting>('/notifications/settings', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  deleteNotificationSetting(id: string) {
    return request<ApiNotificationSetting>(`/notifications/settings/${id}`, {
      method: 'DELETE',
    })
  },
  listAuditLogs(
    filters: {
      page?: number
      pageSize?: number
      userId?: string
      entityType?: string
      entityId?: string
      action?: string
      from?: string
      to?: string
    } = {},
  ) {
    return request<ApiPaginated<ApiAuditLog>>(`/notifications/audit-logs${toQuery(filters)}`)
  },
  getNotificationsMeta() {
    return request<unknown>('/notifications/meta')
  },
}
