import React, { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { describeAuditAction, formatAuditTime, shortAuditHash } from '../lib/audit-timeline.mjs'

interface AuditEntry {
  id: number
  createdAt: string
  actor: string
  action: string
  details: string
  hash: string
}

interface AuditChainResponse {
  entries: AuditEntry[]
  head: string
  algorithm: string
}

export default function AuditChain() {
  const [entries, setEntries] = useState<AuditEntry[]>([])
  const [head, setHead] = useState('')
  const [algorithm, setAlgorithm] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError('')

    api.get<AuditChainResponse>('/api/audit/chain')
      .then((response) => {
        if (!Array.isArray(response?.entries)) {
          throw new Error('The audit chain could not be read. Please try again.')
        }
        if (!ignore) {
          setEntries(response.entries)
          setHead(typeof response.head === 'string' ? response.head : '')
          setAlgorithm(typeof response.algorithm === 'string' ? response.algorithm : '')
        }
      })
      .catch((caught: unknown) => {
        if (!ignore) setError(caught instanceof Error ? caught.message : 'The audit chain is unavailable right now.')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [retryKey])

  return (
    <main className="max-w-5xl mx-auto px-4 py-10 lg:py-14">
      <header className="max-w-3xl mb-8">
        <p className="eyebrow">PUBLIC AUDIT CHAIN</p>
        <h1 className="font-display text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.05] tracking-[-0.035em] text-text mb-4">
          Every event, in order
        </h1>
        <p className="text-text-secondary text-lg max-w-[62ch]">
          Each audit event is chained to the one before it. The timeline shows what happened and the hash that links it to the chain.
        </p>
      </header>

      {loading ? (
        <div role="status" aria-live="polite" className="rounded-lg border border-[var(--line)] bg-[var(--panel)] p-6 text-text-secondary">
          Loading audit chain…
        </div>
      ) : error ? (
        <section role="alert" className="rounded-lg border border-[var(--line)] bg-[var(--panel)] p-6">
          <h2 className="text-xl font-semibold text-text mb-2">Audit chain could not be loaded</h2>
          <p className="text-text-secondary">{error}</p>
          <button type="button" className="btn btn-outline btn-sm mt-2" onClick={() => setRetryKey((current) => current + 1)}>
            Try again
          </button>
        </section>
      ) : entries.length === 0 ? (
        <section className="rounded-lg border border-[var(--line)] bg-[var(--panel)] px-6 py-12 text-center">
          <h2 className="font-display text-2xl text-text mb-2">No audit events yet</h2>
          <p className="text-text-secondary mb-0">Events will appear here as the platform records activity.</p>
        </section>
      ) : (
        <>
          <section aria-label="Audit chain summary" className="rounded-lg border border-[var(--line)] bg-[var(--panel)] p-5 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-text-faint uppercase mb-1">Events</p>
                <p className="text-text font-semibold tabular-nums mb-0">{entries.length}</p>
              </div>
              <div>
                <p className="text-xs text-text-faint uppercase mb-1">Algorithm</p>
                <p className="text-text font-semibold mb-0">{algorithm || 'HMAC-SHA256'}</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-text-faint uppercase mb-1">Chain head</p>
                <p className="text-text font-mono text-xs break-all mb-0" title={head}>{head || 'Not available'}</p>
              </div>
            </div>
          </section>

          <ol className="space-y-3" aria-label="Audit events in chronological order">
            {entries.map((entry) => (
              <li key={entry.id} className="rounded-lg border border-[var(--line)] bg-[var(--panel)] p-4">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-xs font-bold uppercase tracking-[0.06em] text-[var(--accent-bright)]">
                        {describeAuditAction(entry.action)}
                      </span>
                      <span className="text-xs text-text-muted">by {entry.actor || 'system'}</span>
                    </div>
                    <p className="text-sm text-text-secondary mb-0">{formatAuditTime(entry.createdAt)}</p>
                  </div>
                  <div className="min-w-0 md:text-right">
                    <p className="text-xs text-text-faint uppercase mb-1">Event hash</p>
                    <code className="text-xs text-text-secondary break-all" title={entry.hash}>{shortAuditHash(entry.hash, 20)}</code>
                  </div>
                </div>
                {entry.details && entry.details !== '{}' && (
                  <details className="mt-3">
                    <summary className="text-xs text-text-muted cursor-pointer">Technical details</summary>
                    <pre className="mt-2 overflow-x-auto rounded border border-[var(--line)] bg-[var(--input-bg)] p-3 text-xs text-text-secondary whitespace-pre-wrap break-words">{entry.details}</pre>
                  </details>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
    </main>
  )
}
