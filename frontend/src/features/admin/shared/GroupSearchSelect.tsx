import { useEffect, useRef, useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiGroupFull } from '../../../types'

type GroupSearchSelectProps = {
  label: string
  value: string
  selectedGroup?: { id: string; name: string } | null
  status?: ApiGroupFull['status']
  placeholder?: string
  emptyLabel?: string
  onChange: (groupId: string, group?: ApiGroupFull | null) => void
}

export function GroupSearchSelect({
  label,
  value,
  selectedGroup,
  status = 'ACTIVE',
  placeholder = 'Название группы',
  emptyLabel = 'Не выбрано',
  onChange,
}: GroupSearchSelectProps) {
  const [query, setQuery] = useState('')
  const [options, setOptions] = useState<ApiGroupFull[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [localSelectedGroup, setLocalSelectedGroup] = useState<{ id: string; name: string } | null>(selectedGroup ?? null)
  const containerRef = useRef<HTMLLabelElement | null>(null)

  useEffect(() => {
    setLocalSelectedGroup(selectedGroup ?? null)
  }, [selectedGroup])

  useEffect(() => {
    if (!value) {
      setLocalSelectedGroup(null)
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
    if (search.length < 1) {
      setOptions([])
      setLoading(false)
      return
    }

    let isActive = true
    const timerId = window.setTimeout(() => {
      void (async () => {
        try {
          setLoading(true)
          const data = await apiClient.searchGroups({ page: 1, pageSize: 20, search, status })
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
  }, [query, status])

  function selectGroup(group: ApiGroupFull) {
    setLocalSelectedGroup(group)
    setQuery('')
    setOpen(false)
    onChange(group.id, group)
  }

  function clearGroup() {
    setLocalSelectedGroup(null)
    setQuery('')
    setOptions([])
    onChange('', null)
  }

  return (
    <label className="admin-users-field admin-user-search-field" ref={containerRef}>
      <span>{label}</span>
      <div className="admin-user-search-selected">
        <strong>{localSelectedGroup?.name ?? emptyLabel}</strong>
        {value && (
          <button type="button" onClick={clearGroup}>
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
          {query.trim().length < 1 ? (
            <div className="admin-user-search-hint">Введите название группы.</div>
          ) : loading ? (
            <div className="admin-user-search-hint">Поиск...</div>
          ) : options.length === 0 ? (
            <div className="admin-user-search-hint">Ничего не найдено.</div>
          ) : (
            options.map((group) => (
              <button key={group.id} type="button" onClick={() => selectGroup(group)}>
                <strong>{group.name}</strong>
                <small>{group.department?.name ?? 'Без отделения'}</small>
              </button>
            ))
          )}
        </div>
      )}
    </label>
  )
}
