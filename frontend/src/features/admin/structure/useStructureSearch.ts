import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiDepartment, ApiGroupFull, ApiPaginated } from '../../../types'

export type StructureMode = 'groups' | 'departments'

export type GroupFilters = {
  search: string
  departmentId: string
  course: string
}

const defaultGroupsResult: ApiPaginated<ApiGroupFull> = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 25,
  totalPages: 1,
}

export function useStructureSearch() {
  const [mode, setMode] = useState<StructureMode>('groups')
  const [filters, setFilters] = useState<GroupFilters>({
    search: '',
    departmentId: '',
    course: '',
  })
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [groupsResult, setGroupsResult] = useState<ApiPaginated<ApiGroupFull>>(defaultGroupsResult)
  const [departments, setDepartments] = useState<ApiDepartment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const timerId = window.setTimeout(() => setDebouncedSearch(filters.search.trim()), 350)
    return () => window.clearTimeout(timerId)
  }, [filters.search])

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, filters.course, filters.departmentId, pageSize])

  useEffect(() => {
    void loadDictionaries()
  }, [version])

  useEffect(() => {
    let isActive = true

    async function loadGroups() {
      try {
        setLoading(true)
        setError('')

        const data = await apiClient.searchGroups({
          page,
          pageSize,
          search: debouncedSearch || undefined,
          departmentId: filters.departmentId || undefined,
          course: filters.course ? Number(filters.course) : undefined,
          status: 'ACTIVE',
        })

        if (isActive) setGroupsResult(data)
      } catch {
        if (isActive) setError('Не получилось показать группы. Попробуйте еще раз.')
      } finally {
        if (isActive) setLoading(false)
      }
    }

    void loadGroups()

    return () => {
      isActive = false
    }
  }, [debouncedSearch, filters.course, filters.departmentId, page, pageSize, version])

  const departmentsWithGroupCount = useMemo(() => {
    const counts = new Map<string, number>()

    for (const group of groupsResult.items) {
      if (!group.department?.id) continue
      counts.set(group.department.id, (counts.get(group.department.id) ?? 0) + 1)
    }

    return departments.map((department) => ({
      department,
      groupCount: counts.get(department.id) ?? 0,
    }))
  }, [departments, groupsResult.items])

  const pageRange = useMemo(() => {
    if (groupsResult.total === 0) return 'Нет записей'

    const from = (groupsResult.page - 1) * groupsResult.pageSize + 1
    const to = Math.min(groupsResult.page * groupsResult.pageSize, groupsResult.total)

    return `${from}-${to} из ${groupsResult.total}`
  }, [groupsResult.page, groupsResult.pageSize, groupsResult.total])

  async function loadDictionaries() {
    try {
      const departmentsData = await apiClient.listDepartments()

      setDepartments(departmentsData)
    } catch {
      setError('Не получилось показать справочники. Попробуйте обновить страницу.')
    }
  }

  function updateFilters(patch: Partial<GroupFilters>) {
    setFilters((current) => ({ ...current, ...patch }))
  }

  function refresh() {
    setVersion((value) => value + 1)
  }

  return {
    departments,
    departmentsWithGroupCount,
    error,
    filters,
    groupsResult,
    loading,
    mode,
    page,
    pageRange,
    pageSize,
    refresh,
    setMode,
    setPage,
    setPageSize,
    updateFilters,
  }
}
