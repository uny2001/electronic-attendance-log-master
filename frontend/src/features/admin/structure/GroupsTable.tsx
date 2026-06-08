import type { ApiGroupFull } from '../../../types'
import { formatPersonName } from '../../../utils/view'
import { getGroupStatusLabel } from './structureLabels'

type GroupsTableProps = {
  groups: ApiGroupFull[]
  selectedGroupId: string
  loading: boolean
  page: number
  totalPages: number
  pageRange: string
  onCreateGroup: () => void
  onSelectGroup: (group: ApiGroupFull) => void
  onPageChange: (page: number) => void
}

export function GroupsTable({
  groups,
  selectedGroupId,
  loading,
  page,
  totalPages,
  pageRange,
  onCreateGroup,
  onSelectGroup,
  onPageChange,
}: GroupsTableProps) {
  return (
    <section className="admin-users-panel admin-users-list-panel">
      <div className="admin-users-list-head">
        <div>
          <h4>Группы</h4>
          <p>{pageRange}</p>
        </div>
        <button className="admin-users-primary" onClick={onCreateGroup}>
          Создать
        </button>
      </div>

      <div className="admin-users-table-wrap">
        <table className="admin-users-table admin-structure-groups-table">
          <thead>
            <tr>
              <th>Группа</th>
              <th>Курс</th>
              <th>Отделение</th>
              <th>Куратор</th>
              <th>Студенты</th>
              <th>Статус</th>
              <th>Действие</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <tr
                key={group.id}
                className={selectedGroupId === group.id ? 'selected' : ''}
                onClick={() => onSelectGroup(group)}
              >
                <td>
                  <strong>{group.name}</strong>
                </td>
                <td>{group.course ? `${group.course} курс` : 'Не указан'}</td>
                <td>{group.department?.name ?? 'Без отделения'}</td>
                <td>{group.curator ? formatPersonName(group.curator) : 'Без куратора'}</td>
                <td>{group.studentProfiles.length}</td>
                <td>
                  <span className={`admin-users-status ${group.status}`}>{getGroupStatusLabel(group.status)}</span>
                </td>
                <td>
                  <button
                    className="admin-users-row-action"
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      onSelectGroup(group)
                    }}
                  >
                    Открыть
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && groups.length === 0 && (
          <div className="admin-users-empty">
            <h4>Группы не найдены</h4>
            <p>Измените фильтры или создайте новую группу.</p>
          </div>
        )}

        {loading && <div className="admin-users-loading">Загрузка групп...</div>}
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
