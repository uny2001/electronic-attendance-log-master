import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiAuditLog, ApiPaginated } from '../../../types'

export type AuditFilters = {
  userId: string
  entityType: string
  action: string
  from: string
  to: string
}

const defaultResult: ApiPaginated<ApiAuditLog> = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 25,
  totalPages: 1,
}

export function useAuditLogsSearch() {
  const [filters, setFilters] = useState<AuditFilters>({
    userId: '',
    entityType: '',
    action: '',
    from: '',
    to: '',
  })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [result, setResult] = useState<ApiPaginated<ApiAuditLog>>(defaultResult)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    setPage(1)
  }, [filters.action, filters.entityType, filters.from, filters.to, filters.userId, pageSize])

  useEffect(() => {
    let isActive = true

    async function loadAuditLogs() {
      try {
        setLoading(true)
        setError('')

        const data = await apiClient.listAuditLogs({
          page,
          pageSize,
          userId: filters.userId || undefined,
          entityType: filters.entityType || undefined,
          action: filters.action || undefined,
          from: filters.from || undefined,
          to: filters.to || undefined,
        })

        if (isActive) setResult(data)
      } catch {
        if (isActive) setError('Не получилось показать историю изменений. Попробуйте еще раз.')
      } finally {
        if (isActive) setLoading(false)
      }
    }

    void loadAuditLogs()

    return () => {
      isActive = false
    }
  }, [filters.action, filters.entityType, filters.from, filters.to, filters.userId, page, pageSize, version])

  const pageRange = useMemo(() => {
    if (result.total === 0) return 'Нет записей'

    const from = (result.page - 1) * result.pageSize + 1
    const to = Math.min(result.page * result.pageSize, result.total)

    return `${from}-${to} из ${result.total}`
  }, [result.page, result.pageSize, result.total])

  function updateFilters(patch: Partial<AuditFilters>) {
    setFilters((current) => ({ ...current, ...patch }))
  }

  function refresh() {
    setVersion((value) => value + 1)
  }

  return {
    error,
    filters,
    loading,
    page,
    pageRange,
    pageSize,
    refresh,
    result,
    setPage,
    setPageSize,
    updateFilters,
  }
}
