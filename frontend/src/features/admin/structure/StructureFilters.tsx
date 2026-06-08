import type { ApiDepartment } from '../../../types'
import type { GroupFilters, StructureMode } from './useStructureSearch'

type StructureFiltersProps = {
  mode: StructureMode
  filters: GroupFilters
  departments: ApiDepartment[]
  pageSize: number
  onChange: (patch: Partial<GroupFilters>) => void
  onPageSizeChange: (value: number) => void
}

export function StructureFilters({
  mode,
  filters,
  departments,
  pageSize,
  onChange,
  onPageSizeChange,
}: StructureFiltersProps) {
  if (mode === 'departments') return null

  return (
    <section className="admin-users-filters" aria-label="Фильтры групп">
      <label className="admin-users-field admin-users-search-field">
        <span>Поиск</span>
        <input
          type="search"
          placeholder="Название группы или куратор"
          value={filters.search}
          onChange={(event) => onChange({ search: event.target.value })}
        />
      </label>

      <label className="admin-users-field">
        <span>Отделение</span>
        <select value={filters.departmentId} onChange={(event) => onChange({ departmentId: event.target.value })}>
          <option value="">Все отделения</option>
          {departments.map((department) => (
            <option key={department.id} value={department.id}>
              {department.name}
            </option>
          ))}
        </select>
      </label>

      <label className="admin-users-field">
        <span>Курс</span>
        <select value={filters.course} onChange={(event) => onChange({ course: event.target.value })}>
          <option value="">Все курсы</option>
          <option value="1">1 курс</option>
          <option value="2">2 курс</option>
          <option value="3">3 курс</option>
          <option value="4">4 курс</option>
          <option value="5">5 курс</option>
          <option value="6">6 курс</option>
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
