import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiPaginated, ApiUser } from '../../../types'
import type { StudentStatus } from './studentLabels'

export type StudentFilters = {
  search: string
  groupId: string
  studentStatus: string
  accountStatus: string
}

const defaultResult: ApiPaginated<ApiUser> = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 25,
  totalPages: 1,
}

export function useStudentsSearch() {
  const [filters, setFilters] = useState<StudentFilters>({
    search: '',
    groupId: '',
    studentStatus: '',
    accountStatus: '',
  })
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [result, setResult] = useState<ApiPaginated<ApiUser>>(defaultResult)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const timerId = window.setTimeout(() => setDebouncedSearch(filters.search.trim()), 350)
    return () => window.clearTimeout(timerId)
  }, [filters.search])

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, filters.accountStatus, filters.groupId, filters.studentStatus, pageSize])

  useEffect(() => {
    let isActive = true

    async function loadStudents() {
      try {
        setLoading(true)
        setError('')

        const data = await apiClient.searchUsers({
          page,
          pageSize,
          role: 'student',
          search: debouncedSearch || undefined,
          groupId: filters.groupId || undefined,
          status: filters.accountStatus ? (filters.accountStatus as ApiUser['status']) : undefined,
          studentStatus: filters.studentStatus ? (filters.studentStatus as StudentStatus) : undefined,
        })

        if (isActive) setResult(data)
      } catch {
        if (isActive) setError('Не получилось показать студентов. Попробуйте еще раз.')
      } finally {
        if (isActive) setLoading(false)
      }
    }

    void loadStudents()

    return () => {
      isActive = false
    }
  }, [debouncedSearch, filters.accountStatus, filters.groupId, filters.studentStatus, page, pageSize, version])

  const pageRange = useMemo(() => {
    if (result.total === 0) return 'Нет записей'

    const from = (result.page - 1) * result.pageSize + 1
    const to = Math.min(result.page * result.pageSize, result.total)

    return `${from}-${to} из ${result.total}`
  }, [result.page, result.pageSize, result.total])

  function updateFilters(patch: Partial<StudentFilters>) {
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
    refresh,
    setPage,
    setPageSize,
    updateFilters,
  }
}
