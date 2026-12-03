import { useState, type FormEvent } from 'react'
import { apiRequest, ApiError } from '../api/client'
import type { Series, SeriesInput } from '../api/types'
import { focusFirstError, toFormProblem, type FieldErrors } from '../lib/formErrors'
import { parseNumber } from '../lib/numbers'
import { Field } from './Field'
import { SeriesMarker } from './SeriesMarker'

const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/

const ICONS = [
  { value: 'circle', label: 'Koło' },
  { value: 'square', label: 'Kwadrat' },
  { value: 'triangle', label: 'Trójkąt' },
]

const FIELD_IDS = {
  name: 'series-name',
  minValue: 'series-min',
  maxValue: 'series-max',
  color: 'series-color',
  icon: 'series-icon-circle',
  unit: 'series-unit',
}

interface Values {
  name: string
  minValue: string
  maxValue: string
  color: string
  icon: string
  unit: string
}

function initialValues(series: Series | null): Values {
  return {
    name: series?.name ?? '',
    minValue: series ? String(series.minValue) : '',
    maxValue: series ? String(series.maxValue) : '',
    color: series?.color ?? '#7cc4ff',
    icon: series?.icon ?? 'circle',
    unit: series?.unit ?? '',
  }
}

function validate(values: Values): { errors: FieldErrors; input: SeriesInput | null } {
  const errors: FieldErrors = {}
  const name = values.name.trim()
  const minValue = parseNumber(values.minValue)
  const maxValue = parseNumber(values.maxValue)
  const unit = values.unit.trim()

  if (name === '') {
    errors.name = 'Podaj nazwę serii.'
  } else if (name.length > 100) {
    errors.name = 'Nazwa może mieć najwyżej 100 znaków.'
  }
  if (minValue === null) {
    errors.minValue = 'Podaj liczbę, np. -10 lub 0,5.'
  }
  if (maxValue === null) {
    errors.maxValue = 'Podaj liczbę, np. 40 lub 99,5.'
  }
  if (minValue !== null && maxValue !== null && minValue >= maxValue) {
    errors.maxValue = 'Maksimum musi być większe od minimum.'
  }
  if (!COLOR_PATTERN.test(values.color)) {
    errors.color = 'Kolor w formacie #RRGGBB, np. #1f77b4.'
  }
  if (unit.length > 20) {
    errors.unit = 'Jednostka może mieć najwyżej 20 znaków.'
  }

  if (Object.keys(errors).length > 0 || minValue === null || maxValue === null) {
    return { errors, input: null }
  }
  return { errors, input: { name, minValue, maxValue, color: values.color, icon: values.icon, unit: unit === '' ? null : unit } }
}

interface SeriesFormProps {
  series: Series | null
  token: string | null
  onSaved: (series: Series, created: boolean) => void
  onCancel: () => void
}

export function SeriesForm({ series, token, onSaved, onCancel }: SeriesFormProps) {
  const [values, setValues] = useState<Values>(() => initialValues(series))
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const editing = series !== null
  const pickerColor = COLOR_PATTERN.test(values.color) ? values.color : '#000000'

  function update(field: keyof Values, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { errors: found, input } = validate(values)
    setErrors(found)
    setFormError(null)
    if (!input) {
      focusFirstError(found, FIELD_IDS)
      return
    }

    setSaving(true)
    try {
      const saved = await apiRequest<Series>(editing ? `/api/series/${series.id}` : '/api/series', {
        method: editing ? 'PUT' : 'POST',
        body: input,
        token,
      })
      onSaved(saved, !editing)
    } catch (error) {
      const problem = toFormProblem(error)
      if (error instanceof ApiError && error.status === 409) {
        problem.fields.minValue = 'Przedział wyklucza wyniki zapisane już w tej serii.'
        problem.fields.maxValue = problem.fields.minValue
        problem.message = error.message
      }
      setErrors(problem.fields)
      setFormError(problem.message)
      focusFirstError(problem.fields, FIELD_IDS)
      setSaving(false)
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate aria-labelledby="series-form-heading">
      <h2 id="series-form-heading">{editing ? `Edycja serii „${series.name}”` : 'Nowa seria'}</h2>
      {formError && (
        <p className="error" role="alert">
          {formError}
        </p>
      )}
      <Field
        id={FIELD_IDS.name}
        label="Nazwa"
        value={values.name}
        onChange={(e) => update('name', e.target.value)}
        error={errors.name}
        maxLength={100}
        required
      />
      <div className="form-row">
        <Field
          id={FIELD_IDS.minValue}
          label="Minimum"
          inputMode="decimal"
          value={values.minValue}
          onChange={(e) => update('minValue', e.target.value)}
          error={errors.minValue}
          required
        />
        <Field
          id={FIELD_IDS.maxValue}
          label="Maksimum"
          inputMode="decimal"
          value={values.maxValue}
          onChange={(e) => update('maxValue', e.target.value)}
          error={errors.maxValue}
          required
        />
      </div>
      <div className="color-row">
        <Field
          id={FIELD_IDS.color}
          label="Kolor (#RRGGBB)"
          value={values.color}
          onChange={(e) => update('color', e.target.value)}
          error={errors.color}
          maxLength={7}
          spellCheck={false}
          required
        />
        <input
          type="color"
          className="color-picker"
          aria-label="Wybierz kolor z palety"
          value={pickerColor}
          onChange={(e) => update('color', e.target.value)}
        />
      </div>
      <fieldset className="radio-group">
        <legend>Kształt znacznika</legend>
        {ICONS.map((icon) => (
          <label key={icon.value} className="radio">
            <input
              type="radio"
              id={`series-icon-${icon.value}`}
              name="series-icon"
              value={icon.value}
              checked={values.icon === icon.value}
              onChange={() => update('icon', icon.value)}
            />
            <SeriesMarker color={pickerColor} icon={icon.value} />
            {icon.label}
          </label>
        ))}
      </fieldset>
      <Field
        id={FIELD_IDS.unit}
        label="Jednostka (opcjonalnie)"
        value={values.unit}
        onChange={(e) => update('unit', e.target.value)}
        error={errors.unit}
        maxLength={20}
        placeholder="np. °C"
      />
      <div className="preview" aria-hidden="true">
        <span className="muted">Podgląd:</span>
        <SeriesMarker color={pickerColor} icon={values.icon} size={20} />
        <span>{values.name.trim() || 'Nazwa serii'}</span>
        {values.unit.trim() && <span className="muted">[{values.unit.trim()}]</span>}
      </div>
      <div className="form-actions">
        <button type="submit" className="button" disabled={saving}>
          {saving ? 'Zapisywanie…' : editing ? 'Zapisz zmiany' : 'Dodaj serię'}
        </button>
        {editing && (
          <button type="button" className="button button-secondary" onClick={onCancel} disabled={saving}>
            Anuluj edycję
          </button>
        )}
      </div>
    </form>
  )
}
