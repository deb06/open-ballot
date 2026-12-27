import React, { useEffect, useState } from 'react'
import { api } from '../lib/api'

interface StatusCheck {
  name: string
  ok: boolean
  info?: string
}

interface StatusResponse {
  status: string
  checks: StatusCheck[]
  time: string
}

export default function Status() {
  const [status, setStatus] = useState<StatusResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    api.get<StatusResponse>('/api/status')
      .then((response) => {
        if (!ignore) setStatus(response)
      })
      .catch((caught: any) => {
        if (!ignore) setError(caught?.message || 'Status is unavailable right now.')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => { ignore = true }
  }, [])

  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <header className="mb-8">
        <p className="eyebrow">Service status</p>
        <h1 className="type-display text-text mb-4">Open Ballot status</h1>
        <p className="type-body text-text-secondary">Current health of the application and its dependencies.</p>
      </header>

      {loading ? (
        <div role="status" className="surface-secondary type-card text-text-secondary">Checking services…</div>
      ) : error ? (
        <div role="alert" className="surface-quiet"><p className="type-card text-text-secondary mb-0">{error}</p></div>
      ) : status ? (
        <div className="space-y-4">
          <div className="surface-primary">
            <p className="type-meta text-text-muted uppercase mb-1">Overall</p>
            <p className={`type-h3 mb-0 ${status.status === 'operational' ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>{status.status}</p>
          </div>
          <div className="space-y-3">
            {status.checks.map((check) => (
              <div key={check.name} className="surface-secondary flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-text mb-0">{check.name}</p>
                  {check.info && <p className="type-meta text-text-muted mb-0">{check.info}</p>}
                </div>
                <span className={`status-tag ${check.ok ? 'status-tag-open' : 'status-tag-closed'}`}>{check.ok ? 'Operational' : 'Unavailable'}</span>
              </div>
            ))}
          </div>
          <p className="type-meta text-text-muted">Checked {new Date(status.time).toLocaleString()}</p>
        </div>
      ) : null}
    </main>
  )
}
