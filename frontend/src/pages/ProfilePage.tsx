import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../api/client'
import type { ApiAuthUser, ApiCurrentUser, ApiGroupFull, ApiSubjectFull, ApiTeachingAssignment } from '../types'
import { formatPersonName, mapLessonType } from '../utils/view'

type ProfilePageProps = {
  currentUser: ApiAuthUser | null
}

function roleLabel(code: string) {
  if (code === 'admin') return 'Администратор'
  if (code === 'teacher') return 'Преподаватель'
  if (code === 'curator') return 'Куратор'
  if (code === 'student') return 'Студент'
  if (code === 'parent') return 'Родитель'
  return code
}

export function ProfilePage({ currentUser }: ProfilePageProps) {
  const [profile, setProfile] = useState<ApiCurrentUser | null>(null)
  const [assignments, setAssignments] = useState<ApiTeachingAssignment[]>([])
  const [subjects, setSubjects] = useState<ApiSubjectFull[]>([])
  const [groups, setGroups] = useState<ApiGroupFull[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const roleCodes = currentUser?.roles ?? []
  const isTeacher = roleCodes.includes('teacher')
  const isCurator = roleCodes.includes('curator')
  const isParent = roleCodes.includes('parent')
  const isStudent = roleCodes.includes('student')

  const curatorGroup = useMemo(
    () => groups.find((group) => group.curator?.id === currentUser?.id) ?? null,
    [currentUser?.id, groups],
  )

  const subjectsWithoutAssignments = useMemo(() => {
    const assignedSubjectIds = new Set(assignments.map((assignment) => assignment.subject.id))
    return subjects.filter((subject) => !assignedSubjectIds.has(subject.id))
  }, [assignments, subjects])

  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true)
        setError('')
        const me = await apiClient.getMe()
        setProfile(me)

        const requests: Array<Promise<unknown>> = []
        if (isTeacher || isCurator) {
          requests.push(apiClient.listTeachingAssignments().then(setAssignments))
          requests.push(apiClient.listSubjects().then(setSubjects))
        }
        if (isCurator) {
          requests.push(apiClient.listGroups().then(setGroups))
        }
        await Promise.all(requests)
      } catch {
        setError('Не удалось загрузить профиль.')
      } finally {
        setLoading(false)
      }
    }

    if (currentUser) {
      void loadProfile()
    }
  }, [currentUser, isCurator, isTeacher])

  if (!currentUser) {
    return (
      <section className="screen">
        <div className="panel empty-state">Профиль доступен после входа.</div>
      </section>
    )
  }

  return (
    <section className="screen profile-screen">
      {error && <div className="inline-alert error">{error}</div>}

      <section className="panel profile-hero-panel">
        {loading && !profile ? (
          <div className="empty-state">Загрузка профиля...</div>
        ) : (
          <>
            <div className="profile-avatar">
              {(profile?.lastName?.[0] ?? currentUser.lastName[0] ?? '').toUpperCase()}
              {(profile?.firstName?.[0] ?? currentUser.firstName[0] ?? '').toUpperCase()}
            </div>
            <div>
              <p className="kicker">Аккаунт</p>
              <h3>{profile ? formatPersonName(profile) : formatPersonName(currentUser)}</h3>
              <p className="panel-subtitle">{profile?.email ?? currentUser.email}</p>
              <div className="profile-role-row">
                {(profile?.roles.map((item) => item.role.code) ?? currentUser.roles).map((role) => (
                  <span className="tag neutral" key={role}>
                    {roleLabel(role)}
                  </span>
                ))}
              </div>
            </div>
          </>
        )}
      </section>

      <div className="content-grid profile-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Основное</h3>
              <p className="panel-subtitle">Данные учетной записи и рабочие привязки.</p>
            </div>
          </div>

          <div className="profile-field-list">
            <div>
              <span>ФИО</span>
              <strong>{profile ? formatPersonName(profile) : formatPersonName(currentUser)}</strong>
            </div>
            <div>
              <span>Email</span>
              <strong>{profile?.email ?? currentUser.email}</strong>
            </div>
            <div>
              <span>Телефон</span>
              <strong>{profile?.phone || 'Не указан'}</strong>
            </div>
            {isStudent && (
              <div>
                <span>Группа</span>
                <strong>{profile?.studentProfile?.group.name ?? 'Не указана'}</strong>
              </div>
            )}
            {isCurator && (
              <div>
                <span>Курируемая группа</span>
                <strong>{curatorGroup?.name ?? 'Не назначена'}</strong>
              </div>
            )}
            {isParent && (
              <div>
                <span>Ребенок</span>
                <strong>
                  {profile?.parentLinks?.[0]?.student
                    ? formatPersonName(profile.parentLinks[0].student)
                    : 'Не привязан'}
                </strong>
              </div>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>{isTeacher || isCurator ? 'Учебные привязки' : 'Доступ'}</h3>
              <p className="panel-subtitle">
                {isTeacher || isCurator ? 'Что связано с этой учетной записью.' : 'Что доступно этому пользователю.'}
              </p>
            </div>
          </div>

          {isTeacher || isCurator ? (
            <>
              {assignments.length === 0 ? (
                <div className="empty-state">
                  {subjects.length > 0
                    ? 'Дисциплины привязаны к преподавателю, но активных назначений на группы пока нет.'
                    : 'Активных назначений пока нет.'}
                </div>
              ) : (
                <div className="stack-list profile-assignment-list">
                  {assignments.map((assignment) => (
                    <div className="list-row" key={assignment.id}>
                      <div>
                        <strong>{assignment.subject.name}</strong>
                        <div className="meta">
                          {assignment.group.name} · {mapLessonType(assignment.lessonType)}
                        </div>
                      </div>
                      <span className="meta">{formatPersonName(assignment.teacher)}</span>
                    </div>
                  ))}
                </div>
              )}

              {subjectsWithoutAssignments.length > 0 && (
                <div className="profile-access-note profile-subject-note">
                  <strong>Дисциплины без журналов</strong>
                  <p>
                    API их отдает преподавателю, но в журнале они не появятся, пока в админке не создано назначение
                    на группу и тип занятия.
                  </p>
                  <div className="tag-row">
                    {subjectsWithoutAssignments.map((subject) => (
                      <span className="tag neutral" key={subject.id}>
                        {subject.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="profile-access-note">
              <strong>{roleCodes.map(roleLabel).join(', ') || 'Без роли'}</strong>
              <p>
                В этом разделе показаны только данные вашей учетной записи. Рабочие действия остаются в профильных
                разделах системы.
              </p>
            </div>
          )}
        </section>
      </div>
    </section>
  )
}
