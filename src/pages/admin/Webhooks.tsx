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
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => void removeWebhook(webhook.id)}>Delete</button>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
