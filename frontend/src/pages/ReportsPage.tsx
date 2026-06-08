import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../api/client'
import type { ApiAttendanceReport, ApiAuthUser, ApiGroupFull, ApiUser } from '../types'
import { formatPersonName, mapAttendanceStatus } from '../utils/view'

type ReportsPageProps = {
  currentUser: ApiAuthUser | null
}

function downloadCsv(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function ReportsPage({ currentUser }: ReportsPageProps) {
  const canSeeReports = Boolean(
    currentUser && currentUser.roles.some((role) => ['teacher', 'curator'].includes(role)),
  )
  const [groups, setGroups] = useState<ApiGroupFull[]>([])
  const [students, setStudents] = useState<ApiUser[]>([])
  const [report, setReport] = useState<ApiAttendanceReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({
    groupId: '',
    studentUserId: '',
    from: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
    to: new Date().toISOString().slice(0, 10),
  })

  useEffect(() => {
    if (!canSeeReports) return
    void loadOptions()
  }, [canSeeReports])

  const filteredStudents = useMemo(() => {
    if (!filters.groupId) return students
    return students.filter((student) => student.studentProfile?.group.id === filters.groupId)
  }, [filters.groupId, students])

  const selectedGroupName = groups.find((group) => group.id === filters.groupId)?.name ?? 'Все группы'
  const selectedStudentName =
    students.find((student) => student.id === filters.studentUserId)
      ? formatPersonName(students.find((student) => student.id === filters.studentUserId)!)
      : 'Все студенты'

  async function loadOptions() {
    try {
      setLoading(true)
      setError('')
      const [groupsData, usersData] = await Promise.all([apiClient.listGroups(), apiClient.listUsers()])
      const studentUsers = usersData.filter((user) => user.studentProfile?.group)
      const defaultGroupId = groupsData[0]?.id ?? ''

      setGroups(groupsData)
      setStudents(studentUsers)
      setFilters((current) => ({
        ...current,
        groupId: current.groupId || defaultGroupId,
      }))
      const initialFilters = {
        ...filters,
        groupId: filters.groupId || defaultGroupId,
      }
      await loadReport(initialFilters)
    } catch {
      setError('Не удалось загрузить данные для отчёта.')
    } finally {
      setLoading(false)
    }
  }

  async function loadReport(customFilters = filters) {
    try {
      setLoading(true)
      setError('')
      const data = await apiClient.getAttendanceReport({
        groupId: customFilters.groupId || undefined,
        studentUserId: customFilters.studentUserId || undefined,
        from: customFilters.from || undefined,
        to: customFilters.to || undefined,
      })
      setReport(data)
    } catch {
      setError('Не удалось построить отчёт.')
    } finally {
      setLoading(false)
    }
  }

  function handleApplyFilters() {
    void loadReport({ ...filters })
  }

  function handleExportCsv() {
    if (!report) return
    const header = ['Дата', 'Пара', 'Группа', 'Предмет', 'Студент', 'Статус', 'Примечание']
    const rows = report.rows.map((row) => [
      new Date(row.sessionDate).toLocaleDateString('ru-RU'),
      String(row.pairNumber),
      row.groupName,
      row.subjectName,
      row.studentName,
      mapAttendanceStatus(row.status),
      row.note ?? '',
    ])
    const csv = [header, ...rows]
      .map((line) => line.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(';'))
      .join('\n')

    downloadCsv('attendance-report.csv', csv)
  }

  if (!canSeeReports) {
    return (
      <section className="screen">
        <div className="panel empty-state">Отчёты доступны преподавателю или куратору.</div>
      </section>
    )
  }

  return (
    <section className="screen reports-screen">
      {error && <div className="inline-alert error">{error}</div>}

      <section className="panel reports-filter-panel">
        <div className="panel-head">
          <div>
            <p className="kicker">Отчёты</p>
            <h3>Посещаемость</h3>
            <p className="panel-subtitle">
              Выбрано: {selectedGroupName} · {selectedStudentName} · {filters.from || 'начало'} - {filters.to || 'сегодня'}
            </p>
          </div>
          <div className="panel-actions">
            <button className="primary-button" onClick={handleApplyFilters} disabled={loading}>
              {loading ? 'Применяем...' : 'Применить фильтры'}
            </button>
            <button className="ghost-button" onClick={handleExportCsv} disabled={!report}>
              Скачать CSV
            </button>
          </div>
        </div>

        <div className="reports-filter-grid">
          <label className="field">
            <span>Группа</span>
            <select
              className="inline-select"
              value={filters.groupId}
              onChange={(event) => setFilters({ ...filters, groupId: event.target.value, studentUserId: '' })}
            >
              <option value="">Все группы</option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Студент</span>
            <select
              className="inline-select"
              value={filters.studentUserId}
              onChange={(event) => setFilters({ ...filters, studentUserId: event.target.value })}
            >
              <option value="">Все студенты</option>
              {filteredStudents.map((student) => (
                <option key={student.id} value={student.id}>
                  {formatPersonName(student)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>С</span>
            <input type="date" value={filters.from} onChange={(event) => setFilters({ ...filters, from: event.target.value })} />
          </label>
          <label className="field">
            <span>По</span>
            <input type="date" value={filters.to} onChange={(event) => setFilters({ ...filters, to: event.target.value })} />
          </label>
        </div>
      </section>

      <div className="summary-row reports-summary-row">
        <div className="summary-card">
          <span>Всего записей</span>
          <strong>{report?.totals.total ?? 0}</strong>
        </div>
        <div className="summary-card">
          <span>Присутствовал</span>
          <strong>{report?.totals.present ?? 0}</strong>
        </div>
        <div className="summary-card">
          <span>Отсутствовал</span>
          <strong>{report?.totals.absent ?? 0}</strong>
        </div>
        <div className="summary-card">
          <span>Есть справка</span>
          <strong>{report?.totals.excusedApproved ?? 0}</strong>
        </div>
      </div>

      <section className="panel reports-table-panel">
        <div className="panel-head">
          <div>
            <h3>Сводка по студентам</h3>
            <p className="panel-subtitle">Основная таблица отчёта по выбранным фильтрам.</p>
          </div>
        </div>

        {loading && !report ? (
          <div className="empty-state">Загрузка отчёта...</div>
        ) : !report || report.byStudent.length === 0 ? (
          <div className="empty-state">Нет данных для выбранного периода.</div>
        ) : (
          <table className="table reports-table">
            <thead>
              <tr>
                <th>Студент</th>
                <th>Группа</th>
                <th>Всего</th>
                <th>Был</th>
                <th>Пропуск</th>
                <th>Посещаемость</th>
              </tr>
            </thead>
            <tbody>
              {report.byStudent.map((row) => (
                <tr key={row.studentId}>
                  <td>{row.studentName}</td>
                  <td>{row.groupName}</td>
                  <td>{row.total}</td>
                  <td>{row.present}</td>
                  <td>{row.absent}</td>
                  <td>
                    <span className={row.attendanceRate < 75 ? 'tag warning' : 'tag success'}>
                      {row.attendanceRate}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel reports-detail-panel">
        <div className="panel-head">
          <div>
            <h3>Последние записи</h3>
            <p className="panel-subtitle">Детализация нужна для проверки отдельных отметок.</p>
          </div>
        </div>

        {loading && !report ? (
          <div className="empty-state">Загрузка отчёта...</div>
        ) : !report || report.rows.length === 0 ? (
          <div className="empty-state">Нет строк для выбранных фильтров.</div>
        ) : (
          <div className="stack-list reports-detail-list">
            {report.rows.slice(0, 20).map((row) => (
              <div key={row.id} className="list-row">
                <div>
                  <strong>{row.studentName}</strong>
                  <div className="meta">
                    {new Date(row.sessionDate).toLocaleDateString('ru-RU')} · {row.subjectName} · {row.groupName}
                  </div>
                </div>
                <span className="meta">{mapAttendanceStatus(row.status)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </section>
  )
}
