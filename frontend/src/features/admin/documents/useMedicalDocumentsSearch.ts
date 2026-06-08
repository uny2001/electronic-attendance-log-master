import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiMedicalDocument, ApiPaginated } from '../../../types'

export type MedicalDocumentFilters = {
  status: string
  from: string
  to: string
}

const defaultResult: ApiPaginated<ApiMedicalDocument> = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 25,
  totalPages: 1,
}

export function useMedicalDocumentsSearch() {
  const [filters, setFilters] = useState<MedicalDocumentFilters>({
    status: 'PENDING',
    from: '',
    to: '',
  })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [result, setResult] = useState<ApiPaginated<ApiMedicalDocument>>(defaultResult)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    setPage(1)
  }, [filters.from, filters.status, filters.to, pageSize])

  useEffect(() => {
    let isActive = true

    async function loadDocuments() {
      try {
        setLoading(true)
        setError('')

        const data = await apiClient.searchMedicalDocuments({
          page,
          pageSize,
          status: filters.status ? (filters.status as ApiMedicalDocument['status']) : undefined,
          from: filters.from || undefined,
          to: filters.to || undefined,
        })

        if (isActive) setResult(data)
      } catch {
        if (isActive) setError('Не получилось показать справки. Попробуйте еще раз.')
      } finally {
        if (isActive) setLoading(false)
      }
    }

    void loadDocuments()

    return () => {
      isActive = false
    }
  }, [filters.from, filters.status, filters.to, page, pageSize, version])

  const pageRange = useMemo(() => {
    if (result.total === 0) return 'Нет записей'

    const from = (result.page - 1) * result.pageSize + 1
    const to = Math.min(result.page * result.pageSize, result.total)

    return `${from}-${to} из ${result.total}`
  }, [result.page, result.pageSize, result.total])

  function updateFilters(patch: Partial<MedicalDocumentFilters>) {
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
