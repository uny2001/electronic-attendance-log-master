import { UserSearchSelect } from '../shared/UserSearchSelect'
import { auditActionOptions, auditEntityOptions } from './auditLabels'
import type { AuditFilters } from './useAuditLogsSearch'

type AuditFiltersPanelProps = {
  filters: AuditFilters
  pageSize: number
  onChange: (patch: Partial<AuditFilters>) => void
  onPageSizeChange: (pageSize: number) => void
}

export function AuditFiltersPanel({ filters, pageSize, onChange, onPageSizeChange }: AuditFiltersPanelProps) {
  return (
    <section className="admin-users-filters" aria-label="Фильтры истории изменений">
      <UserSearchSelect
        label="Пользователь"
        value={filters.userId}
        emptyLabel="Все пользователи"
        placeholder="Фамилия или email пользователя"
        onChange={(userId) => onChange({ userId })}
      />

      <label className="admin-users-field">
        <span>Раздел</span>
        <select value={filters.entityType} onChange={(event) => onChange({ entityType: event.target.value })}>
          {auditEntityOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="admin-users-field">
        <span>Действие</span>
        <select value={filters.action} onChange={(event) => onChange({ action: event.target.value })}>
          {auditActionOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="admin-users-field">
        <span>С даты</span>
        <input type="date" value={filters.from} onChange={(event) => onChange({ from: event.target.value })} />
      </label>

      <label className="admin-users-field">
        <span>По дату</span>
        <input type="date" value={filters.to} onChange={(event) => onChange({ to: event.target.value })} />
      </label>

      <label className="admin-users-field admin-users-page-size">
        <span>Строк</span>
        <select value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))}>
          <option value={25}>25</option>
          <option value={50}>50</option>
          <option value={100}>100</option>
        </select>
      </label>
    </section>
  )
}
