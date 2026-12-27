import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { formatElectionDate } from '../lib/election-list.mjs'

interface ArchiveResult {
  id: number
  title: string
  closedAt: string | null
  totalVotes: number
  results: {
    candidates: { id: number; name: string; party: string; votes: number; share: number }[]
    totalVotes: number
  } | null
}

export default function Archive() {
  const [elections, setElections] = useState<ArchiveResult[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    api.get<{ elections: ArchiveResult[] }>('/api/archive')
      .then((response) => {
        if (!ignore) setElections(Array.isArray(response?.elections) ? response.elections : [])
      })
      .catch((caught: any) => {
        if (!ignore) setError(caught?.message || 'The results archive is unavailable right now.')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => { ignore = true }
  }, [])

  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <header className="max-w-3xl mb-8">
        <p className="eyebrow">Published outcomes</p>
        <h1 className="type-display text-text mb-4">Results archive</h1>
        <p className="type-body text-text-secondary">Final tallies from every published election whose results are public.</p>
      </header>

      {loading ? (
        <div role="status" className="surface-secondary type-card text-text-secondary">Loading archive…</div>
      ) : error ? (
        <div role="alert" className="surface-quiet"><p className="type-card text-text-secondary mb-0">{error}</p></div>
      ) : elections.length === 0 ? (
        <div className="surface-secondary text-center px-6 py-12">
          <h2 className="type-h3 text-text mb-2">No published results yet</h2>
          <p className="type-card text-text-secondary mb-0">Closed elections with public results will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {elections.map((election) => (
            <article key={election.id} className="surface-primary">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <h2 className="type-h3 text-text mb-1">{election.title}</h2>
                  <p className="type-meta text-text-muted mb-0">
                    {formatElectionDate(election.closedAt) ? `Closed ${formatElectionDate(election.closedAt)}` : 'Closed'} · {election.totalVotes} ballots
                  </p>
                </div>
                <Link to={`/election/${election.id}`} className="btn btn-outline btn-sm">View election</Link>
              </div>
              {election.results?.candidates?.length ? (
                <div className="space-y-3">
                  {election.results.candidates.map((candidate) => (
                    <div key={candidate.id}>
                      <div className="flex items-center justify-between gap-3 mb-1">
                        <span className="text-text">{candidate.name}</span>
                        <span className="figure type-meta text-text-secondary">{candidate.votes} · {candidate.share}%</span>
                      </div>
                      <div className="progress-track"><div className="progress-fill" style={{ width: `${Math.max(0, Math.min(100, candidate.share))}%` }} /></div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="type-card text-text-secondary mb-0">No candidate breakdown was published.</p>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
