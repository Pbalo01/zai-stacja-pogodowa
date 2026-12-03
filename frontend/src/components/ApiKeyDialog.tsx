import { useId, useLayoutEffect, useRef, useState } from 'react'

interface ApiKeyDialogProps {
  sensorName: string
  apiKey: string | null
  onClose: () => void
}

export function ApiKeyDialog({ sensorName, apiKey, onClose }: ApiKeyDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [copyStatus, setCopyStatus] = useState<string | null>(null)
  const titleId = useId()
  const warningId = useId()

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) {
      return
    }
    if (apiKey && !dialog.open) {
      dialog.showModal()
      inputRef.current?.focus()
      inputRef.current?.select()
    } else if (!apiKey && dialog.open) {
      dialog.close()
    }
  }, [apiKey])

  async function copy() {
    if (!apiKey) {
      return
    }
    try {
      await navigator.clipboard.writeText(apiKey)
      setCopyStatus('Skopiowano klucz do schowka.')
    } catch {
      inputRef.current?.focus()
      inputRef.current?.select()
      setCopyStatus('Nie udało się skopiować automatycznie. Klucz jest zaznaczony – skopiuj go skrótem Ctrl+C.')
    }
  }

  function close() {
    setCopyStatus(null)
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby={titleId}
      aria-describedby={warningId}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
    >
      <h2 id={titleId}>Klucz API czujnika „{sensorName}”</h2>
      <p id={warningId} className="warning">
        <strong>Zapisz ten klucz teraz.</strong> Nie zostanie pokazany ponownie – serwer przechowuje tylko jego skrót. Bez klucza
        czujnik nie prześle wyników; w razie utraty trzeba zarejestrować czujnik od nowa.
      </p>
      <div className="field">
        <label htmlFor="api-key">Klucz API</label>
        <div className="key-row">
          <input ref={inputRef} id="api-key" className="key-input" value={apiKey ?? ''} readOnly onFocus={(e) => e.currentTarget.select()} />
          <button type="button" className="button" onClick={copy}>
            Kopiuj
          </button>
        </div>
      </div>
      <p className="status-message" role="status">
        {copyStatus}
      </p>
      <div className="dialog-actions">
        <button type="button" className="button button-secondary" onClick={close}>
          Zapisałem klucz, zamknij
        </button>
      </div>
    </dialog>
  )
}
