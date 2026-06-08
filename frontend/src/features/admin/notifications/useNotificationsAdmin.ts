import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiNotification, ApiNotificationSetting, ApiPaginated, ApiRole } from '../../../types'
import type { ReadStatusFilter } from './notificationLabels'

export type NotificationMode = 'journal' | 'send' | 'settings'

export type NotificationFilters = {
  recipientUserId: string
  type: string
  readStatus: ReadStatusFilter
}

const defaultNotificationsResult: ApiPaginated<ApiNotification> = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 25,
  totalPages: 1,
}

function getIsRead(readStatus: ReadStatusFilter) {
  if (readStatus === 'read') return true
  if (readStatus === 'unread') return false
  return undefined
}

export function useNotificationsAdmin() {
  const [mode, setMode] = useState<NotificationMode>('journal')
  const [filters, setFilters] = useState<NotificationFilters>({
    recipientUserId: '',
    type: '',
    readStatus: '',
  })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [notificationsResult, setNotificationsResult] = useState<ApiPaginated<ApiNotification>>(defaultNotificationsResult)
  const [settings, setSettings] = useState<ApiNotificationSetting[]>([])
  const [roles, setRoles] = useState<ApiRole[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    setPage(1)
  }, [filters.readStatus, filters.recipientUserId, filters.type, mode, pageSize])

  useEffect(() => {
    void loadDictionaries()
  }, [version])

  useEffect(() => {
    let isActive = true

    async function loadData() {
      try {
        setLoading(true)
        setError('')

        if (mode === 'journal') {
          const data = await apiClient.searchNotifications({
            page,
            pageSize,
            recipientUserId: filters.recipientUserId || undefined,
            type: filters.type || undefined,
            isRead: getIsRead(filters.readStatus),
          })
          if (isActive) setNotificationsResult(data)
        } else if (mode === 'settings') {
          const data = await apiClient.listNotificationSettings()
          if (isActive) setSettings(data)
        }
      } catch {
        if (isActive) setError(mode === 'journal' ? 'Не получилось показать уведомления. Попробуйте еще раз.' : 'Не получилось показать настройки. Попробуйте еще раз.')
      } finally {
        if (isActive) setLoading(false)
      }
    }

    void loadData()

    return () => {
      isActive = false
    }
  }, [filters.readStatus, filters.recipientUserId, filters.type, mode, page, pageSize, version])

  const pageRange = useMemo(() => {
    if (notificationsResult.total === 0) return 'Нет записей'

    const from = (notificationsResult.page - 1) * notificationsResult.pageSize + 1
    const to = Math.min(notificationsResult.page * notificationsResult.pageSize, notificationsResult.total)

    return `${from}-${to} из ${notificationsResult.total}`
  }, [notificationsResult.page, notificationsResult.pageSize, notificationsResult.total])

  async function loadDictionaries() {
    try {
      const rolesData = await apiClient.listRoles()

      setRoles(rolesData)
    } catch {
      setError('Не получилось показать справочники. Попробуйте обновить страницу.')
    }
  }

  function refresh() {
    setVersion((value) => value + 1)
  }

  return {
    error,
    filters,
    loading,
    mode,
    notificationsResult,
    page,
    pageRange,
    pageSize,
    refresh,
    roles,
    setFilters,
    setMode,
    setPage,
    setPageSize,
    settings,
  }
}
