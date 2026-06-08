import { useState } from 'react'
import type { ApiAuditLog } from '../../../types'
import { AuditFiltersPanel } from './AuditFiltersPanel'
import { AuditLogDetailsModal } from './AuditLogDetailsModal'
import { AuditLogsTable } from './AuditLogsTable'
import { useAuditLogsSearch } from './useAuditLogsSearch'

export function AdminAuditPage() {
  const {
    error,
    filters,
    loading,
    page,
    pageRange,
    pageSize,
    result,
    setPage,
    setPageSize,
    updateFilters,
  } = useAuditLogsSearch()

  const [selectedLog, setSelectedLog] = useState<ApiAuditLog | null>(null)

  return (
    <section className="admin-users-screen">
      <div className="admin-users-head">
        <div>
          <p className="admin-feature-eyebrow">Аудит</p>
          <h4>История изменений</h4>
          <p>Проверяйте, кто и когда менял данные в журнале. Раздел только для просмотра.</p>
        </div>
      </div>

      <AuditFiltersPanel
        filters={filters}
        pageSize={pageSize}
        onChange={updateFilters}
        onPageSizeChange={setPageSize}
      />

      {error && <div className="admin-users-alert error">{error}</div>}

      <AuditLogsTable
        logs={result.items}
        selectedLogId={selectedLog?.id ?? ''}
        loading={loading}
        page={page}
        totalPages={result.totalPages}
        pageRange={pageRange}
        onSelectLog={setSelectedLog}
        onPageChange={setPage}
      />

      {selectedLog && <AuditLogDetailsModal log={selectedLog} onClose={() => setSelectedLog(null)} />}
    </section>
  )
}
