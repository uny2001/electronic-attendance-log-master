import type { ApiAuthUser } from '../../types'
import { mapRoleLabel } from '../../utils/view'

type AppTopbarProps = {
  title: string
  user: ApiAuthUser | null
  onOpenProfile: () => void
  onLogout: () => void
}

function formatUserName(user: ApiAuthUser | null) {
  if (!user) {
    return 'Гость'
  }

  const initials = [user.firstName, user.middleName]
    .filter(Boolean)
    .map((part) => `${part?.[0]}.`)
    .join('')

  return `${user.lastName} ${initials}`.trim()
}

function formatRole(user: ApiAuthUser | null) {
  return user?.roles.length ? user.roles.map(mapRoleLabel).join(', ') : 'Без роли'
}

export function AppTopbar({ title, user, onOpenProfile, onLogout }: AppTopbarProps) {
  return (
    <header className="topbar">
      <div>
        <h2>{title}</h2>
      </div>
      <div className="topbar-right">
        <button className="user-chip user-chip-button" type="button" onClick={onOpenProfile}>
          <strong>{formatUserName(user)}</strong>
          <span>{formatRole(user)}</span>
        </button>
        {user && (
          <button className="ghost-button compact-button" onClick={onLogout}>
            Выйти
          </button>
        )}
      </div>
    </header>
  )
}
