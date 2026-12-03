import { useState, type FormEvent } from 'react'
import { apiRequest, ApiError } from '../../api/client'
import { useAuth } from '../../auth/useAuth'
import { Field } from '../../components/Field'
import { usePageTitle } from '../../components/usePageTitle'
import { focusFirstError, toFormProblem, type FieldErrors } from '../../lib/formErrors'

const FIELD_IDS = { currentPassword: 'current-password', newPassword: 'new-password', repeatPassword: 'repeat-password' }

export function AccountPage() {
  usePageTitle('Konto – Administracja')
  const { token } = useAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: FieldErrors = {}
    if (currentPassword === '') {
      found.currentPassword = 'Podaj bieżące hasło.'
    }
    if (newPassword.length < 8) {
      found.newPassword = 'Nowe hasło musi mieć co najmniej 8 znaków.'
    }
    if (repeatPassword !== newPassword) {
      found.repeatPassword = 'Powtórzone hasło różni się od nowego.'
    }
    setErrors(found)
    setFormError(null)
    setSuccess(null)
    if (Object.keys(found).length > 0) {
      focusFirstError(found, FIELD_IDS)
      return
    }

    setSaving(true)
    try {
      await apiRequest('/api/auth/password', { method: 'PUT', body: { currentPassword, newPassword }, token })
      setCurrentPassword('')
      setNewPassword('')
      setRepeatPassword('')
      setSuccess('Hasło zostało zmienione. Przy następnym logowaniu użyj nowego hasła.')
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) {
        const fields = { currentPassword: 'Bieżące hasło jest niepoprawne.' }
        setErrors(fields)
        setFormError('Nie zmieniono hasła – bieżące hasło jest niepoprawne.')
        focusFirstError(fields, FIELD_IDS)
      } else {
        const problem = toFormProblem(error)
        setErrors(problem.fields)
        setFormError(problem.message)
        focusFirstError(problem.fields, FIELD_IDS)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <section aria-labelledby="password-heading" className="form-column">
      <form className="form" onSubmit={handleSubmit} noValidate>
        <h2 id="password-heading">Zmiana hasła</h2>
        {formError && (
          <p className="error" role="alert">
            {formError}
          </p>
        )}
        <p className={success ? 'success' : 'status-message'} role="status">
          {success}
        </p>
        <Field
          id={FIELD_IDS.currentPassword}
          label="Bieżące hasło"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          error={errors.currentPassword}
          required
        />
        <Field
          id={FIELD_IDS.newPassword}
          label="Nowe hasło"
          type="password"
          autoComplete="new-password"
          hint="Co najmniej 8 znaków."
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          error={errors.newPassword}
          minLength={8}
          required
        />
        <Field
          id={FIELD_IDS.repeatPassword}
          label="Powtórz nowe hasło"
          type="password"
          autoComplete="new-password"
          value={repeatPassword}
          onChange={(e) => setRepeatPassword(e.target.value)}
          error={errors.repeatPassword}
          required
        />
        <div className="form-actions">
          <button type="submit" className="button" disabled={saving}>
            {saving ? 'Zapisywanie…' : 'Zmień hasło'}
          </button>
        </div>
      </form>
    </section>
  )
}
