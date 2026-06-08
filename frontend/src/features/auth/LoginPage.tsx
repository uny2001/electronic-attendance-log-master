import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { apiClient } from '../../api/client'
import type { ApiAuthUser } from '../../types'
import './LoginPage.css'

type LoginPageProps = {
  onLoginSuccess: (user: ApiAuthUser) => void
}

type LoginFormState = {
  email: string
  password: string
}

const initialForm: LoginFormState = {
  email: '',
  password: '',
}

function normalizeEmail(value: string) {
  return value.trim().toLowerCase()
}

function validateLoginForm(form: LoginFormState) {
  const email = normalizeEmail(form.email)

  if (!email) return 'Введите email.'
  if (!email.includes('@')) return 'Проверьте email: в нем должен быть знак @.'
  if (!form.password.trim()) return 'Введите пароль.'
  if (form.password.length < 6) return 'Пароль должен быть не короче 6 символов.'

  return ''
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [form, setForm] = useState(initialForm)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [touched, setTouched] = useState(false)

  const validationMessage = useMemo(() => validateLoginForm(form), [form])
  const canSubmit = !loading && !validationMessage
  const passwordType = showPassword ? 'text' : 'password'
  const errorId = 'login-error'
  const hintId = 'login-hint'

  function updateField(field: keyof LoginFormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
    if (error) setError('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setTouched(true)

    const nextValidationMessage = validateLoginForm(form)
    if (nextValidationMessage) {
      setError(nextValidationMessage)
      return
    }

    try {
      setLoading(true)
      setError('')

      const response = await apiClient.login({
        email: normalizeEmail(form.email),
        password: form.password,
      })

      apiClient.setAuthToken(response.accessToken)
      onLoginSuccess(response.user)
    } catch {
      setError('Не удалось войти. Проверьте email и пароль или обратитесь к администратору.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="auth-screen" aria-labelledby="login-title">
      <div className="auth-shell">
        <aside className="auth-context" aria-label="О системе">
          <div className="auth-brand">
            <div className="auth-brand-mark" aria-hidden="true">Ж</div>
            <div>
              <strong>Электронный журнал</strong>
              <span>Посещаемость колледжа</span>
            </div>
          </div>

          <div className="auth-context-main">
            <p className="auth-eyebrow">Рабочее место</p>
            <h1>Вход для преподавателей, студентов и администрации</h1>
            <p>
              После входа система сама откроет нужный раздел: журнал, личный кабинет студента
              или панель администратора.
            </p>
          </div>

          <dl className="auth-help-list">
            <div>
              <dt>Нет доступа?</dt>
              <dd>Логин и восстановление пароля выдает администратор колледжа.</dd>
            </div>
            <div>
              <dt>Общий компьютер?</dt>
              <dd>После работы нажмите «Выйти» в правом верхнем углу.</dd>
            </div>
          </dl>
        </aside>

        <form className="auth-card" onSubmit={handleSubmit} noValidate>
          <div className="auth-card-head">
            <p className="auth-eyebrow">Авторизация</p>
            <h2 id="login-title">Войдите в систему</h2>
            <p id={hintId}>Введите email и пароль. Поля проверяются до отправки на сервер.</p>
          </div>

          <label className="auth-field" htmlFor="login-email">
            <span>Email</span>
            <input
              id="login-email"
              autoComplete="username"
              autoFocus
              inputMode="email"
              type="email"
              placeholder="name@college.local"
              value={form.email}
              aria-invalid={Boolean(error && touched)}
              aria-describedby={`${hintId}${error ? ` ${errorId}` : ''}`}
              onBlur={() => setTouched(true)}
              onChange={(event) => updateField('email', event.target.value)}
            />
          </label>

          <label className="auth-field" htmlFor="login-password">
            <span>Пароль</span>
            <div className="auth-password-control">
              <input
                id="login-password"
                autoComplete="current-password"
                type={passwordType}
                placeholder="Введите пароль"
                value={form.password}
                aria-invalid={Boolean(error && touched)}
                aria-describedby={`${hintId}${error ? ` ${errorId}` : ''}`}
                onBlur={() => setTouched(true)}
                onChange={(event) => updateField('password', event.target.value)}
              />
              <button
                className="auth-password-toggle"
                type="button"
                aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? 'Скрыть' : 'Показать'}
              </button>
            </div>
          </label>

          {error && (
            <div id={errorId} className="auth-alert" role="alert" aria-live="polite">
              {error}
            </div>
          )}

          <button className="auth-submit" disabled={!canSubmit}>
            {loading ? 'Проверяем данные...' : 'Войти'}
          </button>

          <p className="auth-footnote">
            Если вы не уверены, какой email использовать, обратитесь к куратору или администратору.
          </p>
        </form>
      </div>
    </section>
  )
}
