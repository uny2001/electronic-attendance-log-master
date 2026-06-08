import { useState } from 'react'
import type { ApiSubjectFull, ApiTeachingAssignment } from '../../../types'
import { AssignmentFilters } from './AssignmentFilters'
import { SubjectDetailsModal } from './SubjectDetailsModal'
import { SubjectsTable } from './SubjectsTable'
import { TeachingAssignmentDetailsModal } from './TeachingAssignmentDetailsModal'
import { TeachingAssignmentsTable } from './TeachingAssignmentsTable'
import { useAssignmentsSearch } from './useAssignmentsSearch'

export function AdminAssignmentsPage() {
  const {
    assignmentFilters,
    assignmentsResult,
    departments,
    error: searchError,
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
  } = useAssignmentsSearch()

  const [selectedSubject, setSelectedSubject] = useState<ApiSubjectFull | null>(null)
  const [selectedAssignment, setSelectedAssignment] = useState<ApiTeachingAssignment | null>(null)
  const [editor, setEditor] = useState<'subject' | 'assignment' | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')

  function openCreateSubject() {
    setSelectedSubject(null)
    setEditor('subject')
    setMessage('')
    setActionError('')
  }

  function openSubject(subject: ApiSubjectFull) {
    setSelectedSubject(subject)
    setEditor('subject')
    setMessage('')
    setActionError('')
  }

  function openCreateAssignment() {
    setSelectedAssignment(null)
    setEditor('assignment')
    setMessage('')
    setActionError('')
  }

  function openAssignment(assignment: ApiTeachingAssignment) {
    setSelectedAssignment(assignment)
    setEditor('assignment')
    setMessage('')
    setActionError('')
  }

  function closeEditor() {
    if (submitting) return
    setEditor(null)
  }

  function handleSaved(nextMessage: string) {
    setMessage(nextMessage)
    setActionError('')
    setEditor(null)
    refresh()
  }

  return (
    <section className="admin-users-screen">
      <div className="admin-users-head">
        <div>
          <p className="admin-feature-eyebrow">Дисциплины и назначения</p>
          <h4>Кто что ведет</h4>
          <p>Сначала создайте дисциплину, затем назначьте преподавателя на группу и тип занятия.</p>
        </div>
      </div>

      <div className="admin-structure-tabs" role="tablist" aria-label="Виды раздела">
        <button className={mode === 'subjects' ? 'active' : ''} onClick={() => setMode('subjects')}>
          Дисциплины
        </button>
        <button className={mode === 'assignments' ? 'active' : ''} onClick={() => setMode('assignments')}>
          Назначения
        </button>
      </div>

      <AssignmentFilters
        mode={mode}
        subjectFilters={subjectFilters}
        assignmentFilters={assignmentFilters}
        departments={departments}
        subjects={subjectOptions}
        pageSize={pageSize}
        onSubjectFiltersChange={(patch) => setSubjectFilters((current) => ({ ...current, ...patch }))}
        onAssignmentFiltersChange={(patch) => setAssignmentFilters((current) => ({ ...current, ...patch }))}
        onPageSizeChange={setPageSize}
      />

      {(searchError || actionError) && <div className="admin-users-alert error">{searchError || actionError}</div>}
      {message && <div className="admin-users-alert success">{message}</div>}

      {mode === 'subjects' ? (
        <SubjectsTable
          subjects={subjectsResult.items}
          selectedSubjectId={selectedSubject?.id ?? ''}
          loading={loading}
          page={page}
          totalPages={subjectsResult.totalPages}
          pageRange={pageRange}
          onCreateSubject={openCreateSubject}
          onSelectSubject={openSubject}
          onPageChange={setPage}
        />
      ) : (
        <TeachingAssignmentsTable
          assignments={assignmentsResult.items}
          selectedAssignmentId={selectedAssignment?.id ?? ''}
          loading={loading}
          page={page}
          totalPages={assignmentsResult.totalPages}
          pageRange={pageRange}
          onCreateAssignment={openCreateAssignment}
          onSelectAssignment={openAssignment}
          onPageChange={setPage}
        />
      )}

      {editor === 'subject' && (
        <SubjectDetailsModal
          subject={selectedSubject}
          departments={departments}
          submitting={submitting}
          onClose={closeEditor}
          onSubmittingChange={setSubmitting}
          onSaved={handleSaved}
          onError={setActionError}
        />
      )}

      {editor === 'assignment' && (
        <TeachingAssignmentDetailsModal
          assignment={selectedAssignment}
          subjects={subjectOptions}
          submitting={submitting}
          onClose={closeEditor}
          onSubmittingChange={setSubmitting}
          onSaved={handleSaved}
          onError={setActionError}
        />
      )}
    </section>
  )
}
