import type { ApiDepartment, ApiSubjectFull } from '../../../types'
import { GroupSearchSelect } from '../shared/GroupSearchSelect'
import { UserSearchSelect } from '../shared/UserSearchSelect'
import { assignmentStatusOptions, lessonTypeOptions } from './assignmentLabels'
import type { AssignmentsMode, SubjectFilters, TeachingAssignmentFilters } from './useAssignmentsSearch'

type AssignmentFiltersProps = {
  mode: AssignmentsMode
  subjectFilters: SubjectFilters
  assignmentFilters: TeachingAssignmentFilters
  departments: ApiDepartment[]
  subjects: ApiSubjectFull[]
  pageSize: number
  onSubjectFiltersChange: (patch: Partial<SubjectFilters>) => void
  onAssignmentFiltersChange: (patch: Partial<TeachingAssignmentFilters>) => void
  onPageSizeChange: (value: number) => void
}

export function AssignmentFilters({
  mode,
  subjectFilters,
  assignmentFilters,
  departments,
  subjects,
  pageSize,
  onSubjectFiltersChange,
  onAssignmentFiltersChange,
  onPageSizeChange,
}: AssignmentFiltersProps) {
  if (mode === 'subjects') {
    return (
      <section className="admin-users-filters" aria-label="Фильтры дисциплин">
        <label className="admin-users-field admin-users-search-field">
          <span>Поиск</span>
          <input
            type="search"
            placeholder="Название дисциплины"
            value={subjectFilters.search}
            onChange={(event) => onSubjectFiltersChange({ search: event.target.value })}
          />
        </label>

        <label className="admin-users-field">
          <span>Отделение</span>
          <select value={subjectFilters.departmentId} onChange={(event) => onSubjectFiltersChange({ departmentId: event.target.value })}>
            <option value="">Все отделения</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </label>

        <PageSizeField pageSize={pageSize} onPageSizeChange={onPageSizeChange} />
      </section>
    )
  }

  return (
    <section className="admin-users-filters" aria-label="Фильтры назначений">
      <label className="admin-users-field">
        <span>Дисциплина</span>
        <select value={assignmentFilters.subjectId} onChange={(event) => onAssignmentFiltersChange({ subjectId: event.target.value })}>
          <option value="">Все дисциплины</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>
      </label>

      <GroupSearchSelect
        label="Группа"
        value={assignmentFilters.groupId}
        emptyLabel="Все группы"
        placeholder="Название группы"
        onChange={(groupId) => onAssignmentFiltersChange({ groupId })}
      />

      <UserSearchSelect
        label="Преподаватель"
        value={assignmentFilters.teacherUserId}
        role="teacher"
        emptyLabel="Все преподаватели"
        placeholder="Фамилия или email преподавателя"
        onChange={(teacherUserId) => onAssignmentFiltersChange({ teacherUserId })}
      />

      <label className="admin-users-field">
        <span>Тип занятия</span>
        <select value={assignmentFilters.lessonType} onChange={(event) => onAssignmentFiltersChange({ lessonType: event.target.value })}>
          {lessonTypeOptions.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </label>

      <label className="admin-users-field">
        <span>Статус</span>
        <select value={assignmentFilters.status} onChange={(event) => onAssignmentFiltersChange({ status: event.target.value as TeachingAssignmentFilters['status'] })}>
          {assignmentStatusOptions.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
      </label>

      <PageSizeField pageSize={pageSize} onPageSizeChange={onPageSizeChange} />
    </section>
  )
}

function PageSizeField({ pageSize, onPageSizeChange }: { pageSize: number; onPageSizeChange: (value: number) => void }) {
  return (
    <label className="admin-users-field admin-users-page-size">
      <span>Строк</span>
      <select value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))}>
        <option value={25}>25</option>
        <option value={50}>50</option>
        <option value={100}>100</option>
      </select>
    </label>
  )
}
