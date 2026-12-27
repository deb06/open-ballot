import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import { formatElectionDate } from '../../lib/election-list.mjs'
import { getElectionReadiness, getResultsVisibilityLabel } from '../../lib/election-readiness.mjs'

interface AdminElection {
  id: number
  title: string
  description: string | null
  status: string
  resultsVisibility: string
  opensAt: string | null
  closesAt: string | null
  candidateCount: number
  registeredVoters: number
  totalVotes: number
}

export default function AdminElections() {
  const [elections, setElections] = useState<AdminElection[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError('')

    api.get<{ elections: AdminElection[] }>('/api/admin/elections')
      .then((response) => {
        if (!Array.isArray(response?.elections)) {
          throw new Error('The admin election list could not be read. Please try again.')
        }
        if (!ignore) setElections(response.elections)
      })
      .catch((caught: unknown) => {
        if (!ignore) setError(caught instanceof Error ? caught.message : 'Elections are unavailable right now.')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [retryKey])

  return (
    <div className="px-4 lg:px-0 py-8">
      <header className="max-w-3xl mb-8">
        <p className="eyebrow">ADMINISTRATION</p>
        <h1 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.08] tracking-[-0.03em] text-text mb-3">
          Elections
        </h1>
        <p className="text-text-secondary">
          Review draft readiness before opening a ballot. The server still enforces candidate and date requirements.
        </p>
      </header>

      {loading ? (
        <div role="status" aria-live="polite" className="rounded-lg border border-[var(--line)] bg-[var(--panel)] p-6 text-text-secondary">
          Loading elections…
        </div>
      ) : error ? (
        <section role="alert" className="rounded-lg border border-[var(--line)] bg-[var(--panel)] p-6">
          <h2 className="text-xl font-semibold text-text mb-2">Elections could not be loaded</h2>
          <p className="text-text-secondary">{error}</p>
          <button type="button" className="btn btn-outline btn-sm mt-2" onClick={() => setRetryKey((current) => current + 1)}>
            Try again
          </button>
        </section>
      ) : elections.length === 0 ? (
        <section className="rounded-lg border border-[var(--line)] bg-[var(--panel)] px-6 py-12 text-center">
          <h2 className="font-display text-2xl text-text mb-2">No elections yet</h2>
          <p className="text-text-secondary mb-0">Draft and published elections will appear here.</p>
        </section>
      ) : (
        <section aria-label="Admin elections" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {elections.map((election) => {
            const readiness = getElectionReadiness(election)
            const opens = formatElectionDate(election.opensAt)
            const closes = formatElectionDate(election.closesAt)
            return (
              <article key={election.id} className="flex min-w-0 flex-col gap-4 rounded-lg border border-[var(--line)] bg-[var(--panel)] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-display text-xl leading-snug text-text mb-1 break-words">{election.title}</h2>
                    <p className="text-sm text-text-secondary mb-0">{election.description?.trim() || 'No description provided.'}</p>
                  </div>
                  <span className="rounded border border-[var(--line-strong)] px-2 py-1 text-xs font-bold uppercase tracking-[0.06em] text-text-secondary">
                    {election.status}
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-4 text-sm">
                  <div>
                    <dt className="text-text-muted">Candidates</dt>
                    <dd className="font-semibold text-text tabular-nums">{election.candidateCount}</dd>
                  </div>
                  <div>
                    <dt className="text-text-muted">Ballots cast</dt>
                    <dd className="font-semibold text-text tabular-nums">{election.totalVotes}</dd>
                  </div>
                  <div>
                    <dt className="text-text-muted">Opens</dt>
                    <dd className="text-text-secondary">{opens || 'Not set'}</dd>
                  </div>
                  <div>
                    <dt className="text-text-muted">Closes</dt>
                    <dd className="text-text-secondary">{closes || 'Not set'}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-text-muted">Results</dt>
                    <dd className="text-text-secondary">{getResultsVisibilityLabel(election.resultsVisibility)}</dd>
                  </div>
                </dl>

                <section aria-label={`Readiness checklist for ${election.title}`} className="rounded border border-[var(--line)] bg-[var(--panel-strong)] p-4">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <h3 className="text-sm font-semibold text-text mb-0">Readiness checklist</h3>
                    <span className={`text-xs font-bold ${readiness.ready ? 'text-[var(--success)]' : 'text-[var(--accent-bright)]'}`}>
                      {readiness.completed}/{readiness.total} ready
                    </span>
                  </div>
                  <ul className="space-y-2 mb-0">
                    {readiness.items.map((item) => (
                      <li key={item.key} className="flex items-start gap-2 text-sm">
                        <span aria-hidden="true" className={item.ready ? 'text-[var(--success)]' : 'text-text-muted'}>{item.ready ? '✓' : '○'}</span>
                        <span className={item.ready ? 'text-text-secondary' : 'text-text-muted'}>{item.label}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <Link to={`/election/${election.id}`} className="btn btn-outline btn-sm self-start">
                  View election
                </Link>
              </article>
            )
          })}
        </section>
      )}
    </div>
  )
}
