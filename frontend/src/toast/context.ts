import { createContext } from 'react'

export type ToastTone = 'info' | 'success' | 'warning'

export interface Toast {
  id: number
  message: string
  tone: ToastTone
}

export interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void
}

export interface ToastListValue {
  toasts: Toast[]
  dismiss: (id: number) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)

export const ToastListContext = createContext<ToastListValue | null>(null)
