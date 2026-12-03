import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { ToastContext, ToastListContext, type Toast, type ToastContextValue, type ToastListValue, type ToastTone } from './context'

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(1)

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const showToast = useCallback((message: string, tone: ToastTone = 'info') => {
    setToasts((current) => {
      if (current.some((toast) => toast.message === message)) {
        return current
      }
      const id = nextId.current++
      return [...current, { id, message, tone }]
    })
  }, [])

  const actions = useMemo<ToastContextValue>(() => ({ showToast }), [showToast])
  const list = useMemo<ToastListValue>(() => ({ toasts, dismiss }), [toasts, dismiss])

  return (
    <ToastContext.Provider value={actions}>
      <ToastListContext.Provider value={list}>{children}</ToastListContext.Provider>
    </ToastContext.Provider>
  )
}
