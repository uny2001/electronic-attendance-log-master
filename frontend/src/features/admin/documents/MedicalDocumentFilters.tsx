import { documentStatusOptions } from './documentLabels'
import type { MedicalDocumentFilters as MedicalDocumentFiltersState } from './useMedicalDocumentsSearch'

type MedicalDocumentFiltersProps = {
  filters: MedicalDocumentFiltersState
  pageSize: number
  onChange: (patch: Partial<MedicalDocumentFiltersState>) => void
  onPageSizeChange: (value: number) => void
}

export function MedicalDocumentFilters({ filters, pageSize, onChange, onPageSizeChange }: MedicalDocumentFiltersProps) {
  return (
    <section className="admin-users-filters" aria-label="Фильтры справок">
      <label className="admin-users-field">
        <span>Статус</span>
        <select value={filters.status} onChange={(event) => onChange({ status: event.target.value })}>
          {documentStatusOptions.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
      </label>

      <label className="admin-users-field">
        <span>С</span>
        <input type="date" value={filters.from} onChange={(event) => onChange({ from: event.target.value })} />
      </label>

      <label className="admin-users-field">
        <span>По</span>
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
