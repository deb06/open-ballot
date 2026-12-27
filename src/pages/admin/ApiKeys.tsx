import React, { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { toast } from '../../lib/toast'

interface ApiKey {
  id: number
  name: string
  prefix: string
  last_used_at: string | null
  created_at: string
  revoked_at: string | null
}

export default function AdminApiKeys() {
  const [keys, setKeys] = useState<ApiKey[]>([])
  const [name, setName] = useState('')
  const [issuedKey, setIssuedKey] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get<{ keys: ApiKey[] }>('/api/admin/api-keys')
      setKeys(Array.isArray(response?.keys) ? response.keys : [])
    } catch (caught: any) {
      setError(caught?.message || 'API keys could not be loaded.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  const createKey = async (event: React.FormEvent) => {
    event.preventDefault()
    setCreating(true)
    try {
      const response = await api.post<{ key: string }>('/api/admin/api-keys', { name })
      setIssuedKey(response.key)
      setName('')
      toast('API key created.', 'success')
      await load()
    } catch (caught: any) {
      toast(caught?.message || 'Could not create API key.', 'error')
    } finally {
      setCreating(false)
    }
  }

  const revokeKey = async (id: number) => {
    try {
      await api.delete(`/api/admin/api-keys/${id}`)
      toast('API key revoked.', 'success')
      await load()
    } catch (caught: any) {
      toast(caught?.message || 'Could not revoke API key.', 'error')
    }
  }

  return (
    <div className="px-4 lg:px-0 py-8">
      <header className="mb-8">
        <p className="eyebrow">Administration</p>
        <h1 className="type-display text-text mb-3">API keys</h1>
        <p className="type-card text-text-secondary">Create and revoke keys for the public API.</p>
      </header>

      <form onSubmit={createKey} className="surface-quiet mb-8 space-y-4">
        <h2 className="type-h3 text-text mb-0">Create API key</h2>
        <div className="field max-w-md"><label htmlFor="api-key-name">Key name</label><input id="api-key-name" className="input" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={80} /></div>
        <button type="submit" className="btn btn-primary btn-sm" disabled={creating}>{creating ? 'Creating…' : 'Create key'}</button>
        {issuedKey && <div role="status" className="form-success">Key (shown once): <code className="break-all">{issuedKey}</code></div>}
      </form>

      {loading ? <div className="surface-secondary type-card text-text-secondary">Loading API keys…</div> : error ? <div role="alert" className="form-error">{error}</div> : keys.length === 0 ? <div className="surface-secondary type-card text-text-secondary">No API keys yet.</div> : (
        <div className="space-y-3">
          {keys.map((key) => (
            <article key={key.id} className="surface-secondary flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h2 className="type-h3 text-text mb-1">{key.name}</h2>
                <p className="type-meta text-text-secondary mb-0"><code>{key.prefix}…</code> · {key.revoked_at ? 'Revoked' : 'Active'}{key.last_used_at ? ` · last used ${key.last_used_at}` : ''}</p>
              </div>
              {!key.revoked_at && <button type="button" className="btn btn-ghost btn-sm" onClick={() => void revokeKey(key.id)}>Revoke</button>}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
