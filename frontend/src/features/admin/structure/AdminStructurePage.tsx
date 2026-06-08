import { useState } from 'react'
import type { ApiDepartment, ApiGroupFull } from '../../../types'
import { DepartmentDetailsModal } from './DepartmentDetailsModal'
import { DepartmentsTable } from './DepartmentsTable'
import { GroupDetailsModal } from './GroupDetailsModal'
import { GroupsTable } from './GroupsTable'
import { StructureFilters } from './StructureFilters'
import { useStructureSearch } from './useStructureSearch'

export function AdminStructurePage() {
  const {
    departments,
    departmentsWithGroupCount,
    error: searchError,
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
  } = useStructureSearch()

  const [selectedGroup, setSelectedGroup] = useState<ApiGroupFull | null>(null)
  const [selectedDepartment, setSelectedDepartment] = useState<ApiDepartment | null>(null)
  const [editor, setEditor] = useState<'group' | 'department' | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')

  function openCreateGroup() {
    setSelectedGroup(null)
    setEditor('group')
    setMessage('')
    setActionError('')
  }

  function openGroup(group: ApiGroupFull) {
    setSelectedGroup(group)
    setEditor('group')
    setMessage('')
    setActionError('')
  }

  function openCreateDepartment() {
    setSelectedDepartment(null)
    setEditor('department')
    setMessage('')
    setActionError('')
  }

  function openDepartment(department: ApiDepartment) {
    setSelectedDepartment(department)
    setEditor('department')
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
          <p className="admin-feature-eyebrow">Учебная структура</p>
          <h4>Группы и отделения</h4>
          <p>Настраивайте рабочие группы, курсы, отделения и кураторов.</p>
        </div>
      </div>

      <div className="admin-structure-tabs" role="tablist" aria-label="Виды учебной структуры">
        <button className={mode === 'groups' ? 'active' : ''} onClick={() => setMode('groups')}>
          Группы
        </button>
        <button className={mode === 'departments' ? 'active' : ''} onClick={() => setMode('departments')}>
          Отделения
        </button>
      </div>

      <StructureFilters
        mode={mode}
        filters={filters}
        departments={departments}
        pageSize={pageSize}
        onChange={updateFilters}
        onPageSizeChange={setPageSize}
      />

      {(searchError || actionError) && <div className="admin-users-alert error">{searchError || actionError}</div>}
      {message && <div className="admin-users-alert success">{message}</div>}

      {mode === 'groups' ? (
        <GroupsTable
          groups={groupsResult.items}
          selectedGroupId={selectedGroup?.id ?? ''}
          loading={loading}
          page={page}
          totalPages={groupsResult.totalPages}
          pageRange={pageRange}
          onCreateGroup={openCreateGroup}
          onSelectGroup={openGroup}
          onPageChange={setPage}
        />
      ) : (
        <DepartmentsTable
          departments={departmentsWithGroupCount}
          selectedDepartmentId={selectedDepartment?.id ?? ''}
          onCreateDepartment={openCreateDepartment}
          onSelectDepartment={openDepartment}
        />
      )}

      {editor === 'group' && (
        <GroupDetailsModal
          group={selectedGroup}
          departments={departments}
          submitting={submitting}
          onClose={closeEditor}
          onSubmittingChange={setSubmitting}
          onSaved={handleSaved}
          onError={setActionError}
        />
      )}

      {editor === 'department' && (
        <DepartmentDetailsModal
          department={selectedDepartment}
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
