import { useEffect, useMemo, useRef, useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiUser } from '../../../types'
import { formatPersonName } from '../../../utils/view'

type UserSearchOption = {
  id: string
  firstName: string
  lastName: string
  middleName?: string | null
  email?: string | null
}

type UserSearchSelectProps = {
  label: string
  value: string
  role?: string
  status?: ApiUser['status']
  selectedUser?: UserSearchOption | null
  placeholder?: string
  emptyLabel?: string
  onChange: (userId: string, user?: ApiUser | null) => void
}

export function UserSearchSelect({
  label,
  value,
  role,
  status = 'ACTIVE',
  selectedUser,
  placeholder = 'Фамилия, имя или email',
  emptyLabel = 'Не выбрано',
  onChange,
}: UserSearchSelectProps) {
  const [query, setQuery] = useState('')
  const [options, setOptions] = useState<ApiUser[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [localSelectedUser, setLocalSelectedUser] = useState<UserSearchOption | null>(selectedUser ?? null)
  const containerRef = useRef<HTMLLabelElement | null>(null)

  useEffect(() => {
    setLocalSelectedUser(selectedUser ?? null)
  }, [selectedUser])

  useEffect(() => {
    if (!value) {
      setLocalSelectedUser(null)
      setQuery('')
    }
  }, [value])

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }

    document.addEventListener('mousedown', closeOnOutsideClick)
    return () => document.removeEventListener('mousedown', closeOnOutsideClick)
  }, [])

  useEffect(() => {
    const search = query.trim()
    if (search.length < 2) {
      setOptions([])
      setLoading(false)
      return
    }

    let isActive = true
    const timerId = window.setTimeout(() => {
      void (async () => {
        try {
          setLoading(true)
          const data = await apiClient.searchUsers({
            page: 1,
            pageSize: 20,
            search,
            role,
            status,
          })
          if (isActive) setOptions(data.items)
        } catch {
          if (isActive) setOptions([])
        } finally {
          if (isActive) setLoading(false)
        }
      })()
    }, 300)

    return () => {
      isActive = false
      window.clearTimeout(timerId)
    }
  }, [query, role, status])

  const selectedLabel = useMemo(() => {
    if (!localSelectedUser) return emptyLabel
    return `${formatPersonName(localSelectedUser)}${localSelectedUser.email ? `, ${localSelectedUser.email}` : ''}`
  }, [emptyLabel, localSelectedUser])

  function selectUser(user: ApiUser) {
    setLocalSelectedUser(user)
    setQuery('')
    setOpen(false)
    onChange(user.id, user)
  }

  function clearUser() {
    setLocalSelectedUser(null)
    setQuery('')
    setOptions([])
    onChange('', null)
  }

  return (
    <label className="admin-users-field admin-user-search-field" ref={containerRef}>
      <span>{label}</span>
      <div className="admin-user-search-selected">
        <strong>{selectedLabel}</strong>
        {value && (
          <button type="button" onClick={clearUser}>
            Сбросить
          </button>
        )}
      </div>
      <input
        type="search"
        value={query}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value)
          setOpen(true)
        }}
      />
      {open && (
        <div className="admin-user-search-results">
          {query.trim().length < 2 ? (
            <div className="admin-user-search-hint">Введите минимум 2 символа.</div>
          ) : loading ? (
            <div className="admin-user-search-hint">Поиск...</div>
          ) : options.length === 0 ? (
            <div className="admin-user-search-hint">Ничего не найдено.</div>
          ) : (
            options.map((user) => (
              <button key={user.id} type="button" onClick={() => selectUser(user)}>
                <strong>{formatPersonName(user)}</strong>
                <small>{user.email}</small>
              </button>
            ))
          )}
        </div>
      )}
    </label>
  )
}
