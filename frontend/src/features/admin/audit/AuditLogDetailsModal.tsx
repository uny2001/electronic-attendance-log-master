import type { ApiAuditLog } from '../../../types'
import { formatPersonName } from '../../../utils/view'
import { formatAuditDateTime, formatAuditValue, getAuditActionLabel, getAuditEntityLabel } from './auditLabels'

type AuditLogDetailsModalProps = {
  log: ApiAuditLog
  onClose: () => void
}

export function AuditLogDetailsModal({ log, onClose }: AuditLogDetailsModalProps) {
  return (
    <div className="admin-users-modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="admin-users-panel admin-users-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Детали изменения"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="admin-users-detail-head">
          <div>
            <h4>Детали изменения</h4>
            <p>{formatAuditDateTime(log.createdAt)}</p>
          </div>
          <button className="admin-users-modal-close" type="button" onClick={onClose}>
            Закрыть
          </button>
        </div>

        <div className="admin-students-summary admin-audit-summary">
          <div>
            <span>Пользователь</span>
            <strong>{log.user ? formatPersonName(log.user) : 'Система'}</strong>
          </div>
          <div>
            <span>Раздел</span>
            <strong>{getAuditEntityLabel(log.entityType)}</strong>
          </div>
          <div>
            <span>Действие</span>
            <strong>{getAuditActionLabel(log.action)}</strong>
          </div>
        </div>

        <div className="admin-users-form-section">
          <h5>Объект</h5>
          <p className="admin-audit-object-id">{log.entityId}</p>
        </div>

        <div className="admin-audit-values-grid">
          <section className="admin-users-form-section">
            <h5>До изменения</h5>
            <pre className="admin-audit-value">{formatAuditValue(log.oldValueJson)}</pre>
          </section>

          <section className="admin-users-form-section">
            <h5>После изменения</h5>
            <pre className="admin-audit-value">{formatAuditValue(log.newValueJson)}</pre>
          </section>
        </div>
      </section>
    </div>
  )
}
