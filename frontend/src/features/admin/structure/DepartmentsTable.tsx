import type { ApiDepartment } from '../../../types'

type DepartmentRow = {
  department: ApiDepartment
  groupCount: number
}

type DepartmentsTableProps = {
  departments: DepartmentRow[]
  selectedDepartmentId: string
  onCreateDepartment: () => void
  onSelectDepartment: (department: ApiDepartment) => void
}

export function DepartmentsTable({
  departments,
  selectedDepartmentId,
  onCreateDepartment,
  onSelectDepartment,
}: DepartmentsTableProps) {
  return (
    <section className="admin-users-panel admin-users-list-panel">
      <div className="admin-users-list-head">
        <div>
          <h4>Отделения</h4>
          <p>{departments.length ? `${departments.length} записей` : 'Нет записей'}</p>
        </div>
        <button className="admin-users-primary" onClick={onCreateDepartment}>
          Создать
        </button>
      </div>

      <div className="admin-users-table-wrap">
        <table className="admin-users-table admin-structure-departments-table">
          <thead>
            <tr>
              <th>Название</th>
              <th>Группы</th>
              <th>Действие</th>
            </tr>
          </thead>
          <tbody>
            {departments.map(({ department, groupCount }) => (
              <tr
                key={department.id}
                className={selectedDepartmentId === department.id ? 'selected' : ''}
                onClick={() => onSelectDepartment(department)}
              >
                <td>
                  <strong>{department.name}</strong>
                </td>
                <td>{groupCount}</td>
                <td>
                  <button
                    className="admin-users-row-action"
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      onSelectDepartment(department)
                    }}
                  >
                    Открыть
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {departments.length === 0 && (
          <div className="admin-users-empty">
            <h4>Отделения не найдены</h4>
            <p>Создайте отделение, чтобы привязывать к нему группы.</p>
          </div>
        )}
      </div>
    </section>
  )
}
