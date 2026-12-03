import { ApiError } from '../api/client'

export type FieldErrors = Record<string, string>

export interface FormProblem {
  fields: FieldErrors
  message: string | null
}

export function toFormProblem(error: unknown): FormProblem {
  if (!(error instanceof ApiError)) {
    return { fields: {}, message: error instanceof Error ? error.message : 'Operacja nie powiodła się.' }
  }
  const fields: FieldErrors = {}
  for (const item of error.problem?.errors ?? []) {
    fields[item.field] ??= item.message
  }
  const hasFields = Object.keys(fields).length > 0
  return { fields, message: hasFields ? 'Popraw zaznaczone pola.' : error.message }
}

export function focusFirstError(errors: FieldErrors, ids: Record<string, string>): void {
  const first = Object.keys(ids).find((field) => errors[field])
  if (first) {
    document.getElementById(ids[first])?.focus()
  }
}
