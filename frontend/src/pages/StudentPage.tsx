import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../api/client'
import type {
  ApiAttendanceReport,
  ApiAuthUser,
  ApiCurrentUser,
  ApiGroupFull,
  ApiMedicalDocument,
  ApiNotification,
  ApiTeacherComment,
  ApiUser,
} from '../types'
import {
  formatPersonName,
  getTagClass,
  mapAttendanceStatus,
  mapLessonType,
  mapMedicalStatus,
} from '../utils/view'

type StudentPageProps = {
  currentUser: ApiAuthUser | null
  mode?: StudentSection
}

type DocumentFilter = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'
type StudentSection = 'overview' | 'attendance' | 'documents' | 'comments'

const DOCUMENT_PREVIEW_LIMIT = 6
const OVERVIEW_LIMIT = 3

function getInitials(student: ApiUser) {
  return `${student.lastName[0] ?? ''}${student.firstName[0] ?? ''}`.toUpperCase()
}

function getPageTitle(isCurator: boolean, isParent: boolean) {
  if (isCurator) return 'Контроль группы'
  if (isParent) return 'Обзор ребёнка'
  return 'Обзор'
}

function getModeTitle(mode: StudentSection) {
  if (mode === 'attendance') return 'Реестр посещаемости'
  if (mode === 'documents') return 'Реестр справок'
  if (mode === 'comments') return 'Комментарии'
  return ''
}

function matchesDateRange(dateValue: string, from: string, to: string) {
  const normalizedDate = new Date(dateValue).toISOString().slice(0, 10)
  if (from && normalizedDate < from) return false
  if (to && normalizedDate > to) return false
  return true
}

export function StudentPage({ currentUser, mode = 'overview' }: StudentPageProps) {
  const [students, setStudents] = useState<ApiUser[]>([])
  const [groups, setGroups] = useState<ApiGroupFull[]>([])
  const [selectedGroupId, setSelectedGroupId] = useState('')
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [documents, setDocuments] = useState<ApiMedicalDocument[]>([])
  const [notifications, setNotifications] = useState<ApiNotification[]>([])
  const [teacherComments, setTeacherComments] = useState<ApiTeacherComment[]>([])
  const [attendanceReport, setAttendanceReport] = useState<ApiAttendanceReport | null>(null)
  const [profile, setProfile] = useState<ApiCurrentUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [documentsLoading, setDocumentsLoading] = useState(false)
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [attendanceLoading, setAttendanceLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [newFileName, setNewFileName] = useState('spravka.pdf')
  const [newFilePath, setNewFilePath] = useState('/files/spravka.pdf')
  const [newComment, setNewComment] = useState('')
  const [reviewStatus, setReviewStatus] = useState<'PENDING' | 'APPROVED' | 'REJECTED'>('APPROVED')
  const [reviewComment, setReviewComment] = useState('')
  const [documentFilter, setDocumentFilter] = useState<DocumentFilter>('ALL')
  const [showAllDocuments, setShowAllDocuments] = useState(false)
  const activeSection = mode
  const [attendanceSearch, setAttendanceSearch] = useState('')
  const [attendanceStatus, setAttendanceStatus] = useState('ALL')
  const [attendanceFrom, setAttendanceFrom] = useState('')
  const [attendanceTo, setAttendanceTo] = useState('')
  const [documentSearch, setDocumentSearch] = useState('')
  const [documentFrom, setDocumentFrom] = useState('')
  const [documentTo, setDocumentTo] = useState('')
  const [commentSearch, setCommentSearch] = useState('')
  const [commentType, setCommentType] = useState('ALL')
  const [commentFrom, setCommentFrom] = useState('')
  const [commentTo, setCommentTo] = useState('')

  const isCurator = Boolean(currentUser?.roles.includes('curator'))
  const isStudent = Boolean(currentUser?.roles.includes('student'))
  const isParent = Boolean(currentUser?.roles.includes('parent'))
  const canUploadDocument = isStudent
  const canReviewDocument = isCurator

  useEffect(() => {
    void loadPage()
  }, [currentUser?.id])

  useEffect(() => {
    if (!selectedStudentId) {
      setDocuments([])
      setNotifications([])
      setTeacherComments([])
      setAttendanceReport(null)
      return
    }

    void loadDocuments(selectedStudentId)
    void loadNotifications(selectedStudentId)
    void loadTeacherComments(selectedStudentId)
    void loadAttendance(selectedStudentId)
  }, [selectedStudentId])

  const visibleGroups = useMemo(() => {
    const groupIds = new Set(students.map((student) => student.studentProfile?.group.id).filter(Boolean))
    return groups.filter((group) => groupIds.has(group.id))
  }, [groups, students])

  const curatorGroup = visibleGroups[0] ?? null

  const filteredStudents = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase('ru')

    return students
      .filter((student) => !selectedGroupId || student.studentProfile?.group.id === selectedGroupId)
      .filter((student) => {
        if (!normalizedQuery) return true
        return formatPersonName(student).toLocaleLowerCase('ru').includes(normalizedQuery)
      })
  }, [searchQuery, selectedGroupId, students])

  const activeStudent = useMemo(
    () => students.find((student) => student.id === selectedStudentId) ?? filteredStudents[0] ?? null,
    [filteredStudents, selectedStudentId, students],
  )

  const [selectedDocumentId, setSelectedDocumentId] = useState('')

  const sortedDocuments = useMemo(
    () => [...documents].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [documents],
  )
  const filteredDocuments = useMemo(
    () =>
      documentFilter === 'ALL'
        ? sortedDocuments
        : sortedDocuments.filter((document) => document.status === documentFilter),
    [documentFilter, sortedDocuments],
  )
  const pendingDocumentsCount = sortedDocuments.filter((document) => document.status === 'PENDING').length
  const activeDocument =
    filteredDocuments.find((document) => document.id === selectedDocumentId) ??
    filteredDocuments[0] ??
    sortedDocuments[0]
  const reviewHistory = activeDocument?.reviews ?? []
  const activeStudentSummary = attendanceReport?.byStudent.find((row) => row.studentId === selectedStudentId)
  const attendanceRate = activeStudentSummary?.attendanceRate ?? 0
  const latestAttendanceRows = useMemo(
    () => [...(attendanceReport?.rows ?? [])].reverse().slice(0, 6),
    [attendanceReport],
  )
  const attendanceRows = useMemo(() => [...(attendanceReport?.rows ?? [])].reverse(), [attendanceReport])
  const registryAttendanceRows = useMemo(() => {
    const query = attendanceSearch.trim().toLocaleLowerCase('ru')

    return attendanceRows
      .filter((row) => attendanceStatus === 'ALL' || row.status === attendanceStatus)
      .filter((row) => matchesDateRange(row.sessionDate, attendanceFrom, attendanceTo))
      .filter((row) => {
        if (!query) return true
        return [row.subjectName, row.groupName, mapAttendanceStatus(row.status), row.note ?? '']
          .join(' ')
          .toLocaleLowerCase('ru')
          .includes(query)
      })
  }, [attendanceFrom, attendanceRows, attendanceSearch, attendanceStatus, attendanceTo])
  const visibleAttendanceRows = activeSection === 'attendance' ? registryAttendanceRows : latestAttendanceRows.slice(0, OVERVIEW_LIMIT)
  const visibleNotifications = activeSection === 'overview' ? notifications.slice(0, OVERVIEW_LIMIT) : notifications
  const registryDocuments = useMemo(() => {
    const query = documentSearch.trim().toLocaleLowerCase('ru')

    return filteredDocuments
      .filter((document) => matchesDateRange(document.createdAt, documentFrom, documentTo))
      .filter((document) => {
        if (!query) return true
        return [document.fileName, document.studentComment ?? '', document.uploader.lastName, document.uploader.firstName]
          .join(' ')
          .toLocaleLowerCase('ru')
          .includes(query)
      })
  }, [documentFrom, documentSearch, documentTo, filteredDocuments])
  const visibleDocuments =
    activeSection === 'documents'
      ? showAllDocuments
        ? registryDocuments
        : registryDocuments.slice(0, DOCUMENT_PREVIEW_LIMIT)
      : filteredDocuments.slice(0, OVERVIEW_LIMIT)
  const registryComments = useMemo(() => {
    const query = commentSearch.trim().toLocaleLowerCase('ru')

    return teacherComments
      .filter((comment) => commentType === 'ALL' || comment.type === commentType)
      .filter((comment) => matchesDateRange(comment.createdAt, commentFrom, commentTo))
      .filter((comment) => {
        if (!query) return true
        return [
          comment.subject?.name ?? '',
          comment.message,
          comment.reason ?? '',
          comment.author ? formatPersonName(comment.author) : '',
        ]
          .join(' ')
          .toLocaleLowerCase('ru')
          .includes(query)
      })
  }, [commentFrom, commentSearch, commentTo, commentType, teacherComments])
  const visibleComments = activeSection === 'comments' ? registryComments : teacherComments.slice(0, OVERVIEW_LIMIT)

  useEffect(() => {
    if (!selectedGroupId && visibleGroups[0]) {
      setSelectedGroupId(visibleGroups[0].id)
    }
  }, [selectedGroupId, visibleGroups])

  useEffect(() => {
    setSelectedDocumentId(filteredDocuments[0]?.id ?? sortedDocuments[0]?.id ?? '')
  }, [documentFilter, filteredDocuments, selectedStudentId, sortedDocuments])

  useEffect(() => {
    setShowAllDocuments(false)
    setDocumentFilter('ALL')
  }, [selectedStudentId])

  useEffect(() => {
    if (activeDocument) {
      setReviewStatus(activeDocument.status)
    }
  }, [activeDocument])

  useEffect(() => {
    if (!activeStudent && filteredStudents[0]) {
      setSelectedStudentId(filteredStudents[0].id)
      return
    }

    if (selectedStudentId && !filteredStudents.some((student) => student.id === selectedStudentId)) {
      setSelectedStudentId(filteredStudents[0]?.id ?? '')
    }
  }, [activeStudent, filteredStudents, selectedStudentId])

  async function loadPage() {
    try {
      setLoading(true)
      setError('')

      const me = await apiClient.getMe()
      setProfile(me)

      if (isCurator) {
        const [usersData, groupsData] = await Promise.all([apiClient.listUsers(), apiClient.listGroups()])
        const curatorGroupIds = groupsData
          .filter((group) => group.curator?.id === currentUser?.id)
          .map((group) => group.id)
        const allowedGroupIds = curatorGroupIds
        const studentUsers = usersData.filter(
          (user) => user.studentProfile?.group && allowedGroupIds.includes(user.studentProfile.group.id),
        )

        setGroups(groupsData.filter((group) => allowedGroupIds.includes(group.id)))
        setStudents(studentUsers)
        setSelectedStudentId((current) => current || studentUsers[0]?.id || '')
        return
      }

      if (isStudent) {
        const ownStudent: ApiUser = {
          id: me.id,
          email: me.email,
          phone: me.phone,
          firstName: me.firstName,
          lastName: me.lastName,
          middleName: me.middleName,
          studentProfile: me.studentProfile ?? null,
        }
        setStudents([ownStudent])
        setSelectedStudentId(ownStudent.id)
        return
      }

      if (isParent) {
        const children =
          me.parentLinks?.map((link) => ({
            id: link.student.id,
            email: link.student.email,
            phone: link.student.phone,
            firstName: link.student.firstName,
            lastName: link.student.lastName,
            middleName: link.student.middleName,
            studentProfile: link.student.studentProfile ?? null,
          })) ?? []

        if (children.length > 0) {
          setStudents(children)
          setSelectedStudentId((current) => current || children[0].id)
          return
        }
      }

      setStudents([])
    } catch {
      setError('Не удалось загрузить данные по студентам.')
    } finally {
      setLoading(false)
    }
  }

  async function loadDocuments(studentUserId: string) {
    try {
      setDocumentsLoading(true)
      setError('')
      const items = await apiClient.listMedicalDocuments(studentUserId)
      setDocuments(items)
    } catch {
      setError('Не удалось загрузить справки.')
    } finally {
      setDocumentsLoading(false)
    }
  }

  async function loadNotifications(studentUserId: string) {
    try {
      setNotificationsLoading(true)
      const items = await apiClient.listNotifications(studentUserId)
      setNotifications(items)
    } catch {
      setNotifications([])
    } finally {
      setNotificationsLoading(false)
    }
  }

  async function loadTeacherComments(studentUserId: string) {
    try {
      setCommentsLoading(true)
      const items = await apiClient.listTeacherComments(studentUserId)
      setTeacherComments(items)
    } catch {
      setTeacherComments([])
    } finally {
      setCommentsLoading(false)
    }
  }

  async function loadAttendance(studentUserId: string) {
    try {
      setAttendanceLoading(true)
      const report = await apiClient.getAttendanceReport({
        studentUserId,
      })
      setAttendanceReport(report)
    } catch {
      setAttendanceReport(null)
    } finally {
      setAttendanceLoading(false)
    }
  }

  async function handleCreateDocument() {
    if (!canUploadDocument || !activeStudent || !newFileName.trim() || !newFilePath.trim()) {
      return
    }

    try {
      setSubmitting(true)
      setError('')
      setMessage('')

      await apiClient.createMedicalDocument({
        studentUserId: activeStudent.id,
        uploadedBy: currentUser?.id ?? activeStudent.id,
        fileName: newFileName.trim(),
        filePath: newFilePath.trim(),
        mimeType: 'application/pdf',
        studentComment: newComment.trim() || undefined,
      })

      await loadDocuments(activeStudent.id)
      setNewComment('')
      setNewFileName('spravka.pdf')
      setNewFilePath('/files/spravka.pdf')
      setMessage('Справка добавлена и отправлена на проверку.')
    } catch {
      setError('Не удалось создать справку.')
    } finally {
      setSubmitting(false)
    }
  }

  function handleMockFileSelect() {
    setNewFileName('spravka.pdf')
    setNewFilePath(`/files/${activeStudent?.id ?? 'student'}-spravka.pdf`)
  }

  async function handleReviewDocument() {
    if (!canReviewDocument || !activeDocument || !currentUser) {
      return
    }

    try {
      setReviewing(true)
      setError('')
      setMessage('')

      await apiClient.reviewMedicalDocument(activeDocument.id, {
        reviewedBy: currentUser.id,
        status: reviewStatus,
        comment: reviewComment.trim() || undefined,
      })

      if (activeStudent) {
        await loadDocuments(activeStudent.id)
      }

      setReviewComment('')
      setMessage('Статус справки обновлён.')
    } catch {
      setError('Не удалось обновить статус справки.')
    } finally {
      setReviewing(false)
    }
  }

  return (
    <section className="screen">
      <section className="panel student-workspace-head">
        <div>
          <p className="kicker">{isCurator ? 'Куратор' : profile?.roles?.[0]?.role.name ?? 'Профиль'}</p>
          <h3>{activeSection === 'overview' ? getPageTitle(isCurator, isParent) : getModeTitle(activeSection)}</h3>
          <p className="panel-subtitle">
            {activeSection === 'overview'
              ? isCurator
                ? 'Короткая сводка по выбранному студенту и последние изменения.'
                : 'Короткая сводка и последние изменения.'
              : 'Полный список с поиском и фильтрами для работы с историей.'}
          </p>
        </div>
      </section>

      {error && <div className="inline-alert error">{error}</div>}
      {message && <div className="inline-alert success">{message}</div>}

      <div className={isCurator ? 'content-grid student-workspace-layout' : 'content-grid student-self-layout'}>
        {isCurator && (
          <aside className="panel student-list-panel">
            <div className="panel-head">
              <div>
                <h3>{curatorGroup?.name ?? 'Группа'}</h3>
                <p className="panel-subtitle">{filteredStudents.length} студентов</p>
              </div>
            </div>

            <label className="field">
              <span>Поиск</span>
              <input
                value={searchQuery}
                placeholder="Фамилия или имя"
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </label>

            <div className="student-list">
              {loading ? (
                <div className="empty-state">Загрузка списка...</div>
              ) : filteredStudents.length === 0 ? (
                <div className="empty-state">Студенты не найдены.</div>
              ) : (
                filteredStudents.map((student) => (
                  <button
                    key={student.id}
                    className={activeStudent?.id === student.id ? 'student-list-item active' : 'student-list-item'}
                    onClick={() => setSelectedStudentId(student.id)}
                  >
                    <span className="student-list-avatar">{getInitials(student)}</span>
                    <span>
                      <strong>{formatPersonName(student)}</strong>
                      <small>{student.studentProfile?.group.name ?? 'Группа не указана'}</small>
                    </span>
                  </button>
                ))
              )}
            </div>
          </aside>
        )}

        <div className={activeSection === 'overview' ? 'student-main-column' : 'student-main-column student-main-column-wide'}>
          {(activeSection === 'overview' || activeSection === 'attendance' || (activeSection === 'documents' && canUploadDocument)) && (
          <section className="panel student-details-panel">
          {loading && !activeStudent ? (
            <div className="empty-state">Загрузка данных...</div>
          ) : !activeStudent ? (
            <div className="empty-state">Нет доступного студента для просмотра.</div>
          ) : (
            <>
              {activeSection === 'overview' && (
              <>
                <div className="student-header">
                <div className="avatar">{getInitials(activeStudent)}</div>
                <div>
                  <h3>{formatPersonName(activeStudent)}</h3>
                  <p>{activeStudent.studentProfile?.group.name ?? 'Группа не указана'}</p>
                </div>
                </div>

                <div className="info-grid student-info-grid">
                <div className="info-card">
                  <span>Группа</span>
                  <strong>{activeStudent.studentProfile?.group.name ?? 'Не указана'}</strong>
                </div>
                <div className="info-card">
                  <span>Посещаемость</span>
                  <strong>{attendanceReport?.totals.total ? `${attendanceRate}%` : 'Нет отметок'}</strong>
                </div>
                <div className="info-card">
                  <span>Пропуски</span>
                  <strong>{attendanceReport?.totals.absent ?? 0}</strong>
                </div>
                <div className="info-card">
                  <span>Опоздания</span>
                  <strong>{attendanceReport?.totals.late ?? 0}</strong>
                </div>
                <div className="info-card">
                  <span>Справок</span>
                  <strong>{documents.length}</strong>
                </div>
                <div className="info-card">
                  <span>Последняя справка</span>
                  <strong>{activeDocument ? mapMedicalStatus(activeDocument.status) : 'Нет справок'}</strong>
                </div>
                </div>
              </>
              )}

              {(activeSection === 'overview' || activeSection === 'attendance') && (
              <div className="student-attendance-block">
                <div className="student-attendance-head">
                  <div>
                    <h3>{activeSection === 'attendance' ? 'История посещаемости' : 'Посещаемость'}</h3>
                    <p className="panel-subtitle">
                      {activeSection === 'attendance' ? 'Все отметки по занятиям.' : 'Последние отметки по занятиям и общая картина.'}
                    </p>
                  </div>
                  {activeSection === 'overview' && (
                    <span className="student-attendance-rate">{attendanceReport?.totals.total ? `${attendanceRate}%` : '0%'}</span>
                  )}
                </div>

                {activeSection === 'attendance' ? (
                  <div className="registry-filter-grid">
                    <label className="field">
                      <span>Поиск</span>
                      <input
                        value={attendanceSearch}
                        placeholder="Предмет, статус или заметка"
                        onChange={(event) => setAttendanceSearch(event.target.value)}
                      />
                    </label>
                    <label className="field">
                      <span>Статус</span>
                      <select className="inline-select" value={attendanceStatus} onChange={(event) => setAttendanceStatus(event.target.value)}>
                        <option value="ALL">Все</option>
                        <option value="PRESENT">Присутствовал</option>
                        <option value="ABSENT">Отсутствовал</option>
                        <option value="LATE">Опоздание</option>
                        <option value="EXCUSED_APPROVED">Со справкой</option>
                      </select>
                    </label>
                    <label className="field">
                      <span>С</span>
                      <input type="date" value={attendanceFrom} onChange={(event) => setAttendanceFrom(event.target.value)} />
                    </label>
                    <label className="field">
                      <span>По</span>
                      <input type="date" value={attendanceTo} onChange={(event) => setAttendanceTo(event.target.value)} />
                    </label>
                  </div>
                ) : (
                <>
                <div className="student-attendance-meter" aria-hidden="true">
                  <span style={{ width: `${Math.min(attendanceRate, 100)}%` }} />
                </div>

                <div className="student-attendance-stats">
                  <span>
                    <strong>{attendanceReport?.totals.present ?? 0}</strong>
                    Присутствовал
                  </span>
                  <span>
                    <strong>{attendanceReport?.totals.absent ?? 0}</strong>
                    Отсутствовал
                  </span>
                  <span>
                    <strong>{attendanceReport?.totals.late ?? 0}</strong>
                    Опоздал
                  </span>
                  <span>
                    <strong>{attendanceReport?.totals.excusedApproved ?? 0}</strong>
                    Со справкой
                  </span>
                </div>
                </>
                )}

                {attendanceLoading ? (
                  <div className="empty-state">Загрузка посещаемости...</div>
                ) : visibleAttendanceRows.length === 0 ? (
                  <div className="empty-state">Отметок по посещаемости пока нет.</div>
                ) : (
                  <div className="student-attendance-list">
                    {visibleAttendanceRows.map((row) => (
                      <article className="student-attendance-item" key={row.id}>
                        <div>
                          <strong>{row.subjectName}</strong>
                          <span>
                            {new Date(row.sessionDate).toLocaleDateString('ru-RU')} · {row.pairNumber} пара
                            {row.lessonType ? ` · ${mapLessonType(row.lessonType)}` : ''}
                          </span>
                        </div>
                        <span className={`tag ${getTagClass(mapAttendanceStatus(row.status))}`}>
                          {mapAttendanceStatus(row.status)}
                        </span>
                      </article>
                    ))}
                  </div>
                )}
              </div>
              )}

              {activeSection === 'documents' && canUploadDocument && (
                <div className="form-section">
                  <h3>Загрузить справку</h3>
                  <div className="comment-form">
                    <div className="file-picker-box">
                      <div>
                        <span>Файл справки</span>
                        <strong>{newFileName}</strong>
                      </div>
                      <button className="ghost-button compact-button" type="button" onClick={handleMockFileSelect}>
                        Выбрать файл
                      </button>
                    </div>
                    <label className="field">
                      <span>Комментарий</span>
                      <textarea
                        className="inline-textarea"
                        value={newComment}
                        onChange={(event) => setNewComment(event.target.value)}
                        rows={4}
                      />
                    </label>
                    <button className="primary-button" disabled={submitting} onClick={() => void handleCreateDocument()}>
                      {submitting ? 'Загрузка...' : 'Загрузить справку'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
          </section>
          )}

          {(activeSection === 'overview' || activeSection === 'comments' || activeSection === 'documents') && (
          <div className="student-side-column">
          {activeSection === 'overview' && (
          <section className="panel student-events-panel">
            <div className="panel-head">
              <div>
                <h3>{isCurator ? 'События по студенту' : 'Что требует внимания'}</h3>
                <p className="panel-subtitle">
                  {isCurator ? 'Последние сообщения, справки и ситуации.' : 'Последние важные события по учёбе.'}
                </p>
              </div>
            </div>

            {notificationsLoading ? (
              <div className="empty-state">Загрузка событий...</div>
            ) : notifications.length === 0 ? (
              <div className="empty-state">Новых событий пока нет.</div>
            ) : (
              <div className="student-event-list">
                {visibleNotifications.map((item) => (
                  <article className={item.isRead ? 'student-event-item' : 'student-event-item unread'} key={item.id}>
                    <div className="student-event-mark">!</div>
                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.message}</p>
                      <span className="meta">
                        {new Date(item.createdAt).toLocaleString('ru-RU')}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
          )}

          {(activeSection === 'overview' || activeSection === 'comments') && (
          <section className="panel student-comments-panel">
            <div className="panel-head">
              <div>
                <h3>Комментарии преподавателей</h3>
                <p className="panel-subtitle">Замечания и пояснения, которые оставили по студенту.</p>
              </div>
            </div>

            {commentsLoading ? (
              <div className="empty-state">Загрузка комментариев...</div>
            ) : teacherComments.length === 0 ? (
              <div className="empty-state">Комментариев пока нет.</div>
            ) : (
              <>
              {activeSection === 'comments' && (
                <div className="registry-filter-grid">
                  <label className="field">
                    <span>Поиск</span>
                    <input
                      value={commentSearch}
                      placeholder="Текст, предмет или автор"
                      onChange={(event) => setCommentSearch(event.target.value)}
                    />
                  </label>
                  <label className="field">
                    <span>Тип</span>
                    <select className="inline-select" value={commentType} onChange={(event) => setCommentType(event.target.value)}>
                      <option value="ALL">Все</option>
                      <option value="BEHAVIOR">Поведение</option>
                      <option value="ABSENCE">Пропуски</option>
                      <option value="LESSON_COMMENT">По занятию</option>
                      <option value="INCIDENT">Ситуация</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>С</span>
                    <input type="date" value={commentFrom} onChange={(event) => setCommentFrom(event.target.value)} />
                  </label>
                  <label className="field">
                    <span>По</span>
                    <input type="date" value={commentTo} onChange={(event) => setCommentTo(event.target.value)} />
                  </label>
                </div>
              )}
              <div className="student-comment-list">
                {visibleComments.map((comment) => (
                  <article className="student-comment-item" key={comment.id}>
                    <div>
                      <strong>{comment.subject?.name ?? 'Комментарий по студенту'}</strong>
                      <p>{comment.message}</p>
                      {comment.reason && <span className="meta">{comment.reason}</span>}
                    </div>
                    <div className="student-comment-meta">
                      <span>{comment.author ? formatPersonName(comment.author) : 'Преподаватель'}</span>
                      <span>{new Date(comment.createdAt).toLocaleString('ru-RU')}</span>
                    </div>
                  </article>
                ))}
              </div>
              </>
            )}
          </section>
          )}

          {(activeSection === 'overview' || activeSection === 'documents') && (
          <section className={activeSection === 'documents' ? 'student-documents-panel documents-registry-shell' : 'panel student-documents-panel'}>
          <div className="panel-head">
            <div>
              <h3>Справки</h3>
              {canReviewDocument && (
                <p className="panel-subtitle">На проверке: {pendingDocumentsCount}</p>
              )}
            </div>
            {activeSection === 'overview' && activeDocument && (
              <span className={`tag ${getTagClass(mapMedicalStatus(activeDocument.status))}`}>
                {mapMedicalStatus(activeDocument.status)}
              </span>
            )}
          </div>

          {documentsLoading && documents.length === 0 ? (
            <div className="empty-state">Загрузка справок...</div>
          ) : documents.length === 0 ? (
            <div className="empty-state">Справок пока нет.</div>
          ) : (
            <>
              {filteredDocuments.length === 0 ? (
                <div className="empty-state">По этому фильтру справок нет.</div>
              ) : activeSection === 'documents' ? (
              <div className="documents-registry-layout">
                <div className="documents-registry-list-panel">
                  <div className="registry-filter-grid documents-filter-grid">
                    <label className="field">
                      <span>Поиск</span>
                      <input
                        value={documentSearch}
                        placeholder="Название, комментарий или автор"
                        onChange={(event) => setDocumentSearch(event.target.value)}
                      />
                    </label>
                    <label className="field">
                      <span>С</span>
                      <input type="date" value={documentFrom} onChange={(event) => setDocumentFrom(event.target.value)} />
                    </label>
                    <label className="field">
                      <span>По</span>
                      <input type="date" value={documentTo} onChange={(event) => setDocumentTo(event.target.value)} />
                    </label>
                  </div>
                  <div className="document-filter-row" aria-label="Фильтр справок">
                    {[
                      ['ALL', 'Все'],
                      ['PENDING', 'На проверке'],
                      ['APPROVED', 'Принято'],
                      ['REJECTED', 'Отклонено'],
                    ].map(([value, label]) => (
                      <button
                        key={value}
                        className={documentFilter === value ? 'filter-chip active' : 'filter-chip'}
                        onClick={() => setDocumentFilter(value as DocumentFilter)}
                        type="button"
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="documents-registry-table-wrap">
                    <table className="table documents-registry-table">
                      <thead>
                        <tr>
                          <th>Дата</th>
                          <th>Файл</th>
                          <th>Статус</th>
                          {canReviewDocument && <th>Загрузил</th>}
                          <th>Комментарий</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleDocuments.map((document) => (
                          <tr
                            key={document.id}
                            className={activeDocument?.id === document.id ? 'selected-row' : undefined}
                            onClick={() => setSelectedDocumentId(document.id)}
                          >
                            <td>{new Date(document.createdAt).toLocaleDateString('ru-RU')}</td>
                            <td>
                              <strong>{document.fileName}</strong>
                            </td>
                            <td>
                              <span className={`tag ${getTagClass(mapMedicalStatus(document.status))}`}>
                                {mapMedicalStatus(document.status)}
                              </span>
                            </td>
                            {canReviewDocument && <td>{formatPersonName(document.uploader)}</td>}
                            <td className="muted-cell">{document.studentComment ?? 'Без комментария'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {filteredDocuments.length > DOCUMENT_PREVIEW_LIMIT && (
                    <button
                      className="ghost-button compact-button document-show-more"
                      type="button"
                      onClick={() => setShowAllDocuments((current) => !current)}
                    >
                      {showAllDocuments ? 'Свернуть' : `Показать все (${filteredDocuments.length})`}
                    </button>
                  )}
                </div>

                {activeDocument && (
                  <aside className="document-registry-detail">
                    <div className="document-detail-card">
                      <div className="document-registry-detail-head">
                        <span className={`tag ${getTagClass(mapMedicalStatus(activeDocument.status))}`}>
                          {mapMedicalStatus(activeDocument.status)}
                        </span>
                      <h3>{activeDocument.fileName}</h3>
                      </div>

                      <div className="document-detail-meta-grid">
                        <div>
                          <span>Дата загрузки</span>
                          <strong>{new Date(activeDocument.createdAt).toLocaleString('ru-RU')}</strong>
                        </div>
                        {canReviewDocument && (
                          <div>
                            <span>Загрузил</span>
                            <strong>{formatPersonName(activeDocument.uploader)}</strong>
                          </div>
                        )}
                      </div>

                      <div className="document-detail-section">
                        <span>Комментарий студента</span>
                        <p>{activeDocument.studentComment ?? 'Без комментария'}</p>
                      </div>

                      <div className="document-detail-section">
                        <span>История проверки</span>
                        <strong>{reviewHistory.length > 0 ? `${reviewHistory.length} записей` : 'Пока нет решений'}</strong>
                      <div className="document-detail-history">
                        <div className="document-detail-history-row">
                          <i />
                          <div>
                            <strong>Загрузка документа</strong>
                            <p>{new Date(activeDocument.createdAt).toLocaleString('ru-RU')}</p>
                          </div>
                        </div>
                        {reviewHistory.map((row) => (
                          <div className="document-detail-history-row" key={row.id}>
                            <i />
                            <div>
                              <strong>{mapMedicalStatus(row.status)}</strong>
                              <p>
                                {formatPersonName(row.reviewer)} · {new Date(row.createdAt).toLocaleString('ru-RU')}
                              </p>
                              {row.comment && <p>{row.comment}</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                      </div>
                    </div>
                  </aside>
                )}
              </div>
              ) : (
              <div className="document-workspace">
                <div className="document-list" aria-label="Список справок">
                  {visibleDocuments.map((document) => (
                    <button
                      key={document.id}
                      className={activeDocument.id === document.id ? 'document-list-item active' : 'document-list-item'}
                      onClick={() => setSelectedDocumentId(document.id)}
                    >
                      <span>
                        <strong>{document.fileName}</strong>
                        <small>{new Date(document.createdAt).toLocaleDateString('ru-RU')}</small>
                      </span>
                      <span className={`tag ${getTagClass(mapMedicalStatus(document.status))}`}>
                        {mapMedicalStatus(document.status)}
                      </span>
                    </button>
                  ))}
                </div>

                {activeDocument && (
                  <div className="document-box document-detail-box">
                  <p>
                    <strong>Файл:</strong> {activeDocument.fileName}
                  </p>
                  <p>
                    <strong>Комментарий студента:</strong> {activeDocument.studentComment ?? 'Без комментария'}
                  </p>
                  <p>
                    <strong>Загрузил:</strong> {formatPersonName(activeDocument.uploader)}
                  </p>
                  <p>
                    <strong>Дата загрузки:</strong> {new Date(activeDocument.createdAt).toLocaleString('ru-RU')}
                  </p>
                  </div>
                )}
              </div>
              )}

              {canReviewDocument && (
                <div className="form-section">
                  <h3>Проверка справки</h3>
                  <div className="comment-form">
                    <label className="field">
                      <span>Статус</span>
                      <select
                        className="inline-select"
                        value={reviewStatus}
                        onChange={(event) =>
                          setReviewStatus(event.target.value as 'PENDING' | 'APPROVED' | 'REJECTED')
                        }
                      >
                        <option value="PENDING">На проверке</option>
                        <option value="APPROVED">Принято</option>
                        <option value="REJECTED">Отклонено</option>
                      </select>
                    </label>
                    <label className="field">
                      <span>Комментарий куратора</span>
                      <textarea
                        className="inline-textarea"
                        value={reviewComment}
                        onChange={(event) => setReviewComment(event.target.value)}
                        rows={4}
                      />
                    </label>
                    <button className="primary-button" disabled={reviewing} onClick={() => void handleReviewDocument()}>
                      {reviewing ? 'Сохранение...' : 'Сохранить решение'}
                    </button>
                  </div>
                </div>
              )}

              {activeSection !== 'documents' && (
              <div className="history-list">
                <div className="history-item">
                  <div className="history-dot" />
                  <div>
                    <strong>Загрузка документа</strong>
                    <p>{formatPersonName(activeDocument.uploader)}</p>
                  </div>
                  <span>{new Date(activeDocument.createdAt).toLocaleString('ru-RU')}</span>
                </div>

                {reviewHistory.map((row) => (
                  <div className="history-item" key={row.id}>
                    <div className="history-dot" />
                    <div>
                      <strong>{mapMedicalStatus(row.status)}</strong>
                      <p>{formatPersonName(row.reviewer)}</p>
                      {row.comment && <p>{row.comment}</p>}
                    </div>
                    <span>{new Date(row.createdAt).toLocaleString('ru-RU')}</span>
                  </div>
                ))}
              </div>
              )}
            </>
          )}
          </section>
          )}
          </div>
          )}
        </div>
      </div>
    </section>
  )
}
