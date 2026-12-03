import { useRef, useState } from 'react'
import { apiRequest } from '../../api/client'
import type { Series } from '../../api/types'
import { useAuth } from '../../auth/useAuth'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { formatNumber } from '../../components/format'
import { SeriesForm } from '../../components/SeriesForm'
import { SeriesMarker } from '../../components/SeriesMarker'
import { usePageTitle } from '../../components/usePageTitle'
import { useApiData } from '../../hooks/useApiData'

export function SeriesAdminPage() {
  usePageTitle('Serie – Administracja')
  const { token } = useAuth()
  const series = useApiData<Series[]>('/api/series', token)
  const [editing, setEditing] = useState<Series | null>(null)
  const [formKey, setFormKey] = useState(0)
  const [status, setStatus] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<Series | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const listHeadingRef = useRef<HTMLHeadingElement>(null)

  function startEdit(item: Series) {
    setEditing(item)
    setStatus(null)
    requestAnimationFrame(() => {
      const field = document.getElementById('series-name')
      field?.scrollIntoView({ block: 'center' })
      field?.focus()
    })
  }

  function resetForm() {
    setEditing(null)
    setFormKey((n) => n + 1)
  }

  function handleSaved(saved: Series, created: boolean) {
    setStatus(created ? `Dodano serię „${saved.name}”.` : `Zapisano zmiany serii „${saved.name}”.`)
    resetForm()
    series.reload()
  }

  function askDelete(item: Series) {
    setDeleteError(null)
    setToDelete(item)
  }

  async function confirmDelete() {
    if (!toDelete) {
      return
    }
    setDeleting(true)
    setDeleteError(null)
    try {
      await apiRequest(`/api/series/${toDelete.id}`, { method: 'DELETE', token })
      setStatus(`Usunięto serię „${toDelete.name}” wraz z jej wynikami i czujnikami.`)
      if (editing?.id === toDelete.id) {
        resetForm()
      }
      setToDelete(null)
      series.reload()
      requestAnimationFrame(() => listHeadingRef.current?.focus())
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Nie udało się usunąć serii.')
    } finally {
      setDeleting(false)
    }
  }

  const list = series.data ?? []

  return (
    <div className="admin-grid">
      <section aria-labelledby="series-list-heading">
        <h2 id="series-list-heading" ref={listHeadingRef} tabIndex={-1}>
          Serie pomiarowe
        </h2>
        <p className="status-message" role="status">
          {status}
        </p>
        {series.loading && (
          <p className="status" role="status">
            Ładowanie serii…
          </p>
        )}
        {series.error && (
          <div className="error" role="alert">
            <p>{series.error}</p>
            <button type="button" className="button" onClick={series.reload}>
              Spróbuj ponownie
            </button>
          </div>
        )}
        {series.data && list.length === 0 && <p className="muted">Nie ma jeszcze żadnej serii. Dodaj pierwszą w formularzu.</p>}
        {list.length > 0 && (
          <div className="table-scroll" role="region" aria-labelledby="series-table-caption" tabIndex={0}>
            <table className="list-table">
              <caption id="series-table-caption">Serie ({list.length})</caption>
              <thead>
                <tr>
                  <th scope="col">Nazwa</th>
                  <th scope="col">Przedział</th>
                  <th scope="col">Akcje</th>
                </tr>
              </thead>
              <tbody>
                {list.map((item) => (
                  <tr key={item.id} className={editing?.id === item.id ? 'is-editing' : undefined}>
                    <th scope="row">
                      <span className="th-series">
                        <SeriesMarker color={item.color} icon={item.icon} />
                        {item.name}
                      </span>
                    </th>
                    <td className="numeric">
                      {formatNumber(item.minValue)} – {formatNumber(item.maxValue)}
                      {item.unit && <span className="muted"> {item.unit}</span>}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="button button-secondary button-small"
                          onClick={() => startEdit(item)}
                          aria-label={`Edytuj serię ${item.name}`}
                        >
                          Edytuj
                        </button>
                        <button
                          type="button"
                          className="button button-danger-outline button-small"
                          onClick={() => askDelete(item)}
                          aria-label={`Usuń serię ${item.name}`}
                        >
                          Usuń
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-label={editing ? 'Edycja serii' : 'Dodawanie serii'}>
        <SeriesForm key={editing ? `edit-${editing.id}` : `new-${formKey}`} series={editing} token={token} onSaved={handleSaved} onCancel={resetForm} />
      </section>

      <ConfirmDialog
        open={toDelete !== null}
        title="Usunąć serię?"
        confirmLabel="Usuń serię"
        busy={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        <p>
          Seria <strong>„{toDelete?.name}”</strong> zostanie usunięta razem ze <strong>wszystkimi jej wynikami</strong> i{' '}
          <strong>przypisanymi czujnikami</strong> (ich klucze API przestaną działać). Tej operacji nie można cofnąć.
        </p>
      </ConfirmDialog>
    </div>
  )
}
