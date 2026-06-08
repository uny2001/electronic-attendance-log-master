import { useState } from 'react'
import type { ApiUser } from '../../../types'
import { UserDetailsPanel } from './UserDetailsPanel'
import { UserFilters } from './UserFilters'
import { UsersTable } from './UsersTable'
import { useUsersSearch } from './useUsersSearch'

export function AdminUsersPage() {
  const {
    error: searchError,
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
  } = useUsersSearch()

  const [selectedUser, setSelectedUser] = useState<ApiUser | null>(null)
  const [mode, setMode] = useState<'create' | 'edit'>('create')
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')

  function handleCreateUser() {
    setSelectedUser(null)
    setMode('create')
    setIsEditorOpen(true)
    setMessage('')
    setActionError('')
  }

  function handleSelectUser(user: ApiUser) {
    setSelectedUser(user)
    setMode('edit')
    setIsEditorOpen(true)
    setMessage('')
    setActionError('')
  }

  function handleCloseEditor() {
    if (submitting) return
    setIsEditorOpen(false)
  }

  function handleSaved(nextMessage: string) {
    setMessage(nextMessage)
    setActionError('')
    setIsEditorOpen(false)
    refresh()
  }

  return (
    <section className="admin-users-screen">
      <div className="admin-users-head">
        <div>
          <p className="admin-feature-eyebrow">Пользователи</p>
          <h4>Аккаунты и роли</h4>
          <p>Ищите людей через серверный поиск, меняйте основные данные и назначайте роли.</p>
        </div>
      </div>

      <UserFilters
        filters={filters}
        roles={roles}
        pageSize={pageSize}
        onChange={updateFilters}
        onPageSizeChange={setPageSize}
      />

      {(searchError || actionError) && <div className="admin-users-alert error">{searchError || actionError}</div>}
      {message && <div className="admin-users-alert success">{message}</div>}

      <UsersTable
        users={result.items}
        selectedUserId={selectedUser?.id ?? ''}
        loading={loading}
        page={page}
        totalPages={result.totalPages}
        pageRange={pageRange}
        onSelectUser={handleSelectUser}
        onCreateUser={handleCreateUser}
        onPageChange={setPage}
      />

      {isEditorOpen && (
        <UserDetailsPanel
          user={selectedUser}
          roles={roles}
          mode={mode}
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
