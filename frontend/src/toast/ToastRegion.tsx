import { useContext, useEffect, useState } from 'react'
import { ToastListContext, type Toast, type ToastTone } from './context'

const DURATION_MS = 4000

function ToastIcon({ tone }: { tone: ToastTone }) {
  return (
    <svg className="toast-icon" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      {tone === 'success' && (
        <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {tone === 'warning' && (
        <>
          <path d="M10 2.5l8.5 15h-17z" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M10 8v4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="10" cy="15" r="1.1" fill="currentColor" />
        </>
      )}
      {tone === 'info' && (
        <>
          <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.75" />
          <path d="M10 9v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="10" cy="6.25" r="1.1" fill="currentColor" />
        </>
      )}
    </svg>
  )
}

interface ToastItemProps {
  toast: Toast
  onDismiss: (id: number) => void
}

function ToastItem({ toast, onDismiss }: ToastItemProps) {
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) {
      return
    }
    const timer = setTimeout(() => onDismiss(toast.id), DURATION_MS)
    return () => clearTimeout(timer)
  }, [paused, toast.id, onDismiss])

  return (
    <div
      className={`toast toast-${toast.tone}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <ToastIcon tone={toast.tone} />
      <p>{toast.message}</p>
      <button type="button" className="toast-close" aria-label="Zamknij powiadomienie" onClick={() => onDismiss(toast.id)}>
        ×
      </button>
    </div>
  )
}

export function ToastRegion() {
  const list = useContext(ToastListContext)
  if (list === null) {
    throw new Error('ToastRegion musi być użyty wewnątrz ToastProvider')
  }

  return (
    <div className="toast-anchor">
      <div className="toast-region" role="status" aria-live="polite">
        {list.toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={list.dismiss} />
        ))}
      </div>
    </div>
  )
}
