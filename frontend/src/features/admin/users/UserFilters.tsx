import type { ApiRole } from '../../../types'
import { mapRoleLabel } from '../../../utils/view'
import type { UserFilters as UserFiltersState } from './useUsersSearch'

type UserFiltersProps = {
  filters: UserFiltersState
  roles: ApiRole[]
  pageSize: number
  onChange: (patch: Partial<UserFiltersState>) => void
  onPageSizeChange: (value: number) => void
}

const statusOptions = [
  { value: '', label: 'Все статусы' },
  { value: 'ACTIVE', label: 'Активные' },
  { value: 'INACTIVE', label: 'Отключенные' },
  { value: 'BLOCKED', label: 'Заблокированные' },
]

export function UserFilters({ filters, roles, pageSize, onChange, onPageSizeChange }: UserFiltersProps) {
  return (
    <section className="admin-users-filters" aria-label="Фильтры пользователей">
      <label className="admin-users-field admin-users-search-field">
        <span>Поиск</span>
        <input
          type="search"
          placeholder="ФИО, email или телефон"
          value={filters.search}
          onChange={(event) => onChange({ search: event.target.value })}
        />
      </label>

      <label className="admin-users-field">
        <span>Роль</span>
        <select value={filters.role} onChange={(event) => onChange({ role: event.target.value })}>
          <option value="">Все роли</option>
          {roles.map((role) => (
            <option key={role.id} value={role.code}>
              {mapRoleLabel(role.code)}
            </option>
          ))}
        </select>
      </label>

      <label className="admin-users-field">
        <span>Статус аккаунта</span>
        <select value={filters.status} onChange={(event) => onChange({ status: event.target.value })}>
          {statusOptions.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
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
