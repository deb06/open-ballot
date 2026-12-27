import React, { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { describeAuditAction, formatAuditTime } from '../../lib/audit-timeline.mjs'

interface AuditEntry {
  id: number
  action: string
  details: unknown
  ip: string | null
  created_at: string
  actor_name: string | null
}

export default function AdminAudit() {
  const [entries, setEntries] = useState<AuditEntry[]>([])
  const [total, setTotal] = useState(0)
  const [action, setAction] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState(false)

  const load = async (filter = action) => {
    setLoading(true)
    setError('')
    try {
      const query = new URLSearchParams({ limit: '100' })
      if (filter.trim()) query.set('action', filter.trim())
      const response = await api.get<{ total: number; entries: AuditEntry[] }>(`/api/admin/audit?${query.toString()}`)
      setEntries(Array.isArray(response?.entries) ? response.entries : [])
      setTotal(Number(response?.total ?? 0))
    } catch (caught: any) {
      setError(caught?.message || 'Audit log could not be loaded.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load('') }, [])

  const exportLog = async () => {
    setExporting(true)
    try {
      const response = await api.get<{ content: string }>('/api/admin/audit/export')
      const blob = new Blob([response.content || ''], { type: 'text/plain;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'open-ballot-audit-log.txt'
      anchor.click()
      URL.revokeObjectURL(url)
    } catch (caught: any) {
      setError(caught?.message || 'Could not export the audit log.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="px-4 lg:px-0 py-8">
      <header className="mb-8">
        <p className="eyebrow">Administration</p>
        <h1 className="type-display text-text mb-3">Audit log</h1>
        <p className="type-card text-text-secondary">Administrative and ballot events in your scope. {total} entries.</p>
      </header>

      <div className="flex flex-wrap gap-2 mb-6">
        <form onSubmit={(event) => { event.preventDefault(); void load(action) }} className="flex flex-wrap gap-2">
          <input className="input max-w-xs" value={action} onChange={(event) => setAction(event.target.value)} placeholder="Filter action, e.g. vote.cast" aria-label="Filter audit action" />
          <button type="submit" className="btn btn-outline btn-sm">Filter</button>
        </form>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void exportLog()} disabled={exporting}>{exporting ? 'Exporting…' : 'Export log'}</button>
      </div>

      {loading ? <div className="surface-secondary type-card text-text-secondary">Loading audit log…</div> : error ? <div role="alert" className="form-error">{error}</div> : entries.length === 0 ? <div className="surface-secondary type-card text-text-secondary">No audit entries found.</div> : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <article key={entry.id} className="surface-quiet">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="type-h3 text-text mb-1">{describeAuditAction(entry.action)}</h2>
                  <p className="type-meta text-text-secondary mb-0">{entry.actor_name || 'system'} · {formatAuditTime(entry.created_at)}{entry.ip ? ` · ${entry.ip}` : ''}</p>
                </div>
                <code className="type-meta text-text-muted">{entry.action}</code>
              </div>
              {entry.details && (
                <details className="mt-3">
                  <summary className="type-meta text-text-muted cursor-pointer">Details</summary>
                  <pre className="mt-2 overflow-x-auto rounded border border-[var(--line)] bg-[var(--input-bg)] p-3 text-xs text-text-secondary whitespace-pre-wrap break-words">{JSON.stringify(entry.details, null, 2)}</pre>
                </details>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
