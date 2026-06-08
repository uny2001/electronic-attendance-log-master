import type { ApiSubjectFull } from '../../../types'

type SubjectsTableProps = {
  subjects: ApiSubjectFull[]
  selectedSubjectId: string
  loading: boolean
  page: number
  totalPages: number
  pageRange: string
  onCreateSubject: () => void
  onSelectSubject: (subject: ApiSubjectFull) => void
  onPageChange: (page: number) => void
}

export function SubjectsTable({
  subjects,
  selectedSubjectId,
  loading,
  page,
  totalPages,
  pageRange,
  onCreateSubject,
  onSelectSubject,
  onPageChange,
}: SubjectsTableProps) {
  return (
    <section className="admin-users-panel admin-users-list-panel">
      <div className="admin-users-list-head">
        <div>
          <h4>Дисциплины</h4>
          <p>{pageRange}</p>
        </div>
        <button className="admin-users-primary" onClick={onCreateSubject}>
          Создать
        </button>
      </div>

      <div className="admin-users-table-wrap">
        <table className="admin-users-table admin-subjects-table">
          <thead>
            <tr>
              <th>Дисциплина</th>
              <th>Отделение</th>
              <th>Группы</th>
              <th>Назначения</th>
              <th>Действие</th>
            </tr>
          </thead>
          <tbody>
            {subjects.map((subject) => (
              <tr
                key={subject.id}
                className={selectedSubjectId === subject.id ? 'selected' : ''}
                onClick={() => onSelectSubject(subject)}
              >
                <td>
                  <strong>{subject.name}</strong>
                </td>
                <td>{subject.department?.name ?? 'Без отделения'}</td>
                <td>{subject.subjectGroups?.length ?? 0}</td>
                <td>{subject.teachingAssignments?.filter((assignment) => assignment.isActive).length ?? 0}</td>
                <td>
                  <button
                    className="admin-users-row-action"
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      onSelectSubject(subject)
                    }}
                  >
                    Открыть
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && subjects.length === 0 && (
          <div className="admin-users-empty">
            <h4>Дисциплины не найдены</h4>
            <p>Измените фильтры или создайте новую дисциплину.</p>
          </div>
        )}

        {loading && <div className="admin-users-loading">Загрузка дисциплин...</div>}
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
