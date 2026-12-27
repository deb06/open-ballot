import React, { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { toast } from '../../lib/toast'

interface Webhook {
  id: number
  url: string
  events: string
  active: number | boolean
  last_sent_at: string | null
  created_at: string
}

interface Delivery {
  id: number
  event: string
  response_code: number | null
  success: number | boolean
  error: string | null
  created_at: string
}

function WebhookDeliveries({ webhookId }: { webhookId: number }) {
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    api.get<{ deliveries: Delivery[] }>(`/api/admin/webhooks/${webhookId}/deliveries`)
      .then((response) => {
        if (!ignore) setDeliveries(Array.isArray(response?.deliveries) ? response.deliveries : [])
      })
      .catch((caught: any) => {
        if (!ignore) setError(caught?.message || 'Deliveries could not be loaded.')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => { ignore = true }
  }, [webhookId])

  if (loading) return <p className="type-meta text-text-secondary mt-2 mb-0">Loading deliveries…</p>
  if (error) return <p role="alert" className="type-meta text-[var(--danger)] mt-2 mb-0">{error}</p>
  if (deliveries.length === 0) return <p className="type-meta text-text-muted mt-2 mb-0">No deliveries recorded yet.</p>
  return (
    <div className="mt-2 space-y-2">
      {deliveries.map((delivery) => (
        <div key={delivery.id} className="rounded border border-[var(--line)] bg-[var(--panel-strong)] p-2 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-text">{delivery.event}</span>
            <span className={`status-tag ${delivery.success ? 'status-tag-open' : 'status-tag-closed'}`}>{delivery.success ? 'Success' : 'Failed'}{delivery.response_code ? ` · ${delivery.response_code}` : ''}</span>
          </div>
          <p className="type-meta text-text-muted mt-1 mb-0">{delivery.created_at}{delivery.error ? ` · ${delivery.error}` : ''}</p>
        </div>
      ))}
    </div>
  )
}

export default function AdminWebhooks() {
  const [webhooks, setWebhooks] = useState<Webhook[]>([])
  const [url, setUrl] = useState('')
  const [events, setEvents] = useState('vote.cast')
  const [secret, setSecret] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get<{ webhooks: Webhook[] }>('/api/admin/webhooks')
      setWebhooks(Array.isArray(response?.webhooks) ? response.webhooks : [])
    } catch (caught: any) {
      setError(caught?.message || 'Webhooks could not be loaded.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  const createWebhook = async (event: React.FormEvent) => {
    event.preventDefault()
    setCreating(true)
    try {
      const response = await api.post<{ secret: string }>('/api/admin/webhooks', { url, events })
      setSecret(response.secret)
      setUrl('')
      toast('Webhook created.', 'success')
      await load()
    } catch (caught: any) {
      toast(caught?.message || 'Could not create webhook.', 'error')
    } finally {
      setCreating(false)
    }
  }

  const removeWebhook = async (id: number) => {
    try {
      await api.delete(`/api/admin/webhooks/${id}`)
      toast('Webhook deleted.', 'success')
      await load()
    } catch (caught: any) {
      toast(caught?.message || 'Could not delete webhook.', 'error')
    }
  }

  return (
    <div className="px-4 lg:px-0 py-8">
      <header className="mb-8">
        <p className="eyebrow">Administration</p>
        <h1 className="type-display text-text mb-3">Webhooks</h1>
        <p className="type-card text-text-secondary">Send signed event notifications to your endpoints.</p>
      </header>

      <form onSubmit={createWebhook} className="surface-quiet mb-8 space-y-4">
        <h2 className="type-h3 text-text mb-0">Add webhook</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="field"><label htmlFor="webhook-url">Endpoint URL</label><input id="webhook-url" type="url" className="input" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://example.com/hook" required /></div>
          <div className="field"><label htmlFor="webhook-events">Events</label><input id="webhook-events" className="input" value={events} onChange={(event) => setEvents(event.target.value)} placeholder="vote.cast" /></div>
        </div>
        <button type="submit" className="btn btn-primary btn-sm" disabled={creating}>{creating ? 'Creating…' : 'Create webhook'}</button>
        {secret && <div role="status" className="form-success">Signing secret (shown once): <code className="break-all">{secret}</code></div>}
      </form>

      {loading ? <div className="surface-secondary type-card text-text-secondary">Loading webhooks…</div> : error ? <div role="alert" className="form-error">{error}</div> : webhooks.length === 0 ? <div className="surface-secondary type-card text-text-secondary">No webhooks configured.</div> : (
        <div className="space-y-3">
          {webhooks.map((webhook) => (
            <article key={webhook.id} className="surface-secondary flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="min-w-0">
                <h2 className="type-h3 text-text mb-1 break-all">{webhook.url}</h2>
                <p className="type-meta text-text-secondary mb-0">{webhook.events} · {webhook.active ? 'Active' : 'Inactive'}{webhook.last_sent_at ? ` · last sent ${webhook.last_sent_at}` : ''}</p>
                <details className="mt-2">
                  <summary className="type-meta text-text-muted cursor-pointer">Delivery history</summary>
                  <WebhookDeliveries webhookId={webhook.id} />
                </details>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => void removeWebhook(webhook.id)}>Delete</button>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
