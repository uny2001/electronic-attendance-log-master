import type { ApiAuditLog } from '../../../types'
import { formatPersonName } from '../../../utils/view'
import { formatAuditDateTime, getAuditActionLabel, getAuditEntityLabel } from './auditLabels'

type AuditLogsTableProps = {
  logs: ApiAuditLog[]
  selectedLogId: string
  loading: boolean
  page: number
  totalPages: number
  pageRange: string
  onSelectLog: (log: ApiAuditLog) => void
  onPageChange: (page: number) => void
}

export function AuditLogsTable({
  logs,
  selectedLogId,
  loading,
  page,
  totalPages,
  pageRange,
  onSelectLog,
  onPageChange,
}: AuditLogsTableProps) {
  return (
    <section className="admin-users-panel admin-users-list-panel">
      <div className="admin-users-list-head">
        <div>
          <h4>История изменений</h4>
          <p>{pageRange}</p>
        </div>
      </div>

      <div className="admin-users-table-wrap">
        <table className="admin-users-table admin-audit-table">
          <thead>
            <tr>
              <th>Дата</th>
              <th>Кто изменил</th>
              <th>Раздел</th>
              <th>Действие</th>
              <th>Объект</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr
                key={log.id}
                className={selectedLogId === log.id ? 'selected' : ''}
                onClick={() => onSelectLog(log)}
              >
                <td>{formatAuditDateTime(log.createdAt)}</td>
                <td>
                  <strong>{log.user ? formatPersonName(log.user) : 'Система'}</strong>
                  {log.user?.email && <small>{log.user.email}</small>}
                </td>
                <td>{getAuditEntityLabel(log.entityType)}</td>
                <td>{getAuditActionLabel(log.action)}</td>
                <td>
                  <small>{log.entityId}</small>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && logs.length === 0 && (
          <div className="admin-users-empty">
            <h4>Записи не найдены</h4>
            <p>Измените фильтры или выберите другой период.</p>
          </div>
        )}

        {loading && <div className="admin-users-loading">Загрузка истории изменений...</div>}
      </div>

      <div className="admin-users-pagination">
        <button disabled={page <= 1 || loading} onClick={() => onPageChange(page - 1)}>
          Назад
        </button>
        <span>
          Страница {page} из {Math.max(totalPages, 1)}
        </span>
        <button disabled={page >= totalPages || loading} onClick={() => onPageChange(page + 1)}>
          Вперед
        </button>
      </div>
    </section>
  )
}
