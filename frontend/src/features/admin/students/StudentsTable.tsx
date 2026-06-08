import type { ApiUser } from '../../../types'
import { formatPersonName } from '../../../utils/view'
import { getAccountStatusLabel, getStudentStatusLabel } from './studentLabels'

type StudentsTableProps = {
  students: ApiUser[]
  selectedStudentId: string
  loading: boolean
  page: number
  totalPages: number
  pageRange: string
  onSelectStudent: (student: ApiUser) => void
  onPageChange: (page: number) => void
}

function getGroupName(student: ApiUser) {
  return student.studentProfile?.group?.name || 'Без группы'
}

function getRecordBook(student: ApiUser) {
  return student.studentProfile?.recordBookNumber || 'Не указан'
}

export function StudentsTable({
  students,
  selectedStudentId,
  loading,
  page,
  totalPages,
  pageRange,
  onSelectStudent,
  onPageChange,
}: StudentsTableProps) {
  return (
    <section className="admin-users-panel admin-users-list-panel">
      <div className="admin-users-list-head">
        <div>
          <h4>Студенты</h4>
          <p>{pageRange}</p>
        </div>
      </div>

      <div className="admin-users-table-wrap">
        <table className="admin-users-table admin-students-table">
          <thead>
            <tr>
              <th>ФИО</th>
              <th>Группа</th>
              <th>Статус обучения</th>
              <th>Зачетка</th>
              <th>Аккаунт</th>
              <th>Действие</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student) => (
              <tr
                key={student.id}
                className={selectedStudentId === student.id ? 'selected' : ''}
                onClick={() => onSelectStudent(student)}
              >
                <td>
                  <strong>{formatPersonName(student)}</strong>
                  <small>{student.email}</small>
                </td>
                <td>{getGroupName(student)}</td>
                <td>
                  <span className={`admin-users-status ${student.studentProfile?.status ?? 'ACTIVE'}`}>
                    {getStudentStatusLabel(student.studentProfile?.status)}
                  </span>
                </td>
                <td>{getRecordBook(student)}</td>
                <td>
                  <span className={`admin-users-status ${student.status ?? 'ACTIVE'}`}>
                    {getAccountStatusLabel(student.status)}
                  </span>
                </td>
                <td>
                  <button
                    className="admin-users-row-action"
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      onSelectStudent(student)
                    }}
                  >
                    Открыть
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && students.length === 0 && (
          <div className="admin-users-empty">
            <h4>Студенты не найдены</h4>
            <p>Измените фильтры или проверьте, что у пользователя есть роль студента.</p>
          </div>
        )}

        {loading && <div className="admin-users-loading">Загрузка студентов...</div>}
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
