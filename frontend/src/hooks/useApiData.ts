import { useCallback, useEffect, useState } from 'react'
import { apiRequest, isAbortError } from '../api/client'

interface Result<T> {
  key: string
  data: T | null
  error: string | null
}

export interface ApiData<T> {
  data: T | null
  loading: boolean
  error: string | null
  reload: () => void
}

export function useApiData<T>(path: string, token: string | null): ApiData<T> {
  const [result, setResult] = useState<Result<T> | null>(null)
  const [attempt, setAttempt] = useState(0)
  const key = `${path}#${attempt}`

  useEffect(() => {
    const controller = new AbortController()
    apiRequest<T>(path, { token, signal: controller.signal })
      .then((data) => setResult({ key, data, error: null }))
      .catch((error: unknown) => {
        if (!isAbortError(error)) {
          setResult({ key, data: null, error: error instanceof Error ? error.message : 'Nie udało się pobrać danych.' })
        }
      })
    return () => controller.abort()
  }, [path, token, key])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])
  const current = result?.key === key ? result : null

  return {
    data: result?.data ?? null,
    loading: current === null,
    error: current?.error ?? null,
    reload,
  }
}
