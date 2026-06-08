import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../api/client'
import type {
  ApiAttendanceRecord,
  ApiAuthUser,
  ApiSession,
  ApiSubjectFull,
  ApiTeachingAssignment,
  ApiUser,
} from '../types'
import { formatPersonName, mapAttendanceStatus, mapLessonType } from '../utils/view'

const teacherStatusOptions: Array<{
  value: ApiAttendanceRecord['status']
  shortLabel: string
  label: string
}> = [
  { value: 'PRESENT', shortLabel: 'Был', label: 'Присутствовал' },
  { value: 'ABSENT', shortLabel: 'Н/Б', label: 'Отсутствовал' },
  { value: 'LATE', shortLabel: 'Оп', label: 'Опоздание' },
  { value: 'EXCUSED_APPROVED', shortLabel: 'Спр', label: 'Есть справка' },
]

const curatorStatusOptions: Array<{
  value: ApiAttendanceRecord['status']
  shortLabel: string
  label: string
}> = [
  ...teacherStatusOptions,
  { value: 'EXCUSED_PENDING', shortLabel: 'Пров', label: 'Справка на проверке' },
  { value: 'EXCUSED_REJECTED', shortLabel: 'Отк', label: 'Справка отклонена' },
]

type DraftMap = Record<
  string,
  {
    status: ApiAttendanceRecord['status']
    note: string
  }
>

type SessionRecordsMap = Record<string, ApiAttendanceRecord[]>

type ActiveCell = {
  studentId: string
  sessionId: string
} | null

type JournalPageProps = {
  currentUser: ApiAuthUser | null
}

function formatSessionDate(sessionDate?: string) {
  if (!sessionDate) return 'Нет даты'
  return new Date(sessionDate).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })
}

function formatSessionFullDate(sessionDate?: string) {
  if (!sessionDate) return 'Нет даты'
  return new Date(sessionDate).toLocaleDateString('ru-RU')
}

function sortSessionsAsc(a: ApiSession, b: ApiSession) {
  return new Date(a.sessionDate).getTime() - new Date(b.sessionDate).getTime()
}

function getStatusTone(status: ApiAttendanceRecord['status'] | null, canReviewExcuses = false) {
  if (status === 'PRESENT') return 'success'
  if (status === 'ABSENT') return 'danger'
  if (status === 'EXCUSED_REJECTED') return canReviewExcuses ? 'danger' : 'warning'
  if (status === 'EXCUSED_PENDING' || status === 'EXCUSED_APPROVED') return 'warning'
  if (status === 'LATE') return 'neutral'
  return 'empty'
}

function formatJournalStatus(status: ApiAttendanceRecord['status'], canReviewExcuses: boolean) {
  if (status === 'EXCUSED_APPROVED') return 'Есть справка'
  if (!canReviewExcuses && (status === 'EXCUSED_PENDING' || status === 'EXCUSED_REJECTED')) return 'Есть справка'
  if (status === 'EXCUSED_PENDING') return 'Справка на проверке'
  if (status === 'EXCUSED_REJECTED') return 'Справка отклонена'
  return mapAttendanceStatus(status)
}

function getVisibleJournalStatus(
  status: ApiAttendanceRecord['status'] | null,
  canReviewExcuses: boolean,
) {
  if (!canReviewExcuses && (status === 'EXCUSED_PENDING' || status === 'EXCUSED_REJECTED')) {
    return 'EXCUSED_APPROVED'
  }

  return status
}

function getRecordKey(sessionId: string, studentId: string) {
  return `${sessionId}:${studentId}`
}

export function JournalPage({ currentUser }: JournalPageProps) {
  const [assignments, setAssignments] = useState<ApiTeachingAssignment[]>([])
  const [subjects, setSubjects] = useState<ApiSubjectFull[]>([])
  const [users, setUsers] = useState<ApiUser[]>([])
  const [sessions, setSessions] = useState<ApiSession[]>([])
  const [recordsBySession, setRecordsBySession] = useState<SessionRecordsMap>({})
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [selectedGroupId, setSelectedGroupId] = useState('')
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('')
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [focusedSessionId, setFocusedSessionId] = useState('')
  const [activeCell, setActiveCell] = useState<ActiveCell>(null)
  const [loading, setLoading] = useState(true)
  const [recordsLoading, setRecordsLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [savingCell, setSavingCell] = useState('')
  const [savingDetail, setSavingDetail] = useState(false)
  const [commenting, setCommenting] = useState(false)
  const [isCommentOpen, setIsCommentOpen] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [drafts, setDrafts] = useState<DraftMap>({})
  const [commentReason, setCommentReason] = useState('')
  const [commentMessage, setCommentMessage] = useState('')
  const [newSessionDate, setNewSessionDate] = useState('')
  const [newSessionPairNumber, setNewSessionPairNumber] = useState('1')
  const [newSessionTopic, setNewSessionTopic] = useState('')

  const canManageAttendance = Boolean(
    currentUser && currentUser.roles.some((role) => ['admin', 'teacher', 'curator'].includes(role)),
  )
  const canCreateSession = Boolean(
    currentUser && currentUser.roles.some((role) => ['admin', 'teacher'].includes(role)),
  )
  const canReviewExcuses = Boolean(
    currentUser && currentUser.roles.some((role) => ['admin', 'curator'].includes(role)),
  )
  const availableStatusOptions = canReviewExcuses ? curatorStatusOptions : teacherStatusOptions

  useEffect(() => {
    void loadPage()
  }, [])

  const subjectOptions = useMemo(() => {
    const subjectMap = new Map<string, { id: string; name: string }>()
    assignments.forEach((assignment) => {
      subjectMap.set(assignment.subject.id, assignment.subject)
    })
    return Array.from(subjectMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'ru'))
  }, [assignments])

  const subjectsWithoutAssignments = useMemo(() => {
    const assignedSubjectIds = new Set(assignments.map((assignment) => assignment.subject.id))
    return subjects.filter((subject) => !assignedSubjectIds.has(subject.id))
  }, [assignments, subjects])

  const subjectOnlyHint = subjectsWithoutAssignments
    .slice(0, 4)
    .map((subject) => subject.name)
    .join(', ')

  const groupOptions = useMemo(() => {
    const groupMap = new Map<string, { id: string; name: string }>()
    assignments
      .filter((assignment) => assignment.subject.id === selectedSubjectId)
      .forEach((assignment) => {
        groupMap.set(assignment.group.id, assignment.group)
      })
    return Array.from(groupMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'ru'))
  }, [assignments, selectedSubjectId])

  const assignmentOptions = useMemo(
    () =>
      assignments
        .filter(
          (assignment) =>
            assignment.subject.id === selectedSubjectId && assignment.group.id === selectedGroupId,
        )
        .sort((a, b) => {
          const byLessonType = mapLessonType(a.lessonType).localeCompare(mapLessonType(b.lessonType), 'ru')
          if (byLessonType !== 0) return byLessonType
          return formatPersonName(a.teacher).localeCompare(formatPersonName(b.teacher), 'ru')
        }),
    [assignments, selectedGroupId, selectedSubjectId],
  )

  const selectedAssignment = useMemo(
    () => assignmentOptions.find((assignment) => assignment.id === selectedAssignmentId) ?? assignmentOptions[0] ?? null,
    [assignmentOptions, selectedAssignmentId],
  )

  const journalSessions = useMemo(
    () =>
      sessions
        .filter((session) => session.teachingAssignment?.id === selectedAssignment?.id)
        .sort(sortSessionsAsc),
    [selectedAssignment?.id, sessions],
  )

  const focusedSession = useMemo(
    () => journalSessions.find((session) => session.id === focusedSessionId) ?? journalSessions.at(-1) ?? null,
    [focusedSessionId, journalSessions],
  )

  const groupStudents = useMemo(
    () =>
      users
        .filter((user) => user.studentProfile?.group.id === selectedAssignment?.group.id)
        .sort((a, b) => formatPersonName(a).localeCompare(formatPersonName(b), 'ru')),
    [selectedAssignment?.group.id, users],
  )

  const selectedStudent = useMemo(
    () => groupStudents.find((student) => student.id === selectedStudentId) ?? groupStudents[0] ?? null,
    [groupStudents, selectedStudentId],
  )

  const focusedSessionRecords = focusedSession ? recordsBySession[focusedSession.id] ?? [] : []
  const selectedRecord = selectedStudent && focusedSession ? getRecord(selectedStudent.id, focusedSession.id) : null

  const stats = focusedSessionRecords.reduce(
    (acc, record) => {
      const status = drafts[record.id]?.status ?? record.status
      if (status === 'PRESENT') acc.present += 1
      if (status === 'ABSENT') acc.absent += 1
      if (status === 'LATE') acc.late += 1
      if (status === 'EXCUSED_PENDING' || status === 'EXCUSED_APPROVED') acc.excused += 1
      return acc
    },
    { present: 0, absent: 0, late: 0, excused: 0 },
  )

  useEffect(() => {
    if (!selectedSubjectId && subjectOptions[0]) {
      setSelectedSubjectId(subjectOptions[0].id)
    }
  }, [selectedSubjectId, subjectOptions])

  useEffect(() => {
    if (!selectedSubjectId) {
      setSelectedGroupId('')
      return
    }

    if (!selectedGroupId || !groupOptions.some((group) => group.id === selectedGroupId)) {
      setSelectedGroupId(groupOptions[0]?.id ?? '')
    }
  }, [groupOptions, selectedGroupId, selectedSubjectId])

  useEffect(() => {
    if (!selectedGroupId) {
      setSelectedAssignmentId('')
      return
    }

    if (!selectedAssignmentId || !assignmentOptions.some((assignment) => assignment.id === selectedAssignmentId)) {
      setSelectedAssignmentId(assignmentOptions[0]?.id ?? '')
    }
  }, [assignmentOptions, selectedAssignmentId, selectedGroupId])

  useEffect(() => {
    if (!journalSessions.length) {
      setFocusedSessionId('')
      setRecordsBySession({})
      setDrafts({})
      return
    }

    if (!focusedSessionId || !journalSessions.some((session) => session.id === focusedSessionId)) {
      setFocusedSessionId(journalSessions.at(-1)?.id ?? '')
    }

    void loadJournalRecords(journalSessions)
  }, [focusedSessionId, journalSessions])

  useEffect(() => {
    if (!selectedStudent && groupStudents[0]) {
      setSelectedStudentId(groupStudents[0].id)
      return
    }

    if (selectedStudentId && !groupStudents.some((student) => student.id === selectedStudentId)) {
      setSelectedStudentId(groupStudents[0]?.id ?? '')
    }
  }, [groupStudents, selectedStudent, selectedStudentId])

  useEffect(() => {
    setIsCommentOpen(false)
    setActiveCell(null)
  }, [focusedSessionId, selectedStudentId, selectedAssignmentId])

  async function loadPage() {
    try {
      setLoading(true)
      setError('')

      const [subjectsData, assignmentsData, sessionsData, usersData] = await Promise.all([
        apiClient.listSubjects(),
        apiClient.listTeachingAssignments(),
        apiClient.listSessions(),
        apiClient.listUsers(),
      ])

      setSubjects(subjectsData)
      setAssignments(assignmentsData.filter((assignment) => assignment.isActive))
      setSessions(sessionsData)
      setUsers(usersData)
    } catch {
      setError('Не удалось загрузить журнал. Проверьте права доступа или попробуйте обновить страницу.')
    } finally {
      setLoading(false)
    }
  }

  async function loadJournalRecords(relatedSessions: ApiSession[]) {
    try {
      setRecordsLoading(true)
      setError('')

      const response = await Promise.all(
        relatedSessions.map(async (session) => {
          const records = await apiClient.listAttendanceRecords(session.id)
          return [session.id, records] as const
        }),
      )

      const nextRecords = Object.fromEntries(response)
      setRecordsBySession(nextRecords)
      setDrafts(
        Object.fromEntries(
          response.flatMap(([, records]) =>
            records.map((record) => [
              record.id,
              {
                status: record.status,
                note: record.note ?? '',
              },
            ]),
          ),
        ),
      )
    } catch {
      setError('Не удалось загрузить отметки по выбранному журналу.')
    } finally {
      setRecordsLoading(false)
    }
  }

  function getRecord(studentId: string, sessionId: string) {
    return (recordsBySession[sessionId] ?? []).find((record) => record.student.id === studentId) ?? null
  }

  function updateDraft(recordId: string, patch: Partial<DraftMap[string]>) {
    setDrafts((current) => ({
      ...current,
      [recordId]: {
        ...current[recordId],
        ...patch,
      },
    }))
  }

  function handlePairNumberChange(value: string) {
    const digitsOnly = value.replace(/\D/g, '')
    setNewSessionPairNumber(digitsOnly || '1')
  }

  async function handleCreateSession() {
    if (!canCreateSession || !selectedAssignment || !newSessionDate) return

    try {
      setSubmitting(true)
      setError('')
      setMessage('')

      const created = await apiClient.createSession({
        assignmentId: selectedAssignment.id,
        sessionDate: new Date(newSessionDate).toISOString(),
        pairNumber: Number(newSessionPairNumber),
        topic: newSessionTopic.trim() || undefined,
        createdBy: currentUser?.id,
      })

      setSessions((current) => [...current, created].sort(sortSessionsAsc))
      setFocusedSessionId(created.id)
      setNewSessionDate('')
      setNewSessionPairNumber('1')
      setNewSessionTopic('')
      setMessage('Дата занятия добавлена. Теперь можно отмечать студентов в новом столбце.')
    } catch {
      setError('Не удалось добавить дату занятия.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleStatusChange(
    student: ApiUser,
    session: ApiSession,
    status: ApiAttendanceRecord['status'],
  ) {
    if (!canManageAttendance) {
      setError('У вас нет прав на изменение посещаемости.')
      return
    }

    const record = getRecord(student.id, session.id)
    const cellKey = getRecordKey(session.id, student.id)

    try {
      setSavingCell(cellKey)
      setError('')
      setMessage('')

      const savedRecord = record
        ? await apiClient.updateAttendanceRecord(record.id, {
            status,
            note: drafts[record.id]?.note ?? record.note ?? '',
            updatedBy: currentUser?.id,
          })
        : await apiClient.createAttendanceRecord({
            classSessionId: session.id,
            studentUserId: student.id,
            status,
          })

      setRecordsBySession((current) => {
        const sessionRecords = current[session.id] ?? []
        const hasRecord = sessionRecords.some((item) => item.id === savedRecord.id)

        return {
          ...current,
          [session.id]: hasRecord
            ? sessionRecords.map((item) => (item.id === savedRecord.id ? savedRecord : item))
            : [...sessionRecords, savedRecord],
        }
      })
      setDrafts((current) => ({
        ...current,
        [savedRecord.id]: {
          status: savedRecord.status,
          note: savedRecord.note ?? '',
        },
      }))
      setFocusedSessionId(session.id)
      setSelectedStudentId(student.id)
      setActiveCell(null)
    } catch {
      setError('Не удалось сохранить отметку.')
    } finally {
      setSavingCell('')
    }
  }

  async function handleSaveSelectedRecord() {
    if (!selectedRecord || !focusedSession) return

    const draft = drafts[selectedRecord.id]
    if (!draft) return

    try {
      setSavingDetail(true)
      setError('')
      setMessage('')

      const updatedRecord = await apiClient.updateAttendanceRecord(selectedRecord.id, {
        status: draft.status,
        note: draft.note,
        updatedBy: currentUser?.id,
      })

      setRecordsBySession((current) => ({
        ...current,
        [focusedSession.id]: (current[focusedSession.id] ?? []).map((item) =>
          item.id === updatedRecord.id ? updatedRecord : item,
        ),
      }))
      setDrafts((current) => ({
        ...current,
        [updatedRecord.id]: {
          status: updatedRecord.status,
          note: updatedRecord.note ?? '',
        },
      }))
      setMessage('Отметка и примечание сохранены.')
    } catch {
      setError('Не удалось сохранить изменения по студенту.')
    } finally {
      setSavingDetail(false)
    }
  }

  async function handleCreateComment() {
    if (!focusedSession || !selectedStudent || !commentMessage.trim()) return

    try {
      setCommenting(true)
      setError('')
      setMessage('')

      await apiClient.createTeacherComment({
        studentUserId: selectedStudent.id,
        createdBy: currentUser?.id ?? '',
        type: 'BEHAVIOR',
        reason: commentReason.trim() || undefined,
        message: commentMessage.trim(),
        subjectId: focusedSession.subject.id,
        classSessionId: focusedSession.id,
      })

      setCommentReason('')
      setCommentMessage('')
      setMessage('Комментарий добавлен.')
    } catch {
      setError('Не удалось создать комментарий.')
    } finally {
      setCommenting(false)
    }
  }

  return (
    <section className="screen journal-screen">
      {activeCell && (
        <button
          className="matrix-picker-overlay"
          aria-label="Закрыть выбор статуса"
          onClick={() => setActiveCell(null)}
        />
      )}

      <section className="panel journal-control-panel">
        <div className="panel-head">
          <div>
            <p className="kicker">Журнал посещаемости</p>
            <h3>Журнал группы</h3>
            <p className="panel-subtitle">
              Выберите дисциплину, группу и конкретный журнал. Для одного предмета может быть несколько журналов:
              лекция, практика или другой формат занятия.
            </p>
          </div>
        </div>

        <div className="journal-selector-grid">
          <label className="field">
            <span>Дисциплина</span>
            <select
              className="inline-select"
              value={selectedSubjectId}
              onChange={(event) => {
                setSelectedSubjectId(event.target.value)
                setFocusedSessionId('')
              }}
            >
              {subjectOptions.length === 0 && <option value="">Нет доступных дисциплин</option>}
              {subjectOptions.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Группа</span>
            <select
              className="inline-select"
              value={selectedGroupId}
              onChange={(event) => {
                setSelectedGroupId(event.target.value)
                setFocusedSessionId('')
              }}
            >
              {groupOptions.length === 0 && <option value="">Нет закреплённых групп</option>}
              {groupOptions.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="journal-selector-grid">
          <label className="field field-span-2">
            <span>Журнал</span>
            <select
              className="inline-select"
              value={selectedAssignment?.id ?? ''}
              onChange={(event) => {
                setSelectedAssignmentId(event.target.value)
                setFocusedSessionId('')
              }}
            >
              {assignmentOptions.length === 0 && <option value="">Нет назначений для выбранной дисциплины и группы</option>}
              {assignmentOptions.map((assignment) => (
                <option key={assignment.id} value={assignment.id}>
                  {`${mapLessonType(assignment.lessonType)} • ${formatPersonName(assignment.teacher)}`}
                </option>
              ))}
            </select>
          </label>
        </div>

        {canCreateSession && selectedAssignment && (
          <div className="journal-add-session">
            <label className="field">
              <span>Новая дата</span>
              <input
                type="datetime-local"
                value={newSessionDate}
                onChange={(event) => setNewSessionDate(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Пара</span>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                value={newSessionPairNumber}
                onChange={(event) => handlePairNumberChange(event.target.value)}
              />
            </label>
            <label className="field journal-topic-field">
              <span>Тема</span>
              <input
                value={newSessionTopic}
                onChange={(event) => setNewSessionTopic(event.target.value)}
                placeholder="Необязательно"
              />
            </label>
            <button
              className="primary-button journal-add-button"
              disabled={submitting || !newSessionDate}
              onClick={() => void handleCreateSession()}
            >
              {submitting ? 'Добавление...' : 'Добавить дату'}
            </button>
          </div>
        )}

        {subjectsWithoutAssignments.length > 0 && (
          <div className="inline-alert warning journal-setup-alert">
            API отдает преподавателю дисциплины без активных журналов: {subjectOnlyHint}
            {subjectsWithoutAssignments.length > 4 ? ` и еще ${subjectsWithoutAssignments.length - 4}` : ''}. Для
            журнала нужно создать назначение на группу и тип занятия в админке.
          </div>
        )}
      </section>

      {error && <div className="inline-alert error">{error}</div>}
      {message && <div className="inline-alert success">{message}</div>}

      <div className="content-grid journal-layout matrix-layout">
        <section className="panel journal-matrix-panel">
          <div className="panel-head">
            <div>
              <h3>
                {selectedAssignment
                  ? `${selectedAssignment.subject.name} ${selectedAssignment.group.name}`
                  : 'Журнал'}
              </h3>
              {selectedAssignment && (
                <p className="panel-subtitle">
                  {mapLessonType(selectedAssignment.lessonType)} • {formatPersonName(selectedAssignment.teacher)}
                </p>
              )}
              {focusedSession && (
                <div className="journal-date-summary" aria-label="Сводка по выбранной дате">
                  <span className="journal-date-summary-item success">
                    Было <strong>{stats.present}</strong>
                  </span>
                  <span className="journal-date-summary-item danger">
                    Отсутствовало <strong>{stats.absent}</strong>
                  </span>
                  <span className="journal-date-summary-item neutral">
                    Опоздало <strong>{stats.late}</strong>
                  </span>
                  <span className="journal-date-summary-item warning">
                    Справки <strong>{stats.excused}</strong>
                  </span>
                </div>
              )}
            </div>

            <div className="journal-legend">
              <span className="legend-item"><i className="legend-dot success" /> Был</span>
              <span className="legend-item"><i className="legend-dot danger" /> Н/Б</span>
              <span className="legend-item"><i className="legend-dot neutral" /> Оп</span>
              <span className="legend-item"><i className="legend-dot warning" /> Есть справка</span>
            </div>
          </div>

          {loading || recordsLoading ? (
            <div className="empty-state">Загрузка журнала...</div>
          ) : !selectedAssignment ? (
            <div className="empty-state">
              {subjects.length > 0 && assignments.length === 0
                ? 'Дисциплины по API доступны, но активных назначений на группы нет. Создайте назначение преподавателя в админке, чтобы открыть журнал.'
                : 'Выберите дисциплину, группу и конкретный журнал, чтобы открыть сетку посещаемости.'}
            </div>
          ) : groupStudents.length === 0 ? (
            <div className="empty-state">В выбранной группе пока нет студентов.</div>
          ) : journalSessions.length === 0 ? (
            <div className="empty-state">Добавьте первую дату занятия. После этого в журнале появится столбец для отметок.</div>
          ) : (
            <div className="journal-matrix-wrap">
              <div
                className="journal-matrix-table"
                style={{ ['--session-count' as string]: String(journalSessions.length) }}
              >
                <div className="journal-matrix-row journal-matrix-head">
                  <div className="journal-student-col sticky-cell">
                    <span>Студент</span>
                  </div>

                  {journalSessions.map((session) => (
                    <button
                      key={session.id}
                      className={session.id === focusedSession?.id ? 'journal-date-col current' : 'journal-date-col'}
                      onClick={() => setFocusedSessionId(session.id)}
                    >
                      <strong>{formatSessionDate(session.sessionDate)}</strong>
                      <span>{`Пара ${session.pairNumber}`}</span>
                    </button>
                  ))}
                </div>

                {groupStudents.map((student) => (
                  <div key={student.id} className="journal-matrix-row">
                    <button
                      className={
                        selectedStudent?.id === student.id
                          ? 'journal-student-col sticky-cell active'
                          : 'journal-student-col sticky-cell'
                      }
                      onClick={() => setSelectedStudentId(student.id)}
                    >
                      <strong>{formatPersonName(student)}</strong>
                    </button>

                    {journalSessions.map((session) => {
                      const record = getRecord(student.id, session.id)
                      const status = record ? drafts[record.id]?.status ?? record.status : null
                      const visibleStatus = getVisibleJournalStatus(status, canReviewExcuses)
                      const tone = getStatusTone(visibleStatus, canReviewExcuses)
                      const label = status ? formatJournalStatus(status, canReviewExcuses) : 'Не отмечено'
                      const cellKey = getRecordKey(session.id, student.id)
                      const isActiveCell =
                        activeCell?.studentId === student.id && activeCell.sessionId === session.id

                      return (
                        <div
                          key={session.id}
                          className={session.id === focusedSession?.id ? 'journal-matrix-cell current' : 'journal-matrix-cell'}
                        >
                          <button
                            className={`matrix-status-button ${tone}`}
                            disabled={!canManageAttendance || savingCell === cellKey}
                            aria-label={`${formatPersonName(student)}: ${label}`}
                            title={label}
                            onClick={() => {
                              setSelectedStudentId(student.id)
                              setFocusedSessionId(session.id)
                              setActiveCell((current) =>
                                current?.studentId === student.id && current.sessionId === session.id
                                  ? null
                                  : { studentId: student.id, sessionId: session.id },
                              )
                            }}
                          >
                            <span>{availableStatusOptions.find((option) => option.value === visibleStatus)?.shortLabel ?? '+'}</span>
                          </button>

                          {isActiveCell && (
                            <div className="matrix-status-picker" onClick={(event) => event.stopPropagation()}>
                              <div className="matrix-picker-head">
                                <strong>{formatPersonName(student)}</strong>
                                <button
                                  className="matrix-picker-close"
                                  aria-label="Закрыть выбор статуса"
                                  onClick={() => setActiveCell(null)}
                                >
                                  ×
                                </button>
                              </div>
                              {availableStatusOptions.map((option) => (
                                <button
                                  key={option.value}
                                  className={`matrix-picker-option ${getStatusTone(option.value, canReviewExcuses)}`}
                                  onClick={() => void handleStatusChange(student, session, option.value)}
                                >
                                  {option.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <aside className="panel side-panel journal-side-panel student-drawer">
          {selectedStudent ? (
            <>
              <div className="student-drawer-head">
                <p className="kicker">Карточка студента</p>
                <h3>{formatPersonName(selectedStudent)}</h3>
                <p className="panel-subtitle">
                  {selectedStudent.studentProfile?.group.name ?? 'Группа не указана'}
                  {selectedAssignment ? ` • ${mapLessonType(selectedAssignment.lessonType)}` : ''}
                  {focusedSession ? ` • ${formatSessionFullDate(focusedSession.sessionDate)}, пара ${focusedSession.pairNumber}` : ''}
                </p>
              </div>

              <div className="student-drawer-stats">
                <div className="student-drawer-card">
                  <span>Группа</span>
                  <strong>{selectedStudent.studentProfile?.group.name ?? 'Не указана'}</strong>
                </div>
                <div className="student-drawer-card">
                  <span>Журнал</span>
                  <strong>
                    {selectedAssignment
                      ? `${mapLessonType(selectedAssignment.lessonType)} • ${formatPersonName(selectedAssignment.teacher)}`
                      : 'Не выбран'}
                  </strong>
                </div>
              </div>

              <div className="student-drawer-section">
                <span className="meta">Последние отметки</span>
                <div className="student-history-strip">
                  {journalSessions.slice(-8).map((session) => {
                    const record = getRecord(selectedStudent.id, session.id)
                    const status = record ? drafts[record.id]?.status ?? record.status : null
                    const visibleStatus = getVisibleJournalStatus(status, canReviewExcuses)

                    return (
                      <button
                        key={session.id}
                        className={session.id === focusedSession?.id ? 'student-history-item active' : 'student-history-item'}
                        onClick={() => setFocusedSessionId(session.id)}
                      >
                        <i className={`legend-dot ${getStatusTone(visibleStatus, canReviewExcuses)}`} />
                        <span>{formatSessionDate(session.sessionDate)}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {canManageAttendance && focusedSession ? (
                <div className="student-drawer-section">
                  <h4>Отметка на выбранную дату</h4>
                  {selectedRecord ? (
                    <>
                      <label className="field">
                        <span>Статус</span>
                        <select
                          className="inline-select"
                          value={
                            getVisibleJournalStatus(
                              drafts[selectedRecord.id]?.status ?? selectedRecord.status,
                              canReviewExcuses,
                            ) ?? selectedRecord.status
                          }
                          onChange={(event) =>
                            updateDraft(selectedRecord.id, {
                              status: event.target.value as ApiAttendanceRecord['status'],
                            })
                          }
                        >
                          {availableStatusOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="field">
                        <span>Примечание</span>
                        <textarea
                          className="inline-textarea"
                          rows={4}
                          value={drafts[selectedRecord.id]?.note ?? ''}
                          placeholder="При необходимости добавьте пояснение"
                          onChange={(event) =>
                            updateDraft(selectedRecord.id, {
                              note: event.target.value,
                            })
                          }
                        />
                      </label>

                      <button className="primary-button wide" disabled={savingDetail} onClick={() => void handleSaveSelectedRecord()}>
                        {savingDetail ? 'Сохранение...' : 'Сохранить изменения'}
                      </button>
                    </>
                  ) : (
                    <div className="empty-state">Выберите статус в ячейке журнала, чтобы создать отметку.</div>
                  )}
                </div>
              ) : (
                <div className="empty-state">Для вашей роли доступен просмотр карточки студента.</div>
              )}

              {canManageAttendance && focusedSession && (
                <div className="student-drawer-section">
                  <button
                    className="drawer-toggle"
                    type="button"
                    aria-expanded={isCommentOpen}
                    onClick={() => setIsCommentOpen((value) => !value)}
                  >
                    <span>Комментарий преподавателя</span>
                    <strong>{isCommentOpen ? 'Скрыть' : 'Добавить'}</strong>
                  </button>

                  {isCommentOpen && (
                    <div className="drawer-extra-form">
                      <label className="field">
                        <span>Причина</span>
                        <input
                          value={commentReason}
                          onChange={(event) => setCommentReason(event.target.value)}
                          placeholder="Например: пропуск без предупреждения"
                        />
                      </label>

                      <label className="field">
                        <span>Комментарий</span>
                        <textarea
                          className="inline-textarea"
                          value={commentMessage}
                          onChange={(event) => setCommentMessage(event.target.value)}
                          rows={4}
                          placeholder="Текст уведомления и пояснения по студенту"
                        />
                      </label>

                      <button
                        className="ghost-button wide"
                        disabled={commenting || !commentMessage.trim()}
                        onClick={() => void handleCreateComment()}
                      >
                        {commenting ? 'Отправка...' : 'Создать комментарий'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="empty-state">Выберите студента в журнале, чтобы открыть карточку справа.</div>
          )}
        </aside>
      </div>
    </section>
  )
}
