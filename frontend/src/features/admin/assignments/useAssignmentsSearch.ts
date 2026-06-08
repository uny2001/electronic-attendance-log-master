import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiDepartment, ApiLessonType, ApiPaginated, ApiSubjectFull, ApiTeachingAssignment } from '../../../types'
import type { AssignmentStatusFilter } from './assignmentLabels'

export type AssignmentsMode = 'subjects' | 'assignments'

export type SubjectFilters = {
  search: string
  departmentId: string
}

export type TeachingAssignmentFilters = {
  subjectId: string
  groupId: string
  teacherUserId: string
  lessonType: string
  status: AssignmentStatusFilter
}

const defaultSubjectsResult: ApiPaginated<ApiSubjectFull> = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 25,
  totalPages: 1,
}

const defaultAssignmentsResult: ApiPaginated<ApiTeachingAssignment> = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 25,
  totalPages: 1,
}

function getIsActive(status: AssignmentStatusFilter) {
  if (status === 'active') return true
  if (status === 'inactive') return false
  return undefined
}

export function useAssignmentsSearch() {
  const [mode, setMode] = useState<AssignmentsMode>('subjects')
  const [subjectFilters, setSubjectFilters] = useState<SubjectFilters>({
    search: '',
    departmentId: '',
  })
  const [assignmentFilters, setAssignmentFilters] = useState<TeachingAssignmentFilters>({
    subjectId: '',
    groupId: '',
    teacherUserId: '',
    lessonType: '',
    status: 'active',
  })
  const [debouncedSubjectSearch, setDebouncedSubjectSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [subjectsResult, setSubjectsResult] = useState<ApiPaginated<ApiSubjectFull>>(defaultSubjectsResult)
  const [assignmentsResult, setAssignmentsResult] = useState<ApiPaginated<ApiTeachingAssignment>>(defaultAssignmentsResult)
  const [subjectOptions, setSubjectOptions] = useState<ApiSubjectFull[]>([])
  const [departments, setDepartments] = useState<ApiDepartment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const timerId = window.setTimeout(() => setDebouncedSubjectSearch(subjectFilters.search.trim()), 350)
    return () => window.clearTimeout(timerId)
  }, [subjectFilters.search])

  useEffect(() => {
    setPage(1)
  }, [assignmentFilters, debouncedSubjectSearch, mode, pageSize, subjectFilters.departmentId])

  useEffect(() => {
    void loadDictionaries()
  }, [version])

  useEffect(() => {
    let isActive = true

    async function loadData() {
      try {
        setLoading(true)
        setError('')

        if (mode === 'subjects') {
          const data = await apiClient.searchSubjects({
            page,
            pageSize,
            search: debouncedSubjectSearch || undefined,
            departmentId: subjectFilters.departmentId || undefined,
          })
          if (isActive) setSubjectsResult(data)
        } else {
          const data = await apiClient.searchTeachingAssignments({
            page,
            pageSize,
            subjectId: assignmentFilters.subjectId || undefined,
            groupId: assignmentFilters.groupId || undefined,
            teacherUserId: assignmentFilters.teacherUserId || undefined,
            lessonType: assignmentFilters.lessonType ? (assignmentFilters.lessonType as ApiLessonType) : undefined,
            isActive: getIsActive(assignmentFilters.status),
          })
          if (isActive) setAssignmentsResult(data)
        }
      } catch {
        if (isActive) setError(mode === 'subjects' ? 'Не получилось показать дисциплины. Попробуйте еще раз.' : 'Не получилось показать назначения. Попробуйте еще раз.')
      } finally {
        if (isActive) setLoading(false)
      }
    }

    void loadData()

    return () => {
      isActive = false
    }
  }, [assignmentFilters, debouncedSubjectSearch, mode, page, pageSize, subjectFilters.departmentId, version])

  const pageRange = useMemo(() => {
    const result = mode === 'subjects' ? subjectsResult : assignmentsResult
    if (result.total === 0) return 'Нет записей'

    const from = (result.page - 1) * result.pageSize + 1
    const to = Math.min(result.page * result.pageSize, result.total)

    return `${from}-${to} из ${result.total}`
  }, [assignmentsResult, mode, subjectsResult])

  async function loadDictionaries() {
    try {
      const [departmentsData, subjectsData] = await Promise.all([
        apiClient.listDepartments(),
        apiClient.searchSubjects({ page: 1, pageSize: 200 }),
      ])

      setDepartments(departmentsData)
      setSubjectOptions(subjectsData.items)
    } catch {
      setError('Не получилось показать справочники. Попробуйте обновить страницу.')
    }
  }

  function refresh() {
    setVersion((value) => value + 1)
  }

  return {
    assignmentFilters,
    assignmentsResult,
    departments,
    error,
    loading,
    mode,
    page,
    pageRange,
    pageSize,
    refresh,
    setAssignmentFilters,
    setMode,
    setPage,
    setPageSize,
    setSubjectFilters,
    subjectFilters,
    subjectOptions,
    subjectsResult,
  }
}
