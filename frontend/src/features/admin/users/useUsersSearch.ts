import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiPaginated, ApiRole, ApiUser } from '../../../types'

export type UserFilters = {
  search: string
  role: string
  status: string
}

const defaultResult: ApiPaginated<ApiUser> = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 25,
  totalPages: 1,
}

export function useUsersSearch() {
  const [filters, setFilters] = useState<UserFilters>({
    search: '',
    role: '',
    status: '',
  })
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [result, setResult] = useState<ApiPaginated<ApiUser>>(defaultResult)
  const [roles, setRoles] = useState<ApiRole[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const timerId = window.setTimeout(() => setDebouncedSearch(filters.search.trim()), 350)
    return () => window.clearTimeout(timerId)
  }, [filters.search])

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, filters.role, filters.status, pageSize])

  useEffect(() => {
    async function loadDictionaries() {
      try {
        const rolesData = await apiClient.listRoles()
        setRoles(rolesData)
      } catch {
        setError('Не получилось показать фильтры. Попробуйте обновить страницу.')
      }
    }

    void loadDictionaries()
  }, [])

  useEffect(() => {
    let isActive = true

    async function loadUsers() {
      try {
        setLoading(true)
        setError('')
        const data = await apiClient.searchUsers({
          page,
          pageSize,
          search: debouncedSearch || undefined,
          role: filters.role || undefined,
          status: filters.status ? (filters.status as ApiUser['status']) : undefined,
        })

        if (isActive) setResult(data)
      } catch {
        if (isActive) setError('Не получилось показать список. Попробуйте еще раз.')
      } finally {
        if (isActive) setLoading(false)
      }
    }

    void loadUsers()

    return () => {
      isActive = false
    }
  }, [debouncedSearch, filters.role, filters.status, page, pageSize, version])

  const pageRange = useMemo(() => {
    if (result.total === 0) return 'Нет записей'

    const from = (result.page - 1) * result.pageSize + 1
    const to = Math.min(result.page * result.pageSize, result.total)

    return `${from}-${to} из ${result.total}`
  }, [result.page, result.pageSize, result.total])

  function updateFilters(patch: Partial<UserFilters>) {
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
    result,
    roles,
    refresh,
    setPage,
    setPageSize,
    updateFilters,
  }
}
