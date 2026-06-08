import { useState } from 'react'
import type { ApiAuthUser, ApiMedicalDocument } from '../../../types'
import { MedicalDocumentDetailsModal } from './MedicalDocumentDetailsModal'
import { MedicalDocumentFilters } from './MedicalDocumentFilters'
import { MedicalDocumentsTable } from './MedicalDocumentsTable'
import { useMedicalDocumentsSearch } from './useMedicalDocumentsSearch'

type AdminDocumentsPageProps = {
  currentUser: ApiAuthUser | null
}

export function AdminDocumentsPage({ currentUser }: AdminDocumentsPageProps) {
  const {
    error: searchError,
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
  } = useMedicalDocumentsSearch()

  const [selectedDocument, setSelectedDocument] = useState<ApiMedicalDocument | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')

  function openDocument(document: ApiMedicalDocument) {
    setSelectedDocument(document)
    setMessage('')
    setActionError('')
  }

  function closeEditor() {
    if (submitting) return
    setSelectedDocument(null)
  }

  function handleSaved(nextMessage: string) {
    setMessage(nextMessage)
    setActionError('')
    setSelectedDocument(null)
    refresh()
  }

  return (
    <section className="admin-users-screen">
      <div className="admin-users-head">
        <div>
          <p className="admin-feature-eyebrow">Справки</p>
          <h4>Проверка документов</h4>
          <p>Проверяйте загруженные справки, сохраняйте решение и комментарий.</p>
        </div>
      </div>

      <MedicalDocumentFilters
        filters={filters}
        pageSize={pageSize}
        onChange={updateFilters}
        onPageSizeChange={setPageSize}
      />

      {(searchError || actionError) && <div className="admin-users-alert error">{searchError || actionError}</div>}
      {message && <div className="admin-users-alert success">{message}</div>}

      <MedicalDocumentsTable
        documents={result.items}
        selectedDocumentId={selectedDocument?.id ?? ''}
        loading={loading}
        page={page}
        totalPages={result.totalPages}
        pageRange={pageRange}
        onSelectDocument={openDocument}
        onPageChange={setPage}
      />

      {selectedDocument && (
        <MedicalDocumentDetailsModal
          currentUser={currentUser}
          document={selectedDocument}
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
