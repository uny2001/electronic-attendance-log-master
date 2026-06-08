import { GroupSearchSelect } from '../shared/GroupSearchSelect'
import { accountStatusOptions, studentStatusOptions } from './studentLabels'
import type { StudentFilters as StudentFiltersState } from './useStudentsSearch'

type StudentFiltersProps = {
  filters: StudentFiltersState
  pageSize: number
  onChange: (patch: Partial<StudentFiltersState>) => void
  onPageSizeChange: (value: number) => void
}

export function StudentFilters({ filters, pageSize, onChange, onPageSizeChange }: StudentFiltersProps) {
  return (
    <section className="admin-users-filters admin-students-filters" aria-label="Фильтры студентов">
      <label className="admin-users-field admin-users-search-field">
        <span>Поиск</span>
        <input
          type="search"
          placeholder="ФИО, email или телефон"
          value={filters.search}
          onChange={(event) => onChange({ search: event.target.value })}
        />
      </label>

      <GroupSearchSelect
        label="Группа"
        value={filters.groupId}
        emptyLabel="Все группы"
        placeholder="Название группы"
        onChange={(groupId) => onChange({ groupId })}
      />

      <label className="admin-users-field">
        <span>Статус обучения</span>
        <select value={filters.studentStatus} onChange={(event) => onChange({ studentStatus: event.target.value })}>
          {studentStatusOptions.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
      </label>

      <label className="admin-users-field">
        <span>Статус аккаунта</span>
        <select value={filters.accountStatus} onChange={(event) => onChange({ accountStatus: event.target.value })}>
          {accountStatusOptions.map((status) => (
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
