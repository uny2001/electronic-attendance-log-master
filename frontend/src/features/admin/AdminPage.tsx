import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../../api/client'
import type { ApiAuthUser } from '../../types'
import { AdminAuditPage } from './audit/AdminAuditPage'
import { AdminAssignmentsPage } from './assignments/AdminAssignmentsPage'
import { AdminDocumentsPage } from './documents/AdminDocumentsPage'
import { AdminNotificationsPage } from './notifications/AdminNotificationsPage'
import { AdminStructurePage } from './structure/AdminStructurePage'
import { AdminStudentsPage } from './students/AdminStudentsPage'
import { AdminUsersPage } from './users/AdminUsersPage'
import './AdminPage.css'

type AdminPageProps = {
  currentUser: ApiAuthUser | null
}

type AdminSection =
  | 'overview'
  | 'users'
  | 'students'
  | 'structure'
  | 'archive'
  | 'assignments'
  | 'documents'
  | 'messages'
  | 'audit'

type OverviewState = {
  users: number
  activeGroups: number
  subjects: number
  activeAssignments: number
  pendingDocuments: number
  unreadNotifications: number
  auditEvents: number
  departments: number
}

type AttentionItem = {
  title: string
  value: number
  tone: 'danger' | 'warning' | 'neutral'
  description: string
}

const emptyOverview: OverviewState = {
  users: 0,
  activeGroups: 0,
  subjects: 0,
  activeAssignments: 0,
  pendingDocuments: 0,
  unreadNotifications: 0,
  auditEvents: 0,
  departments: 0,
}

const adminSections: Array<{
  id: AdminSection
  title: string
  status: 'ready' | 'next'
}> = [
  { id: 'overview', title: 'Обзор', status: 'ready' },
  { id: 'users', title: 'Пользователи', status: 'ready' },
  { id: 'students', title: 'Студенты', status: 'ready' },
  { id: 'structure', title: 'Учебная структура', status: 'ready' },
  { id: 'archive', title: 'Архив', status: 'next' },
  { id: 'assignments', title: 'Дисциплины и назначения', status: 'ready' },
  { id: 'documents', title: 'Справки', status: 'ready' },
  { id: 'messages', title: 'Уведомления', status: 'ready' },
  { id: 'audit', title: 'Аудит', status: 'ready' },
]

function formatCount(value: number) {
  return new Intl.NumberFormat('ru-RU').format(value)
}

export function AdminPage({ currentUser }: AdminPageProps) {
  const [activeSection, setActiveSection] = useState<AdminSection>('overview')
  const [overview, setOverview] = useState<OverviewState>(emptyOverview)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const isAdmin = Boolean(currentUser?.roles.includes('admin'))

  useEffect(() => {
    if (!isAdmin) return
    void loadOverview()
  }, [isAdmin])

  const attentionItems = useMemo<AttentionItem[]>(
    () => [
      {
        title: 'Справки на проверке',
        value: overview.pendingDocuments,
        tone: overview.pendingDocuments > 0 ? 'warning' : 'neutral',
        description: 'Документы, по которым нужно принять решение.',
      },
      {
        title: 'Непрочитанные уведомления',
        value: overview.unreadNotifications,
        tone: overview.unreadNotifications > 20 ? 'danger' : overview.unreadNotifications > 0 ? 'warning' : 'neutral',
        description: 'Сообщения, которые еще не отмечены прочитанными.',
      },
      {
        title: 'События аудита',
        value: overview.auditEvents,
        tone: 'neutral',
        description: 'Последние зафиксированные изменения в системе.',
      },
    ],
    [overview.auditEvents, overview.pendingDocuments, overview.unreadNotifications],
  )

  async function loadOverview() {
    try {
      setLoading(true)
      setError('')

      const [
        usersData,
        groupsData,
        subjectsData,
        assignmentsData,
        documentsData,
        notificationsData,
        auditData,
        departmentsData,
      ] = await Promise.all([
        apiClient.searchUsers({ page: 1, pageSize: 1 }),
        apiClient.searchGroups({ page: 1, pageSize: 1, status: 'ACTIVE' }),
        apiClient.searchSubjects({ page: 1, pageSize: 1 }),
        apiClient.searchTeachingAssignments({ page: 1, pageSize: 1, isActive: true }),
        apiClient.searchMedicalDocuments({ page: 1, pageSize: 1, status: 'PENDING' }),
        apiClient.searchNotifications({ page: 1, pageSize: 1, isRead: false }),
        apiClient.listAuditLogs({ page: 1, pageSize: 1 }),
        apiClient.listDepartments(),
      ])

      setOverview({
        users: usersData.total,
        activeGroups: groupsData.total,
        subjects: subjectsData.total,
        activeAssignments: assignmentsData.total,
        pendingDocuments: documentsData.total,
        unreadNotifications: notificationsData.total,
        auditEvents: auditData.total,
        departments: departmentsData.length,
      })
    } catch {
      setError('Не получилось обновить сводку. Попробуйте еще раз.')
    } finally {
      setLoading(false)
    }
  }

  if (!isAdmin) {
    return (
      <section className="admin-feature-screen">
        <div className="admin-feature-empty">
          <h3>Нет доступа к администрированию</h3>
          <p>Этот раздел доступен только пользователям с ролью администратора.</p>
        </div>
      </section>
    )
  }

  return (
    <section className="admin-feature-screen">
      <header className="admin-feature-hero">
        <div>
          <p className="admin-feature-eyebrow">Администрирование</p>
          <h3>Панель управления журналом</h3>
          <p>Контролируйте пользователей, группы, справки, уведомления и изменения в системе.</p>
        </div>
        <button className="admin-feature-refresh" disabled={loading} onClick={() => void loadOverview()}>
          {loading ? 'Обновляем...' : 'Обновить'}
        </button>
      </header>

      {error && <div className="admin-feature-alert">{error}</div>}

      <div className="admin-feature-layout">
        <nav className="admin-feature-nav" aria-label="Разделы админки">
          {adminSections.map((section) => {
            const isDisabled = section.status === 'next'

            return (
              <button
                key={section.id}
                className={activeSection === section.id ? 'admin-feature-nav-item active' : 'admin-feature-nav-item'}
                disabled={isDisabled}
                title={isDisabled ? 'В разработке' : undefined}
                onClick={() => {
                  if (!isDisabled) setActiveSection(section.id)
                }}
              >
                <span>{section.title}</span>
              </button>
            )
          })}
        </nav>

        <main className="admin-feature-main">
          {activeSection === 'overview' ? (
            <AdminOverview overview={overview} attentionItems={attentionItems} />
          ) : activeSection === 'users' ? (
            <AdminUsersPage />
          ) : activeSection === 'students' ? (
            <AdminStudentsPage />
          ) : activeSection === 'structure' ? (
            <AdminStructurePage />
          ) : activeSection === 'assignments' ? (
            <AdminAssignmentsPage />
          ) : activeSection === 'documents' ? (
            <AdminDocumentsPage currentUser={currentUser} />
          ) : activeSection === 'messages' ? (
            <AdminNotificationsPage />
          ) : activeSection === 'audit' ? (
            <AdminAuditPage />
          ) : (
            <AdminSectionPlaceholder />
          )}
        </main>
      </div>
    </section>
  )
}

function AdminOverview({
  overview,
  attentionItems,
}: {
  overview: OverviewState
  attentionItems: AttentionItem[]
}) {
  const stats = [
    { label: 'Пользователи', value: overview.users, hint: 'Все роли' },
    { label: 'Активные группы', value: overview.activeGroups, hint: `${formatCount(overview.departments)} отделений` },
    { label: 'Дисциплины', value: overview.subjects, hint: 'Справочник предметов' },
    { label: 'Назначения', value: overview.activeAssignments, hint: 'Активные журналы' },
  ]

  return (
    <div className="admin-feature-overview">
      <section className="admin-feature-panel">
        <div className="admin-feature-panel-head">
          <div>
            <p className="admin-feature-eyebrow">Сводка</p>
            <h4>Основные данные</h4>
          </div>
        </div>

        <div className="admin-feature-stat-grid">
          {stats.map((item) => (
            <article key={item.label} className="admin-feature-stat">
              <span>{item.label}</span>
              <strong>{formatCount(item.value)}</strong>
              <small>{item.hint}</small>
            </article>
          ))}
        </div>
      </section>

      <section className="admin-feature-panel">
        <div className="admin-feature-panel-head">
          <div>
            <p className="admin-feature-eyebrow">Внимание</p>
            <h4>Что проверить в первую очередь</h4>
          </div>
        </div>

        <div className="admin-feature-attention-list">
          {attentionItems.map((item) => (
            <article key={item.title} className={`admin-feature-attention ${item.tone}`}>
              <div>
                <strong>{item.title}</strong>
                <p>{item.description}</p>
              </div>
              <span>{formatCount(item.value)}</span>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

function AdminSectionPlaceholder() {
  return (
    <section className="admin-feature-panel admin-feature-placeholder">
      <h4>В разработке</h4>
    </section>
  )
}
