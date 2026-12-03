import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { apiRequest } from '../../api/client'
import type { Sensor, SensorCreated, Series } from '../../api/types'
import { useAuth } from '../../auth/useAuth'
import { ApiKeyDialog } from '../../components/ApiKeyDialog'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Field } from '../../components/Field'
import { formatDateTime } from '../../components/format'
import { SeriesMarker } from '../../components/SeriesMarker'
import { usePageTitle } from '../../components/usePageTitle'
import { useApiData } from '../../hooks/useApiData'
import { focusFirstError, toFormProblem, type FieldErrors } from '../../lib/formErrors'

const FIELD_IDS = { name: 'sensor-name', seriesId: 'sensor-series' }

export function SensorsAdminPage() {
  usePageTitle('Czujniki – Administracja')
  const { token } = useAuth()
  const sensors = useApiData<Sensor[]>('/api/sensors', token)
  const seriesData = useApiData<Series[]>('/api/series', token)
  const [name, setName] = useState('')
  const [seriesId, setSeriesId] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [created, setCreated] = useState<SensorCreated | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<Sensor | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const listHeadingRef = useRef<HTMLHeadingElement>(null)

  const seriesList = useMemo(() => seriesData.data ?? [], [seriesData.data])
  const seriesById = useMemo(() => new Map(seriesList.map((s) => [s.id, s])), [seriesList])
  const list = sensors.data ?? []

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: FieldErrors = {}
    const trimmed = name.trim()
    if (trimmed === '') {
      found.name = 'Podaj nazwę czujnika.'
    } else if (trimmed.length > 100) {
      found.name = 'Nazwa może mieć najwyżej 100 znaków.'
    }
    if (seriesId === '') {
      found.seriesId = 'Wybierz serię, do której czujnik będzie zapisywał wyniki.'
    }
    setErrors(found)
    setFormError(null)
    setStatus(null)
    if (Object.keys(found).length > 0) {
      focusFirstError(found, FIELD_IDS)
      return
    }

    setSaving(true)
    try {
      const sensor = await apiRequest<SensorCreated>('/api/sensors', {
        method: 'POST',
        body: { name: trimmed, seriesId: Number(seriesId) },
        token,
      })
      setCreated(sensor)
      setName('')
      setSeriesId('')
      setStatus(`Zarejestrowano czujnik „${sensor.name}”.`)
      sensors.reload()
    } catch (error) {
      const problem = toFormProblem(error)
      setErrors(problem.fields)
      setFormError(problem.message)
      focusFirstError(problem.fields, FIELD_IDS)
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!toDelete) {
      return
    }
    setDeleting(true)
    setDeleteError(null)
    try {
      await apiRequest(`/api/sensors/${toDelete.id}`, { method: 'DELETE', token })
      setStatus(`Wyrejestrowano czujnik „${toDelete.name}”. Jego klucz API już nie działa.`)
      setToDelete(null)
      sensors.reload()
      requestAnimationFrame(() => listHeadingRef.current?.focus())
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Nie udało się wyrejestrować czujnika.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="admin-grid">
      <section aria-labelledby="sensors-list-heading">
        <h2 id="sensors-list-heading" ref={listHeadingRef} tabIndex={-1}>
          Zarejestrowane czujniki
        </h2>
        <p className="status-message" role="status">
          {status}
        </p>
        {sensors.loading && (
          <p className="status" role="status">
            Ładowanie czujników…
          </p>
        )}
        {sensors.error && (
          <div className="error" role="alert">
            <p>{sensors.error}</p>
            <button type="button" className="button" onClick={sensors.reload}>
              Spróbuj ponownie
            </button>
          </div>
        )}
        {sensors.data && list.length === 0 && <p className="muted">Nie ma jeszcze żadnego czujnika.</p>}
        {list.length > 0 && (
          <div className="table-scroll" role="region" aria-labelledby="sensors-table-caption" tabIndex={0}>
            <table className="list-table">
              <caption id="sensors-table-caption">Czujniki ({list.length})</caption>
              <thead>
                <tr>
                  <th scope="col">Czujnik i seria</th>
                  <th scope="col">Ostatni wynik</th>
                  <th scope="col">Akcje</th>
                </tr>
              </thead>
              <tbody>
                {list.map((sensor) => {
                  const series = seriesById.get(sensor.seriesId)
                  return (
                    <tr key={sensor.id}>
                      <th scope="row">
                        {sensor.name}
                        <span className="cell-detail">
                          <span className="th-series">
                            <span className="visually-hidden">Seria: </span>
                            {series && <SeriesMarker color={series.color} icon={series.icon} />}
                            {series ? series.name : `#${sensor.seriesId}`}
                          </span>
                        </span>
                      </th>
                      <td>
                        {sensor.lastMeasurementAt ? (
                          <time dateTime={sensor.lastMeasurementAt}>{formatDateTime(sensor.lastMeasurementAt)}</time>
                        ) : (
                          <span className="muted">brak</span>
                        )}
                        <span className="cell-detail">
                          utworzono <time dateTime={sensor.createdAt}>{formatDateTime(sensor.createdAt)}</time>
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="button button-danger-outline button-small"
                          onClick={() => {
                            setDeleteError(null)
                            setToDelete(sensor)
                          }}
                          aria-label={`Wyrejestruj czujnik ${sensor.name}`}
                        >
                          Wyrejestruj
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="sensor-form-heading">
        <form className="form" onSubmit={handleSubmit} noValidate>
          <h2 id="sensor-form-heading">Rejestracja czujnika</h2>
          {formError && (
            <p className="error" role="alert">
              {formError}
            </p>
          )}
          {seriesData.data && seriesList.length === 0 && (
            <p className="muted">
              Najpierw <Link to="/admin/serie">dodaj serię</Link>, do której czujnik będzie zapisywał wyniki.
            </p>
          )}
          <Field
            id={FIELD_IDS.name}
            label="Nazwa czujnika"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
            maxLength={100}
            required
          />
          <div className="field">
            <label htmlFor={FIELD_IDS.seriesId}>Seria</label>
            <select
              id={FIELD_IDS.seriesId}
              value={seriesId}
              onChange={(e) => setSeriesId(e.target.value)}
              aria-invalid={errors.seriesId ? true : undefined}
              aria-describedby={errors.seriesId ? `${FIELD_IDS.seriesId}-error` : undefined}
              disabled={seriesList.length === 0}
              required
            >
              <option value="">Wybierz serię…</option>
              {seriesList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {errors.seriesId && (
              <p id={`${FIELD_IDS.seriesId}-error`} className="field-error">
                {errors.seriesId}
              </p>
            )}
          </div>
          <p className="field-hint">Po rejestracji klucz API zostanie pokazany tylko raz.</p>
          <div className="form-actions">
            <button type="submit" className="button" disabled={saving || seriesList.length === 0}>
              {saving ? 'Rejestrowanie…' : 'Zarejestruj czujnik'}
            </button>
          </div>
        </form>
      </section>

      <ApiKeyDialog sensorName={created?.name ?? ''} apiKey={created?.apiKey ?? null} onClose={() => setCreated(null)} />

      <ConfirmDialog
        open={toDelete !== null}
        title="Wyrejestrować czujnik?"
        confirmLabel="Wyrejestruj"
        busy={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        <p>
          Klucz API czujnika <strong>„{toDelete?.name}”</strong> przestanie działać natychmiast. Wyniki, które czujnik już przesłał,{' '}
          <strong>pozostaną</strong> w serii.
        </p>
      </ConfirmDialog>
    </div>
  )
}
