import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../api/client'
import type {
  ApiAuditLog,
  ApiAuthUser,
  ApiDepartment,
  ApiGroupFull,
  ApiLessonType,
  ApiMedicalDocument,
  ApiNotification,
  ApiNotificationSetting,
  ApiParentLink,
  ApiRole,
  ApiSession,
  ApiSubjectFull,
  ApiTeachingAssignment,
  ApiUser,
} from '../types'
import { formatPersonName, mapRoleLabel } from '../utils/view'

type AdminPageProps = {
  currentUser: ApiAuthUser | null
}

type AdminSection = 'overview' | 'people' | 'structure' | 'assignments' | 'documents' | 'messages' | 'audit'
type PeopleMode = 'all' | 'admin' | 'teacher' | 'curator' | 'student' | 'parent' | 'withoutRole'
type StructureMode = 'directions' | 'groups' | 'subjects'
type PeopleEditorTab = 'account' | 'roles' | 'studentProfile' | 'parentLink'

type UserForm = {
  email: string
  password: string
  lastName: string
  firstName: string
  middleName: string
  phone: string
  roleCodes: string[]
}

const VISIBLE_LIMIT = 100

const ADMIN_SECTIONS: Array<{ id: AdminSection; label: string; hint: string }> = [
  { id: 'overview', label: 'Обзор', hint: 'Что требует внимания' },
  { id: 'people', label: 'Пользователи', hint: 'Аккаунты и связи' },
  { id: 'structure', label: 'Учебная структура', hint: 'Направления, группы, дисциплины' },
  { id: 'assignments', label: 'Назначения', hint: 'Кто что ведет' },
  { id: 'documents', label: 'Справки', hint: 'Проверка документов' },
  { id: 'messages', label: 'Уведомления', hint: 'Сообщения и настройки' },
  { id: 'audit', label: 'История изменений', hint: 'Кто и что менял в системе' },
]

const LESSON_TYPE_OPTIONS: Array<{ value: ApiLessonType; label: string }> = [
  { value: 'LECTURE', label: 'Лекция' },
  { value: 'PRACTICE', label: 'Практика' },
  { value: 'LAB', label: 'Лабораторная' },
  { value: 'SEMINAR', label: 'Семинар' },
  { value: 'OTHER', label: 'Другое' },
]

const RELATIONSHIP_OPTIONS: Array<{ value: ApiParentLink['relationship']; label: string }> = [
  { value: 'MOTHER', label: 'Мать' },
  { value: 'FATHER', label: 'Отец' },
  { value: 'GUARDIAN', label: 'Опекун' },
  { value: 'OTHER', label: 'Другое' },
]

const EVENT_TYPES = ['medical_document', 'teacher_comment', 'attendance_record', 'manual']

const emptyUserForm: UserForm = {
  email: '',
  password: 'password123',
  lastName: '',
  firstName: '',
  middleName: '',
  phone: '',
  roleCodes: ['teacher'],
}

function hasRole(user: ApiUser, roleCode: string) {
  return user.roles?.some((item) => item.role.code === roleCode) ?? false
}

function roleCodes(user: ApiUser) {
  return user.roles?.map((item) => item.role.code) ?? []
}

function roleNames(user: ApiUser) {
  return user.roles?.map((item) => mapRoleLabel(item.role.code)).join(', ') || 'Без роли'
}

function roleDisplayName(role: ApiRole) {
  return mapRoleLabel(role.code)
}

function getRoleValue(codes: string[]) {
  return Array.from(new Set(codes)).sort().join('+')
}

function getRoleOptions(roles: ApiRole[]) {
  const availableCodes = new Set(roles.map((role) => role.code))
  const options = roles.map((role) => ({
    value: role.code,
    label: roleDisplayName(role),
    roleCodes: [role.code],
  }))

  if (availableCodes.has('teacher') && availableCodes.has('curator')) {
    options.push({
      value: 'curator+teacher',
      label: 'Преподаватель + Куратор',
      roleCodes: ['teacher', 'curator'],
    })
  }

  return options
}

function isAllowedRoleCombination(codes: string[]) {
  const uniqueRoles = Array.from(new Set(codes)).sort()

  if (uniqueRoles.length === 1) return true
  if (uniqueRoles.length === 2) return uniqueRoles[0] === 'curator' && uniqueRoles[1] === 'teacher'

  return false
}

function getLessonTypeLabel(type?: ApiLessonType | null) {
  return LESSON_TYPE_OPTIONS.find((item) => item.value === type)?.label ?? 'Тип не указан'
}

function getAssignmentKey(assignment: ApiTeachingAssignment) {
  return `${assignment.subject.id}:${assignment.group.id}:${assignment.lessonType}`
}

function toUserForm(user: ApiUser): UserForm {
  return {
    email: user.email,
    password: '',
    lastName: user.lastName,
    firstName: user.firstName,
    middleName: user.middleName ?? '',
    phone: user.phone ?? '',
    roleCodes: roleCodes(user),
  }
}

function isConflictStatus(error: unknown) {
  return error instanceof Error && error.message.includes('409')
}

function matchesSearch(values: Array<string | null | undefined>, query: string) {
  const normalizedQuery = query.trim().toLowerCase()
  if (!normalizedQuery) return true
  return values.some((value) => (value ?? '').toLowerCase().includes(normalizedQuery))
}

export function LegacyAdminPage({ currentUser }: AdminPageProps) {
  const isAdmin = Boolean(currentUser?.roles.includes('admin'))
  const [activeSection, setActiveSection] = useState<AdminSection>('overview')
  const [peopleMode, setPeopleMode] = useState<PeopleMode>('all')
  const [structureMode, setStructureMode] = useState<StructureMode>('groups')
  const [peopleEditorTab, setPeopleEditorTab] = useState<PeopleEditorTab>('account')

  const [users, setUsers] = useState<ApiUser[]>([])
  const [roles, setRoles] = useState<ApiRole[]>([])
  const [parentLinks, setParentLinks] = useState<ApiParentLink[]>([])
  const [directions, setDirections] = useState<ApiDepartment[]>([])
  const [groups, setGroups] = useState<ApiGroupFull[]>([])
  const [subjects, setSubjects] = useState<ApiSubjectFull[]>([])
  const [assignments, setAssignments] = useState<ApiTeachingAssignment[]>([])
  const [sessions, setSessions] = useState<ApiSession[]>([])
  const [documents, setDocuments] = useState<ApiMedicalDocument[]>([])
  const [notifications, setNotifications] = useState<ApiNotification[]>([])
  const [, setSettings] = useState<ApiNotificationSetting[]>([])
  const [auditLogs, setAuditLogs] = useState<ApiAuditLog[]>([])

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [documentStatusFilter, setDocumentStatusFilter] = useState('')

  const [selectedUserId, setSelectedUserId] = useState('')
  const [selectedDirectionId, setSelectedDirectionId] = useState('')
  const [selectedGroupId, setSelectedGroupId] = useState('')
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('')
  const [selectedDocumentId, setSelectedDocumentId] = useState('')

  const [editingUserId, setEditingUserId] = useState<string | null>(null)
  const [userForm, setUserForm] = useState<UserForm>(emptyUserForm)
  const [profileForm, setProfileForm] = useState({ groupId: '', recordBookNumber: '' })
  const [parentForm, setParentForm] = useState({
    studentUserId: '',
    parentUserId: '',
    relationship: 'MOTHER' as ApiParentLink['relationship'],
  })

  const [editingDirectionId, setEditingDirectionId] = useState<string | null>(null)
  const [directionName, setDirectionName] = useState('')
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null)
  const [groupForm, setGroupForm] = useState({ name: '', course: '1', departmentId: '', curatorUserId: '' })
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null)
  const [subjectForm, setSubjectForm] = useState({ name: '', departmentId: '' })

  const [editingAssignmentId, setEditingAssignmentId] = useState<string | null>(null)
  const [assignmentForm, setAssignmentForm] = useState({
    subjectId: '',
    groupId: '',
    teacherUserId: '',
    lessonType: 'LECTURE' as ApiLessonType,
    isActive: true,
  })

  const [documentForm, setDocumentForm] = useState({ documentId: '', status: 'APPROVED', comment: '' })
  const [notificationForm, setNotificationForm] = useState({
    recipientUserId: '',
    type: 'manual',
    title: '',
    message: '',
    channelSystem: true,
    channelEmail: false,
  })
  const [settingForm, setSettingForm] = useState({
    userId: '',
    eventType: 'medical_document',
    systemEnabled: true,
    emailEnabled: false,
  })
  const [auditFilter, setAuditFilter] = useState({ entityType: '', action: '' })

  useEffect(() => {
    if (!isAdmin) return
    void loadData()
  }, [isAdmin])

  const selectedUser = useMemo(() => users.find((user) => user.id === selectedUserId) ?? null, [selectedUserId, users])
  const selectedDirection = useMemo(
    () => directions.find((direction) => direction.id === selectedDirectionId) ?? null,
    [directions, selectedDirectionId],
  )
  const selectedGroup = useMemo(() => groups.find((group) => group.id === selectedGroupId) ?? null, [groups, selectedGroupId])
  const selectedAssignment = useMemo(
    () => assignments.find((assignment) => assignment.id === selectedAssignmentId) ?? null,
    [assignments, selectedAssignmentId],
  )
  const selectedAssignmentSubject = useMemo(
    () => subjects.find((subject) => subject.id === assignmentForm.subjectId) ?? null,
    [assignmentForm.subjectId, subjects],
  )
  const selectedDocument = useMemo(
    () => documents.find((document) => document.id === selectedDocumentId) ?? null,
    [documents, selectedDocumentId],
  )

  const teacherUsers = useMemo(() => users.filter((user) => hasRole(user, 'teacher')), [users])
  const curatorUsers = useMemo(() => users.filter((user) => hasRole(user, 'curator')), [users])
  const studentUsers = useMemo(() => users.filter((user) => hasRole(user, 'student')), [users])
  const parentUsers = useMemo(() => users.filter((user) => hasRole(user, 'parent')), [users])
  const activeAssignments = useMemo(() => assignments.filter((assignment) => assignment.isActive), [assignments])
  const availableAssignmentGroups = useMemo(() => {
    if (!selectedAssignmentSubject?.department?.id) return groups

    const subjectGroupIds = new Set(selectedAssignmentSubject.subjectGroups.map((item) => item.group.id))
    const departmentGroups = groups.filter((group) => group.department?.id === selectedAssignmentSubject.department?.id)

    if (subjectGroupIds.size > 0) {
      return departmentGroups.filter((group) => subjectGroupIds.has(group.id))
    }

    return departmentGroups
  }, [groups, selectedAssignmentSubject])

  useEffect(() => {
    if (!assignmentForm.subjectId) return

    const nextGroupId = availableAssignmentGroups.some((group) => group.id === assignmentForm.groupId)
      ? assignmentForm.groupId
      : availableAssignmentGroups[0]?.id ?? ''
    const nextTeacherId = assignmentForm.teacherUserId || teacherUsers[0]?.id || ''

    if (nextGroupId !== assignmentForm.groupId || nextTeacherId !== assignmentForm.teacherUserId) {
      setAssignmentForm((current) => ({
        ...current,
        groupId: nextGroupId,
        teacherUserId: nextTeacherId,
      }))
    }
  }, [
    assignmentForm.groupId,
    assignmentForm.subjectId,
    assignmentForm.teacherUserId,
    availableAssignmentGroups,
    teacherUsers,
  ])

  const filteredUsers = useMemo(() => {
    const scoped =
      peopleMode === 'all'
        ? users
        : peopleMode === 'withoutRole'
          ? users.filter((user) => roleCodes(user).length === 0)
          : users.filter((user) => hasRole(user, peopleMode))
    return scoped.filter((user) => matchesSearch([formatPersonName(user), user.email, user.phone, roleNames(user)], search))
  }, [peopleMode, search, users])

  const filteredDirections = useMemo(
    () => directions.filter((direction) => matchesSearch([direction.name], search)),
    [directions, search],
  )

  const filteredGroups = useMemo(
    () =>
      groups.filter((group) =>
        matchesSearch([group.name, group.department?.name, group.curator ? formatPersonName(group.curator) : ''], search),
      ),
    [groups, search],
  )

  const filteredSubjects = useMemo(
    () =>
      subjects.filter((subject) => matchesSearch([subject.name, subject.department?.name], search)),
    [search, subjects],
  )

  const filteredAssignments = useMemo(
    () =>
      assignments.filter((assignment) =>
        matchesSearch(
          [assignment.subject.name, assignment.group.name, formatPersonName(assignment.teacher), getLessonTypeLabel(assignment.lessonType)],
          search,
        ),
      ),
    [assignments, search],
  )

  const filteredDocuments = useMemo(
    () =>
      documents.filter(
        (document) =>
          (!documentStatusFilter || document.status === documentStatusFilter) &&
          matchesSearch([formatPersonName(document.student), document.fileName, document.studentComment], search),
      ),
    [documentStatusFilter, documents, search],
  )

  const filteredNotifications = useMemo(
    () =>
      notifications.filter((notification) =>
        matchesSearch([notification.title, notification.message, notification.type, formatPersonName(notification.recipient)], search),
      ),
    [notifications, search],
  )

  const roleCounts = useMemo(() => {
    return users.reduce<Record<string, number>>((accumulator, user) => {
      roleCodes(user).forEach((code) => {
        accumulator[code] = (accumulator[code] || 0) + 1
      })
      return accumulator
    }, {})
  }, [users])

  const assignmentConflicts = useMemo(() => {
    const grouped = activeAssignments.reduce<Record<string, ApiTeachingAssignment[]>>((accumulator, assignment) => {
      const key = getAssignmentKey(assignment)
      accumulator[key] = [...(accumulator[key] ?? []), assignment]
      return accumulator
    }, {})
    return Object.values(grouped).filter((items) => items.length > 1)
  }, [activeAssignments])

  const structureIssues = useMemo(() => {
    const usersWithoutRole = users.filter((user) => roleCodes(user).length === 0)
    const studentsWithoutGroup = studentUsers.filter((user) => !user.studentProfile?.group)
    const parentsWithoutChildren = parentUsers.filter(
      (parent) => !parentLinks.some((link) => link.parentUserId === parent.id),
    )
    const groupsWithoutCurator = groups.filter((group) => !group.curator)
    const subjectsWithoutAssignments = subjects.filter(
      (subject) => !subject.teachingAssignments?.some((assignment) => assignment.isActive),
    )
    const assignmentsWithoutSessions = activeAssignments.filter(
      (assignment) => !sessions.some((session) => session.teachingAssignment?.id === assignment.id),
    )

    return [
      { label: 'Пользователи без роли', count: usersWithoutRole.length, section: 'people' as AdminSection },
      { label: 'Студенты без группы', count: studentsWithoutGroup.length, section: 'people' as AdminSection },
      { label: 'Родители без привязки', count: parentsWithoutChildren.length, section: 'people' as AdminSection },
      { label: 'Группы без куратора', count: groupsWithoutCurator.length, section: 'structure' as AdminSection },
      { label: 'Дисциплины без назначений', count: subjectsWithoutAssignments.length, section: 'structure' as AdminSection },
      { label: 'Назначения без занятий', count: assignmentsWithoutSessions.length, section: 'assignments' as AdminSection },
      { label: 'Конфликты назначений', count: assignmentConflicts.length, section: 'assignments' as AdminSection },
    ]
  }, [activeAssignments, assignmentConflicts.length, groups, parentLinks, parentUsers, sessions, studentUsers, subjects, users])

  const pendingDocuments = useMemo(() => documents.filter((document) => document.status === 'PENDING'), [documents])
  const unreadNotifications = useMemo(() => notifications.filter((notification) => !notification.isRead), [notifications])

  async function loadData() {
    try {
      setLoading(true)
      setError('')
      const [
        usersData,
        rolesData,
        parentLinksData,
        directionsData,
        groupsData,
        subjectsData,
        assignmentsData,
        sessionsData,
        documentsData,
        notificationsData,
        settingsData,
        auditData,
      ] = await Promise.all([
        apiClient.listUsers(),
        apiClient.listRoles(),
        apiClient.listParentLinks(),
        apiClient.listDepartments(),
        apiClient.listGroups(),
        apiClient.listSubjects(),
        apiClient.listTeachingAssignments(),
        apiClient.listSessions(),
        apiClient.listMedicalDocuments(),
        apiClient.listNotifications(),
        apiClient.listNotificationSettings(),
        apiClient.listAuditLogs(),
      ])

      setUsers(usersData)
      setRoles(rolesData)
      setParentLinks(parentLinksData)
      setDirections(directionsData)
      setGroups(groupsData)
      setSubjects(subjectsData)
      setAssignments(assignmentsData)
      setSessions(sessionsData)
      setDocuments(documentsData)
      setNotifications(notificationsData)
      setSettings(settingsData)
      setAuditLogs(auditData.items)

      const firstUser = usersData[0]?.id ?? ''
      const firstStudent = usersData.find((user) => hasRole(user, 'student'))?.id ?? ''
      const firstParent = usersData.find((user) => hasRole(user, 'parent'))?.id ?? ''
      const firstTeacher = usersData.find((user) => hasRole(user, 'teacher'))?.id ?? ''
      const firstCurator = usersData.find((user) => hasRole(user, 'curator'))?.id ?? ''

      setSelectedUserId((current) => current || firstUser)
      setSelectedDirectionId((current) => current || directionsData[0]?.id || '')
      setSelectedGroupId((current) => current || groupsData[0]?.id || '')
      setSelectedSubjectId((current) => current || subjectsData[0]?.id || '')
      setSelectedAssignmentId((current) => current || assignmentsData[0]?.id || '')
      setSelectedDocumentId((current) => current || documentsData[0]?.id || '')

      setProfileForm((current) => ({ ...current, groupId: current.groupId || groupsData[0]?.id || '' }))
      setParentForm((current) => ({
        ...current,
        studentUserId: current.studentUserId || firstStudent,
        parentUserId: current.parentUserId || firstParent,
      }))
      setGroupForm((current) => ({
        ...current,
        departmentId: current.departmentId || directionsData[0]?.id || '',
        curatorUserId: current.curatorUserId || firstCurator,
      }))
      setSubjectForm((current) => ({
        ...current,
        departmentId: current.departmentId || directionsData[0]?.id || '',
      }))
      setAssignmentForm((current) => ({
        ...current,
        subjectId: current.subjectId || subjectsData[0]?.id || '',
        groupId: current.groupId || groupsData[0]?.id || '',
        teacherUserId: current.teacherUserId || firstTeacher,
      }))
      setNotificationForm((current) => ({ ...current, recipientUserId: current.recipientUserId || firstUser }))
      setSettingForm((current) => ({ ...current, userId: current.userId || firstUser }))
      setDocumentForm((current) => ({ ...current, documentId: current.documentId || documentsData[0]?.id || '' }))
    } catch {
      setError('Не удалось загрузить административные данные.')
    } finally {
      setLoading(false)
    }
  }

  async function runAction(successMessage: string, action: () => Promise<unknown>) {
    try {
      setSubmitting(true)
      setError('')
      setMessage('')
      await action()
      setMessage(successMessage)
      await loadData()
    } catch (actionError) {
      setError(
        isConflictStatus(actionError)
          ? 'Операция заблокирована связями в базе. Проверьте зависимые записи.'
          : 'Не удалось выполнить действие.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  function changeSection(section: AdminSection) {
    setActiveSection(section)
    setSearch('')
  }

  function updateUserRole(value: string) {
    const option = getRoleOptions(roles).find((item) => item.value === value)
    setUserForm((current) => ({ ...current, roleCodes: option?.roleCodes ?? [] }))
  }

  function startCreateUser() {
    setEditingUserId(null)
    setSelectedUserId('')
    setUserForm(emptyUserForm)
    setPeopleEditorTab('account')
  }

  function startEditUser(user: ApiUser) {
    setEditingUserId(user.id)
    setSelectedUserId(user.id)
    setUserForm(toUserForm(user))
    setProfileForm({
      groupId: user.studentProfile?.group?.id ?? groups[0]?.id ?? '',
      recordBookNumber: user.studentProfile?.recordBookNumber ?? '',
    })
    setPeopleEditorTab('account')
  }

  async function saveUser() {
    if (!isAllowedRoleCombination(userForm.roleCodes)) {
      setError('Выберите одну роль или вариант «Преподаватель + Куратор».')
      return
    }

    const payload = {
      email: userForm.email.trim(),
      password: userForm.password || undefined,
      lastName: userForm.lastName.trim(),
      firstName: userForm.firstName.trim(),
      middleName: userForm.middleName.trim() || undefined,
      phone: userForm.phone.trim() || undefined,
      roleCodes: userForm.roleCodes,
    }

    await runAction(editingUserId ? 'Пользователь обновлен.' : 'Пользователь создан.', async () => {
      if (editingUserId) {
        await apiClient.updateUser(editingUserId, payload)
      } else {
        await apiClient.createUser({ ...payload, password: userForm.password || 'password123' })
      }
      setEditingUserId(null)
      setUserForm(emptyUserForm)
    })
  }

  function startCreateDirection() {
    setEditingDirectionId(null)
    setSelectedDirectionId('')
    setDirectionName('')
  }

  function startEditDirection(direction: ApiDepartment) {
    setEditingDirectionId(direction.id)
    setSelectedDirectionId(direction.id)
    setDirectionName(direction.name)
  }

  function startCreateGroup() {
    setEditingGroupId(null)
    setSelectedGroupId('')
    setGroupForm({ name: '', course: '1', departmentId: directions[0]?.id ?? '', curatorUserId: curatorUsers[0]?.id ?? '' })
  }

  function startEditGroup(group: ApiGroupFull) {
    setEditingGroupId(group.id)
    setSelectedGroupId(group.id)
    setGroupForm({
      name: group.name,
      course: String(group.course ?? 1),
      departmentId: group.department?.id ?? '',
      curatorUserId: group.curator?.id ?? '',
    })
  }

  function startCreateSubject() {
    setEditingSubjectId(null)
    setSelectedSubjectId('')
    setSubjectForm({ name: '', departmentId: directions[0]?.id ?? '' })
  }

  function startEditSubject(subject: ApiSubjectFull) {
    setEditingSubjectId(subject.id)
    setSelectedSubjectId(subject.id)
    setSubjectForm({
      name: subject.name,
      departmentId: subject.department?.id ?? '',
    })
  }

  function startCreateAssignment() {
    setEditingAssignmentId(null)
    setSelectedAssignmentId('')
    setAssignmentForm({
      subjectId: subjects[0]?.id ?? '',
      groupId: groups[0]?.id ?? '',
      teacherUserId: teacherUsers[0]?.id ?? '',
      lessonType: 'LECTURE',
      isActive: true,
    })
  }

  function startEditAssignment(assignment: ApiTeachingAssignment) {
    setEditingAssignmentId(assignment.id)
    setSelectedAssignmentId(assignment.id)
    setAssignmentForm({
      subjectId: assignment.subject.id,
      groupId: assignment.group.id,
      teacherUserId: assignment.teacher.id,
      lessonType: assignment.lessonType,
      isActive: assignment.isActive,
    })
  }

  function selectDocument(document: ApiMedicalDocument) {
    setSelectedDocumentId(document.id)
    setDocumentForm({ documentId: document.id, status: document.status, comment: '' })
  }

  const visibleUsers = filteredUsers.slice(0, VISIBLE_LIMIT)
  const visibleDirections = filteredDirections.slice(0, VISIBLE_LIMIT)
  const visibleGroups = filteredGroups.slice(0, VISIBLE_LIMIT)
  const visibleSubjects = filteredSubjects.slice(0, VISIBLE_LIMIT)
  const visibleAssignments = filteredAssignments.slice(0, VISIBLE_LIMIT)
  const visibleDocuments = filteredDocuments.slice(0, VISIBLE_LIMIT)
  const visibleNotifications = filteredNotifications.slice(0, VISIBLE_LIMIT)

  if (!isAdmin) {
    return (
      <section className="screen">
        <div className="panel empty-state">Раздел администрирования доступен только администратору.</div>
      </section>
    )
  }

  return (
    <section className="screen admin-workspace">
      {error && <div className="inline-alert error">{error}</div>}
      {message && <div className="inline-alert success">{message}</div>}

      <section className="panel admin-command-panel">
        <div className="panel-head">
          <div>
            <h3>Администрирование</h3>
            <p className="panel-subtitle">Выберите область, найдите запись, затем откройте действие в правой панели.</p>
          </div>
          <button className="ghost-button" disabled={loading} onClick={() => void loadData()}>
            Обновить
          </button>
        </div>

        <div className="admin-module-grid">
          {ADMIN_SECTIONS.map((section) => (
            <button
              key={section.id}
              className={activeSection === section.id ? 'admin-module active' : 'admin-module'}
              onClick={() => changeSection(section.id)}
            >
              <strong>{section.label}</strong>
              <span>{section.hint}</span>
            </button>
          ))}
        </div>
      </section>

      {activeSection === 'overview' && (
        <>
          <div className="summary-row admin-summary-row">
            <div className="summary-card">
              <span>Пользователи</span>
              <strong>{users.length}</strong>
            </div>
            <div className="summary-card">
              <span>Группы</span>
              <strong>{groups.length}</strong>
            </div>
            <div className="summary-card">
              <span>Дисциплины</span>
              <strong>{subjects.length}</strong>
            </div>
            <div className={pendingDocuments.length > 0 ? 'summary-card warning-card' : 'summary-card'}>
              <span>Справки на проверке</span>
              <strong>{pendingDocuments.length}</strong>
            </div>
          </div>

          <div className="content-grid admin-overview-grid">
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h3>Задачи администратора</h3>
                  <p className="panel-subtitle">Переходите только туда, где есть незакрытые вопросы.</p>
                </div>
              </div>
              <div className="stack-list">
                {structureIssues.map((issue) => (
                  <button key={issue.label} className="admin-task-row" onClick={() => changeSection(issue.section)}>
                    <span>
                      <strong>{issue.label}</strong>
                      <small>{issue.count > 0 ? 'Нужно проверить' : 'Все спокойно'}</small>
                    </span>
                    <b className={issue.count > 0 ? 'tag warning' : 'tag success'}>{issue.count}</b>
                  </button>
                ))}
              </div>
            </section>

            <section className="panel">
              <div className="panel-head">
                <div>
                  <h3>Роли</h3>
                  <p className="panel-subtitle">Роли создаются на backend, здесь только распределение пользователей.</p>
                </div>
              </div>
              <div className="stack-list">
                {roles.map((role) => (
                  <div key={role.id} className="list-row">
                    <div>
                      <strong>{roleDisplayName(role)}</strong>
                      <div className="meta">{role.code}</div>
                    </div>
                    <span className="tag neutral">{roleCounts[role.code] || 0}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}

      {activeSection === 'people' && (
        <div className="admin-split-layout">
          <section className="panel admin-list-panel">
            <div className="admin-list-head">
              <div>
                <h3>Пользователи</h3>
                <p className="panel-subtitle">Сначала найдите человека. Формы появятся справа.</p>
              </div>
              <button className="primary-button" onClick={startCreateUser}>
                Создать
              </button>
            </div>

            <div className="admin-toolbar">
              <input placeholder="Поиск по ФИО, email, роли" value={search} onChange={(event) => setSearch(event.target.value)} />
              <div className="admin-segment">
                <button className={peopleMode === 'all' ? 'active' : ''} onClick={() => setPeopleMode('all')}>
                  Все
                </button>
                {roles.map((role) => (
                  <button
                    key={role.id}
                    className={peopleMode === role.code ? 'active' : ''}
                    onClick={() => setPeopleMode(role.code as PeopleMode)}
                  >
                    {roleDisplayName(role)}
                  </button>
                ))}
                <button
                  className={peopleMode === 'withoutRole' ? 'active' : ''}
                  onClick={() => setPeopleMode('withoutRole')}
                >
                  Без роли
                </button>
              </div>
            </div>

            <div className="admin-list-meta">
              Показано {visibleUsers.length} из {filteredUsers.length}
            </div>

            <div className="admin-record-list">
              {visibleUsers.map((user) => (
                <button
                  key={user.id}
                  className={selectedUserId === user.id ? 'admin-record active' : 'admin-record'}
                  onClick={() => startEditUser(user)}
                >
                  <span>
                    <strong>{formatPersonName(user)}</strong>
                    <small>{user.email}</small>
                  </span>
                  <em>{roleNames(user)}</em>
                </button>
              ))}
            </div>
          </section>

          <aside className="panel admin-detail-panel">
            <div className="panel-head">
              <div>
                <h3>{editingUserId ? 'Карточка пользователя' : 'Новый пользователь'}</h3>
                <p className="panel-subtitle">
                  {selectedUser ? `${roleNames(selectedUser)} · ${selectedUser.status ?? 'ACTIVE'}` : 'Заполните обязательные поля'}
                </p>
              </div>
            </div>

            <div className="admin-detail-tabs">
              <button className={peopleEditorTab === 'account' ? 'active' : ''} onClick={() => setPeopleEditorTab('account')}>
                Аккаунт
              </button>
              <button className={peopleEditorTab === 'roles' ? 'active' : ''} onClick={() => setPeopleEditorTab('roles')}>
                Роли
              </button>
              <button
                className={peopleEditorTab === 'studentProfile' ? 'active' : ''}
                onClick={() => setPeopleEditorTab('studentProfile')}
              >
                Студент
              </button>
              <button
                className={peopleEditorTab === 'parentLink' ? 'active' : ''}
                onClick={() => setPeopleEditorTab('parentLink')}
              >
                Родитель
              </button>
            </div>

            {peopleEditorTab === 'account' && (
              <div className="form-grid">
              <label className="field">
                <span>Фамилия</span>
                <input value={userForm.lastName} onChange={(event) => setUserForm({ ...userForm, lastName: event.target.value })} />
              </label>
              <label className="field">
                <span>Имя</span>
                <input value={userForm.firstName} onChange={(event) => setUserForm({ ...userForm, firstName: event.target.value })} />
              </label>
              <label className="field">
                <span>Отчество</span>
                <input value={userForm.middleName} onChange={(event) => setUserForm({ ...userForm, middleName: event.target.value })} />
              </label>
              <label className="field">
                <span>Email</span>
                <input value={userForm.email} onChange={(event) => setUserForm({ ...userForm, email: event.target.value })} />
              </label>
              <label className="field">
                <span>Телефон</span>
                <input value={userForm.phone} onChange={(event) => setUserForm({ ...userForm, phone: event.target.value })} />
              </label>
              <label className="field">
                <span>{editingUserId ? 'Новый пароль' : 'Пароль'}</span>
                <input
                  value={userForm.password}
                  placeholder={editingUserId ? 'Не менять' : 'password123'}
                  onChange={(event) => setUserForm({ ...userForm, password: event.target.value })}
                />
              </label>
              </div>
            )}

            {peopleEditorTab === 'roles' && (
              <label className="field">
                <span>Роль</span>
                <select
                  className="inline-select"
                  value={getRoleValue(userForm.roleCodes)}
                  onChange={(event) => updateUserRole(event.target.value)}
                >
                  <option value="">Выберите роль</option>
                  {getRoleOptions(roles).map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="admin-button-row">
              <button className="primary-button" disabled={submitting} onClick={() => void saveUser()}>
                Сохранить
              </button>
              {editingUserId && (
                <button
                  className="ghost-button danger-button"
                  disabled={submitting}
                  onClick={() => void runAction('Пользователь отключен.', () => apiClient.deleteUser(editingUserId))}
                >
                  Отключить
                </button>
              )}
            </div>

            {peopleEditorTab === 'studentProfile' && (
              <div className="admin-detail-block">
                <h4>Студенческий профиль</h4>
                {!selectedUser ? (
                  <div className="empty-state">Сначала сохраните пользователя, затем привяжите студенческий профиль.</div>
                ) : !userForm.roleCodes.includes('student') ? (
                  <div className="empty-state">Добавьте пользователю роль «Студент», чтобы настроить группу и зачетку.</div>
                ) : (
                  <>
                <div className="form-grid">
                  <label className="field">
                    <span>Группа</span>
                    <select
                      className="inline-select"
                      value={profileForm.groupId}
                      onChange={(event) => setProfileForm({ ...profileForm, groupId: event.target.value })}
                    >
                      {groups.map((group) => (
                        <option key={group.id} value={group.id}>
                          {group.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Номер зачетки</span>
                    <input
                      value={profileForm.recordBookNumber}
                      onChange={(event) => setProfileForm({ ...profileForm, recordBookNumber: event.target.value })}
                    />
                  </label>
                </div>
                <div className="admin-button-row">
                  <button
                    className="ghost-button"
                    disabled={submitting || !profileForm.groupId}
                    onClick={() =>
                      void runAction('Профиль студента сохранен.', () =>
                        apiClient.upsertStudentProfile(selectedUser.id, {
                          groupId: profileForm.groupId,
                          recordBookNumber: profileForm.recordBookNumber || undefined,
                        }),
                      )
                    }
                  >
                    Сохранить профиль
                  </button>
                  <button
                    className="ghost-button danger-button"
                    disabled={submitting || !selectedUser.studentProfile}
                    onClick={() => void runAction('Профиль студента удален.', () => apiClient.deleteStudentProfile(selectedUser.id))}
                  >
                    Удалить профиль
                  </button>
                </div>
                  </>
                )}
              </div>
            )}

            {peopleEditorTab === 'parentLink' && (
              <div className="admin-detail-block">
                <h4>Связь родителя и студента</h4>
                {!userForm.roleCodes.includes('parent') && (
                  <div className="inline-alert warning">Добавьте пользователю роль «Родитель», если эта связь относится к выбранной карточке.</div>
                )}
                <div className="form-grid">
                  <label className="field">
                    <span>Студент</span>
                    <select
                      className="inline-select"
                      value={parentForm.studentUserId}
                      onChange={(event) => setParentForm({ ...parentForm, studentUserId: event.target.value })}
                    >
                      {studentUsers.map((user) => (
                        <option key={user.id} value={user.id}>
                          {formatPersonName(user)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Родитель</span>
                    <select
                      className="inline-select"
                      value={parentForm.parentUserId}
                      onChange={(event) => setParentForm({ ...parentForm, parentUserId: event.target.value })}
                    >
                      {parentUsers.map((user) => (
                        <option key={user.id} value={user.id}>
                          {formatPersonName(user)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field field-span-2">
                    <span>Тип связи</span>
                    <select
                      className="inline-select"
                      value={parentForm.relationship}
                      onChange={(event) =>
                        setParentForm({ ...parentForm, relationship: event.target.value as ApiParentLink['relationship'] })
                      }
                    >
                      {RELATIONSHIP_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <button
                  className="ghost-button"
                  disabled={submitting || !parentForm.studentUserId || !parentForm.parentUserId}
                  onClick={() => void runAction('Связь сохранена.', () => apiClient.createParentLink(parentForm))}
                >
                  Сохранить связь
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {activeSection === 'structure' && (
        <div className="admin-split-layout">
          <section className="panel admin-list-panel">
            <div className="admin-list-head">
              <div>
                <h3>Учебная структура</h3>
                <p className="panel-subtitle">Выберите тип сущности, затем запись.</p>
              </div>
              <button
                className="primary-button"
                onClick={
                  structureMode === 'directions'
                    ? startCreateDirection
                    : structureMode === 'groups'
                      ? startCreateGroup
                      : startCreateSubject
                }
              >
                Создать
              </button>
            </div>

            <div className="admin-toolbar">
              <input placeholder="Поиск" value={search} onChange={(event) => setSearch(event.target.value)} />
              <div className="admin-segment">
                <button className={structureMode === 'directions' ? 'active' : ''} onClick={() => setStructureMode('directions')}>
                  Направления
                </button>
                <button className={structureMode === 'groups' ? 'active' : ''} onClick={() => setStructureMode('groups')}>
                  Группы
                </button>
                <button className={structureMode === 'subjects' ? 'active' : ''} onClick={() => setStructureMode('subjects')}>
                  Дисциплины
                </button>
              </div>
            </div>

            <div className="admin-record-list">
              {structureMode === 'directions' &&
                visibleDirections.map((direction) => (
                  <button
                    key={direction.id}
                    className={selectedDirectionId === direction.id ? 'admin-record active' : 'admin-record'}
                    onClick={() => startEditDirection(direction)}
                  >
                    <span>
                      <strong>{direction.name}</strong>
                      <small>Групп: {groups.filter((group) => group.department?.id === direction.id).length}</small>
                    </span>
                  </button>
                ))}

              {structureMode === 'groups' &&
                visibleGroups.map((group) => (
                  <button
                    key={group.id}
                    className={selectedGroupId === group.id ? 'admin-record active' : 'admin-record'}
                    onClick={() => startEditGroup(group)}
                  >
                    <span>
                      <strong>{group.name}</strong>
                      <small>{group.department?.name ?? 'Без направления'}</small>
                    </span>
                    <em>{group.studentProfiles.length} студ.</em>
                  </button>
                ))}

              {structureMode === 'subjects' &&
                visibleSubjects.map((subject) => (
                  <button
                    key={subject.id}
                    className={selectedSubjectId === subject.id ? 'admin-record active' : 'admin-record'}
                    onClick={() => startEditSubject(subject)}
                  >
                    <span>
                      <strong>{subject.name}</strong>
                      <small>{subject.department?.name ?? 'Без направления'}</small>
                    </span>
                    <em>{subject.teachingAssignments?.filter((assignment) => assignment.isActive).length ?? 0} назн.</em>
                  </button>
                ))}
            </div>
          </section>

          <aside className="panel admin-detail-panel">
            {structureMode === 'directions' && (
              <>
                <div className="panel-head">
                  <div>
                    <h3>{editingDirectionId ? 'Направление' : 'Новое направление'}</h3>
                    <p className="panel-subtitle">{selectedDirection?.name ?? 'Направления группируют группы и дисциплины.'}</p>
                  </div>
                </div>
                <label className="field">
                  <span>Название</span>
                  <input value={directionName} onChange={(event) => setDirectionName(event.target.value)} />
                </label>
                <div className="admin-button-row">
                  <button
                    className="primary-button"
                    disabled={submitting || !directionName.trim()}
                    onClick={() =>
                      void runAction(editingDirectionId ? 'Направление обновлено.' : 'Направление создано.', async () => {
                        if (editingDirectionId) {
                          await apiClient.updateDepartment(editingDirectionId, { name: directionName.trim() })
                        } else {
                          await apiClient.createDepartment({ name: directionName.trim() })
                        }
                        startCreateDirection()
                      })
                    }
                  >
                    Сохранить
                  </button>
                  {editingDirectionId && (
                    <button
                      className="ghost-button danger-button"
                      disabled={submitting}
                      onClick={() => void runAction('Направление удалено.', () => apiClient.deleteDepartment(editingDirectionId))}
                    >
                      Удалить
                    </button>
                  )}
                </div>
              </>
            )}

            {structureMode === 'groups' && (
              <>
                <div className="panel-head">
                  <div>
                    <h3>{editingGroupId ? 'Группа' : 'Новая группа'}</h3>
                    <p className="panel-subtitle">{selectedGroup?.curator ? `Куратор: ${formatPersonName(selectedGroup.curator)}` : 'Назначьте направление и куратора.'}</p>
                  </div>
                </div>
                <div className="form-grid">
                  <label className="field">
                    <span>Название</span>
                    <input value={groupForm.name} onChange={(event) => setGroupForm({ ...groupForm, name: event.target.value })} />
                  </label>
                  <label className="field">
                    <span>Курс</span>
                    <input
                      type="number"
                      min="1"
                      max="6"
                      value={groupForm.course}
                      onChange={(event) => setGroupForm({ ...groupForm, course: event.target.value })}
                    />
                  </label>
                  <label className="field">
                    <span>Направление</span>
                    <select
                      className="inline-select"
                      value={groupForm.departmentId}
                      onChange={(event) => setGroupForm({ ...groupForm, departmentId: event.target.value })}
                    >
                      <option value="">Без направления</option>
                      {directions.map((direction) => (
                        <option key={direction.id} value={direction.id}>
                          {direction.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Куратор</span>
                    <select
                      className="inline-select"
                      value={groupForm.curatorUserId}
                      onChange={(event) => setGroupForm({ ...groupForm, curatorUserId: event.target.value })}
                    >
                      <option value="">Без куратора</option>
                      {curatorUsers.map((user) => (
                        <option key={user.id} value={user.id}>
                          {formatPersonName(user)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="admin-button-row">
                  <button
                    className="primary-button"
                    disabled={submitting || !groupForm.name.trim()}
                    onClick={() =>
                      void runAction(editingGroupId ? 'Группа обновлена.' : 'Группа создана.', async () => {
                        const payload = {
                          name: groupForm.name.trim(),
                          course: Number(groupForm.course),
                          departmentId: groupForm.departmentId,
                          curatorUserId: groupForm.curatorUserId,
                        }
                        if (editingGroupId) {
                          await apiClient.updateGroup(editingGroupId, payload)
                        } else {
                          await apiClient.createGroup(payload)
                        }
                        startCreateGroup()
                      })
                    }
                  >
                    Сохранить
                  </button>
                  {editingGroupId && (
                    <button
                      className="ghost-button danger-button"
                      disabled={submitting}
                      onClick={() => void runAction('Группа удалена.', () => apiClient.deleteGroup(editingGroupId))}
                    >
                      Удалить
                    </button>
                  )}
                </div>
              </>
            )}

            {structureMode === 'subjects' && (
              <>
                <div className="panel-head">
                  <div>
                    <h3>{editingSubjectId ? 'Дисциплина' : 'Новая дисциплина'}</h3>
                    <p className="panel-subtitle">Назначение преподавателя на группу задается в разделе “Назначения”.</p>
                  </div>
                </div>
                <div className="form-grid">
                  <label className="field field-span-2">
                    <span>Название</span>
                    <input value={subjectForm.name} onChange={(event) => setSubjectForm({ ...subjectForm, name: event.target.value })} />
                  </label>
                  <label className="field">
                    <span>Направление</span>
                    <select
                      className="inline-select"
                      value={subjectForm.departmentId}
                      onChange={(event) => setSubjectForm({ ...subjectForm, departmentId: event.target.value })}
                    >
                      <option value="">Без направления</option>
                      {directions.map((direction) => (
                        <option key={direction.id} value={direction.id}>
                          {direction.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="admin-button-row">
                  <button
                    className="primary-button"
                    disabled={submitting || !subjectForm.name.trim()}
                    onClick={() =>
                      void runAction(editingSubjectId ? 'Дисциплина обновлена.' : 'Дисциплина создана.', async () => {
                        const payload = {
                          name: subjectForm.name.trim(),
                          departmentId: subjectForm.departmentId,
                        }
                        if (editingSubjectId) {
                          await apiClient.updateSubject(editingSubjectId, payload)
                        } else {
                          await apiClient.createSubject(payload)
                        }
                        startCreateSubject()
                      })
                    }
                  >
                    Сохранить
                  </button>
                  {editingSubjectId && (
                    <button
                      className="ghost-button danger-button"
                      disabled={submitting}
                      onClick={() => void runAction('Дисциплина удалена.', () => apiClient.deleteSubject(editingSubjectId))}
                    >
                      Удалить
                    </button>
                  )}
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {activeSection === 'assignments' && (
        <div className="admin-split-layout">
          <section className="panel admin-list-panel">
            <div className="admin-list-head">
              <div>
                <h3>Назначения</h3>
                <p className="panel-subtitle">Поиск по дисциплине, группе, преподавателю или типу занятия.</p>
              </div>
              <button className="primary-button" onClick={startCreateAssignment}>
                Создать
              </button>
            </div>
            <div className="admin-toolbar">
              <input placeholder="Поиск" value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>
            <div className="admin-list-meta">
              Показано {visibleAssignments.length} из {filteredAssignments.length}
            </div>
            <div className="admin-record-list">
              {visibleAssignments.map((assignment) => {
                const sessionCount = sessions.filter((session) => session.teachingAssignment?.id === assignment.id).length
                return (
                  <button
                    key={assignment.id}
                    className={selectedAssignmentId === assignment.id ? 'admin-record active' : 'admin-record'}
                    onClick={() => startEditAssignment(assignment)}
                  >
                    <span>
                      <strong>{assignment.subject.name}</strong>
                      <small>
                        {assignment.group.name} · {getLessonTypeLabel(assignment.lessonType)} · {formatPersonName(assignment.teacher)}
                      </small>
                    </span>
                    <em>{sessionCount} зан.</em>
                  </button>
                )
              })}
            </div>
          </section>

          <aside className="panel admin-detail-panel">
            <div className="panel-head">
              <div>
                <h3>{editingAssignmentId ? 'Назначение' : 'Новое назначение'}</h3>
                <p className="panel-subtitle">Меняйте активность без удаления истории журнала.</p>
              </div>
            </div>
            <div className="form-grid">
              <label className="field">
                <span>Дисциплина</span>
                <select
                  className="inline-select"
                  value={assignmentForm.subjectId}
                  onChange={(event) => {
                    setAssignmentForm({
                      ...assignmentForm,
                      subjectId: event.target.value,
                      groupId: '',
                    })
                  }}
                >
                  {subjects.map((subject) => (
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
                  value={assignmentForm.groupId}
                  onChange={(event) => setAssignmentForm({ ...assignmentForm, groupId: event.target.value })}
                >
                  {availableAssignmentGroups.length === 0 && <option value="">Нет групп для выбранной дисциплины</option>}
                  {availableAssignmentGroups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}{group.department?.name ? ` · ${group.department.name}` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Тип занятия</span>
                <select
                  className="inline-select"
                  value={assignmentForm.lessonType}
                  onChange={(event) => setAssignmentForm({ ...assignmentForm, lessonType: event.target.value as ApiLessonType })}
                >
                  {LESSON_TYPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Преподаватель</span>
                <select
                  className="inline-select"
                  value={assignmentForm.teacherUserId}
                  onChange={(event) => setAssignmentForm({ ...assignmentForm, teacherUserId: event.target.value })}
                >
                  {teacherUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {formatPersonName(user)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {editingAssignmentId && (
              <label className="admin-check admin-toggle">
                <input
                  type="checkbox"
                  checked={assignmentForm.isActive}
                  onChange={(event) => setAssignmentForm({ ...assignmentForm, isActive: event.target.checked })}
                />
                <span>Активно</span>
              </label>
            )}
            <div className="admin-button-row">
              <button
                className="primary-button"
                disabled={submitting || !assignmentForm.subjectId || !assignmentForm.groupId || !assignmentForm.teacherUserId}
                onClick={() =>
                  void runAction(editingAssignmentId ? 'Назначение обновлено.' : 'Назначение создано.', async () => {
                    if (editingAssignmentId) {
                      await apiClient.updateTeachingAssignment(editingAssignmentId, assignmentForm)
                    } else {
                      await apiClient.createTeachingAssignment(assignmentForm)
                    }
                    startCreateAssignment()
                  })
                }
              >
                Сохранить
              </button>
              {editingAssignmentId && selectedAssignment?.isActive && (
                <button
                  className="ghost-button danger-button"
                  disabled={submitting}
                  onClick={() => void runAction('Назначение отключено.', () => apiClient.deleteTeachingAssignment(editingAssignmentId))}
                >
                  Отключить
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {activeSection === 'documents' && (
        <div className="admin-split-layout">
          <section className="panel admin-list-panel">
            <div className="admin-list-head">
              <div>
                <h3>Справки</h3>
                <p className="panel-subtitle">Открывайте только документ, который нужно проверить.</p>
              </div>
            </div>
            <div className="admin-toolbar">
              <input placeholder="Поиск по студенту или файлу" value={search} onChange={(event) => setSearch(event.target.value)} />
              <select value={documentStatusFilter} onChange={(event) => setDocumentStatusFilter(event.target.value)}>
                <option value="">Все статусы</option>
                <option value="PENDING">На проверке</option>
                <option value="APPROVED">Принятые</option>
                <option value="REJECTED">Отклоненные</option>
              </select>
            </div>
            <div className="admin-list-meta">
              Показано {visibleDocuments.length} из {filteredDocuments.length}
            </div>
            <div className="admin-record-list">
              {visibleDocuments.map((document) => (
                <button
                  key={document.id}
                  className={selectedDocumentId === document.id ? 'admin-record active' : 'admin-record'}
                  onClick={() => selectDocument(document)}
                >
                  <span>
                    <strong>{formatPersonName(document.student)}</strong>
                    <small>{document.fileName}</small>
                  </span>
                  <em>{document.status}</em>
                </button>
              ))}
            </div>
          </section>

          <aside className="panel admin-detail-panel">
            <div className="panel-head">
              <div>
                <h3>Проверка справки</h3>
                <p className="panel-subtitle">
                  {selectedDocument ? `${selectedDocument.fileName} · ${formatPersonName(selectedDocument.student)}` : 'Выберите справку слева'}
                </p>
              </div>
            </div>
            {selectedDocument ? (
              <>
                <div className="admin-detail-block">
                  <strong>Комментарий студента</strong>
                  <p>{selectedDocument.studentComment ?? 'Не указан'}</p>
                </div>
                <div className="form-grid">
                  <label className="field field-span-2">
                    <span>Решение</span>
                    <select
                      className="inline-select"
                      value={documentForm.status}
                      onChange={(event) => setDocumentForm({ ...documentForm, status: event.target.value })}
                    >
                      <option value="APPROVED">Принять</option>
                      <option value="REJECTED">Отклонить</option>
                      <option value="PENDING">Вернуть на проверку</option>
                    </select>
                  </label>
                  <label className="field field-span-2">
                    <span>Комментарий</span>
                    <textarea
                      value={documentForm.comment}
                      onChange={(event) => setDocumentForm({ ...documentForm, comment: event.target.value })}
                    />
                  </label>
                </div>
                <button
                  className="primary-button"
                  disabled={submitting || !currentUser}
                  onClick={() =>
                    void runAction('Решение по справке сохранено.', () =>
                      apiClient.reviewMedicalDocument(selectedDocument.id, {
                        reviewedBy: currentUser?.id ?? '',
                        status: documentForm.status as 'PENDING' | 'APPROVED' | 'REJECTED',
                        comment: documentForm.comment || undefined,
                      }),
                    )
                  }
                >
                  Сохранить решение
                </button>
              </>
            ) : (
              <div className="empty-state">Список слева ограничен поиском и статусом.</div>
            )}
          </aside>
        </div>
      )}

      {activeSection === 'messages' && (
        <div className="admin-split-layout">
          <section className="panel admin-list-panel">
            <div className="admin-list-head">
              <div>
                <h3>Уведомления</h3>
                <p className="panel-subtitle">Непрочитанных: {unreadNotifications.length}</p>
              </div>
            </div>
            <div className="admin-toolbar">
              <input placeholder="Поиск по уведомлениям" value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>
            <div className="admin-record-list">
              {visibleNotifications.map((notification) => (
                <div key={notification.id} className="admin-record static">
                  <span>
                    <strong>{notification.title}</strong>
                    <small>
                      {formatPersonName(notification.recipient)} · {notification.type} · {notification.isRead ? 'прочитано' : 'новое'}
                    </small>
                  </span>
                  <div className="table-actions">
                    {!notification.isRead && (
                      <button
                        className="ghost-button"
                        disabled={submitting}
                        onClick={() =>
                          void runAction('Уведомление отмечено прочитанным.', () =>
                            apiClient.updateNotification(notification.id, { isRead: true }),
                          )
                        }
                      >
                        Прочитано
                      </button>
                    )}
                    <button
                      className="ghost-button danger-button"
                      disabled={submitting}
                      onClick={() => void runAction('Уведомление удалено.', () => apiClient.deleteNotification(notification.id))}
                    >
                      Удалить
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <aside className="panel admin-detail-panel">
            <div className="panel-head">
              <div>
                <h3>Новое уведомление</h3>
                <p className="panel-subtitle">Настройки каналов ниже применяются отдельно.</p>
              </div>
            </div>
            <div className="form-grid">
              <label className="field">
                <span>Получатель</span>
                <select
                  className="inline-select"
                  value={notificationForm.recipientUserId}
                  onChange={(event) => setNotificationForm({ ...notificationForm, recipientUserId: event.target.value })}
                >
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {formatPersonName(user)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Тип</span>
                <input
                  value={notificationForm.type}
                  onChange={(event) => setNotificationForm({ ...notificationForm, type: event.target.value })}
                />
              </label>
              <label className="field field-span-2">
                <span>Заголовок</span>
                <input
                  value={notificationForm.title}
                  onChange={(event) => setNotificationForm({ ...notificationForm, title: event.target.value })}
                />
              </label>
              <label className="field field-span-2">
                <span>Сообщение</span>
                <textarea
                  value={notificationForm.message}
                  onChange={(event) => setNotificationForm({ ...notificationForm, message: event.target.value })}
                />
              </label>
            </div>
            <div className="admin-check-grid">
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={notificationForm.channelSystem}
                  onChange={(event) => setNotificationForm({ ...notificationForm, channelSystem: event.target.checked })}
                />
                <span>Система</span>
              </label>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={notificationForm.channelEmail}
                  onChange={(event) => setNotificationForm({ ...notificationForm, channelEmail: event.target.checked })}
                />
                <span>Email</span>
              </label>
            </div>
            <button
              className="primary-button"
              disabled={submitting || !notificationForm.recipientUserId || !notificationForm.title || !notificationForm.message}
              onClick={() => void runAction('Уведомление создано.', () => apiClient.createNotification(notificationForm))}
            >
              Отправить
            </button>

            <div className="admin-detail-block">
              <h4>Настройки пользователя</h4>
              <div className="form-grid">
                <label className="field">
                  <span>Пользователь</span>
                  <select
                    className="inline-select"
                    value={settingForm.userId}
                    onChange={(event) => setSettingForm({ ...settingForm, userId: event.target.value })}
                  >
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {formatPersonName(user)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Событие</span>
                  <select
                    className="inline-select"
                    value={settingForm.eventType}
                    onChange={(event) => setSettingForm({ ...settingForm, eventType: event.target.value })}
                  >
                    {EVENT_TYPES.map((eventType) => (
                      <option key={eventType} value={eventType}>
                        {eventType}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="admin-check-grid">
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={settingForm.systemEnabled}
                    onChange={(event) => setSettingForm({ ...settingForm, systemEnabled: event.target.checked })}
                  />
                  <span>Система</span>
                </label>
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={settingForm.emailEnabled}
                    onChange={(event) => setSettingForm({ ...settingForm, emailEnabled: event.target.checked })}
                  />
                  <span>Email</span>
                </label>
              </div>
              <button
                className="ghost-button"
                disabled={submitting || !settingForm.userId}
                onClick={() => void runAction('Настройка сохранена.', () => apiClient.upsertNotificationSetting(settingForm))}
              >
                Сохранить настройку
              </button>
            </div>
          </aside>
        </div>
      )}

      {activeSection === 'audit' && (
        <section className="panel admin-table-panel">
          <div className="panel-head">
            <div>
              <h3>Audit log</h3>
              <p className="panel-subtitle">Последние 200 событий. Для больших данных используйте фильтр.</p>
            </div>
            <div className="admin-filter-row">
              <input
                placeholder="entityType"
                value={auditFilter.entityType}
                onChange={(event) => setAuditFilter({ ...auditFilter, entityType: event.target.value })}
              />
              <input
                placeholder="action"
                value={auditFilter.action}
                onChange={(event) => setAuditFilter({ ...auditFilter, action: event.target.value })}
              />
              <button
                className="ghost-button"
                disabled={submitting}
                onClick={() => {
                  void (async () => {
                    try {
                      setSubmitting(true)
                      setError('')
                      setMessage('')
                      const data = await apiClient.listAuditLogs({
                        entityType: auditFilter.entityType || undefined,
                        action: auditFilter.action || undefined,
                      })
                      setAuditLogs(data.items)
                      setMessage('Аудит обновлен.')
                    } catch {
                      setError('Не удалось загрузить аудит.')
                    } finally {
                      setSubmitting(false)
                    }
                  })()
                }}
              >
                Найти
              </button>
            </div>
          </div>

          <table className="table admin-table admin-action-table">
            <thead>
              <tr>
                <th>Дата</th>
                <th>Пользователь</th>
                <th>Сущность</th>
                <th>Действие</th>
                <th>ID</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td>{new Date(log.createdAt).toLocaleString('ru-RU')}</td>
                  <td>{log.user ? formatPersonName(log.user) : 'Система'}</td>
                  <td>{log.entityType}</td>
                  <td>{log.action}</td>
                  <td className="muted-cell">{log.entityId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </section>
  )
}
