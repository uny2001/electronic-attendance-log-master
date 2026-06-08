import type { ApiTeachingAssignment } from '../../../types'
import { formatPersonName } from '../../../utils/view'
import { getLessonTypeLabel } from './assignmentLabels'

type TeachingAssignmentsTableProps = {
  assignments: ApiTeachingAssignment[]
  selectedAssignmentId: string
  loading: boolean
  page: number
  totalPages: number
  pageRange: string
  onCreateAssignment: () => void
  onSelectAssignment: (assignment: ApiTeachingAssignment) => void
  onPageChange: (page: number) => void
}

export function TeachingAssignmentsTable({
  assignments,
  selectedAssignmentId,
  loading,
  page,
  totalPages,
  pageRange,
  onCreateAssignment,
  onSelectAssignment,
  onPageChange,
}: TeachingAssignmentsTableProps) {
  return (
    <section className="admin-users-panel admin-users-list-panel">
      <div className="admin-users-list-head">
        <div>
          <h4>Назначения</h4>
          <p>{pageRange}</p>
        </div>
        <button className="admin-users-primary" onClick={onCreateAssignment}>
          Создать
        </button>
      </div>

      <div className="admin-users-table-wrap">
        <table className="admin-users-table admin-assignments-table">
          <thead>
            <tr>
              <th>Дисциплина</th>
              <th>Группа</th>
              <th>Преподаватель</th>
              <th>Тип занятия</th>
              <th>Статус</th>
              <th>Действие</th>
            </tr>
          </thead>
          <tbody>
            {assignments.map((assignment) => (
              <tr
                key={assignment.id}
                className={selectedAssignmentId === assignment.id ? 'selected' : ''}
                onClick={() => onSelectAssignment(assignment)}
              >
                <td>
                  <strong>{assignment.subject.name}</strong>
                </td>
                <td>{assignment.group.name}</td>
                <td>{formatPersonName(assignment.teacher)}</td>
                <td>{getLessonTypeLabel(assignment.lessonType)}</td>
                <td>
                  <span className={`admin-users-status ${assignment.isActive ? 'ACTIVE' : 'INACTIVE'}`}>
                    {assignment.isActive ? 'Активно' : 'Отключено'}
                  </span>
                </td>
                <td>
                  <button
                    className="admin-users-row-action"
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      onSelectAssignment(assignment)
                    }}
                  >
                    Открыть
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && assignments.length === 0 && (
          <div className="admin-users-empty">
            <h4>Назначения не найдены</h4>
            <p>Измените фильтры или создайте новое назначение.</p>
          </div>
        )}

        {loading && <div className="admin-users-loading">Загрузка назначений...</div>}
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
