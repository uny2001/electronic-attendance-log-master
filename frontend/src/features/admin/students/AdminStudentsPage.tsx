import { useState } from 'react'
import type { ApiUser } from '../../../types'
import { StudentDetailsModal } from './StudentDetailsModal'
import { StudentFilters } from './StudentFilters'
import { StudentsTable } from './StudentsTable'
import { useStudentsSearch } from './useStudentsSearch'

export function AdminStudentsPage() {
  const {
    error: searchError,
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
  } = useStudentsSearch()

  const [selectedStudent, setSelectedStudent] = useState<ApiUser | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')

  function handleSelectStudent(student: ApiUser) {
    setSelectedStudent(student)
    setMessage('')
    setActionError('')
  }

  function handleCloseEditor() {
    if (submitting) return
    setSelectedStudent(null)
  }

  function handleSaved(nextMessage: string) {
    setMessage(nextMessage)
    setActionError('')
    setSelectedStudent(null)
    refresh()
  }

  return (
    <section className="admin-users-screen">
      <div className="admin-users-head">
        <div>
          <p className="admin-feature-eyebrow">Студенты</p>
          <h4>Учебные профили</h4>
          <p>Работайте с группой, номером зачетки и статусом обучения студента.</p>
        </div>
      </div>

      <StudentFilters
        filters={filters}
        pageSize={pageSize}
        onChange={updateFilters}
        onPageSizeChange={setPageSize}
      />

      {(searchError || actionError) && <div className="admin-users-alert error">{searchError || actionError}</div>}
      {message && <div className="admin-users-alert success">{message}</div>}

      <StudentsTable
        students={result.items}
        selectedStudentId={selectedStudent?.id ?? ''}
        loading={loading}
        page={page}
        totalPages={result.totalPages}
        pageRange={pageRange}
        onSelectStudent={handleSelectStudent}
        onPageChange={setPage}
      />

      {selectedStudent && (
        <StudentDetailsModal
          student={selectedStudent}
          submitting={submitting}
          onClose={handleCloseEditor}
          onSubmittingChange={setSubmitting}
          onSaved={handleSaved}
          onError={setActionError}
        />
      )}
    </section>
  )
}
