import React, { useState, useEffect } from 'react'
import { api } from '../lib/api'
import { toast } from '../lib/toast'
import { useAuth } from '../lib/auth'
import { Link, useParams } from 'react-router-dom'
import { canUserVoteInElection, formatElectionDate, hydrateElectionDetail } from '../lib/election-list.mjs'
import { addRanking, moveRanking, removeRanking } from '../lib/ranking.mjs'

interface Candidate {
  id: number
  name: string
  party: string
  bio: string | null
}

interface Election {
  id: number
  title: string
  description: string | null
  status: string
  resultsVisibility: string
  maxChoices: number
  ballotType: string
  kind: string
  organizationId: number | null
  candidateCount: number
  createdBy: number | null
  createdAt: string | null
  updatedAt: string | null
  candidates: Candidate[]
  totalVotes: number
  registeredVoters: number
  hasVoted: boolean
  resultsVisible: boolean
  results?: {
    candidates: { id: number; name: string; party: string; votes: number; share: number }[]
    totalVotes: number
  }
}

interface IrvRound {
  counts: { id: number; name: string; votes: number }[]
  total: number
}

export default function ElectionDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [election, setElection] = useState<Election | null>(null)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [ranking, setRanking] = useState<number[]>([])
  const [receipt, setReceipt] = useState('')
  const [irv, setIrv] = useState<{ rounds: IrvRound[]; winner: string | null } | null>(null)
  const [loadError, setLoadError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!id) return
    let ignore = false
    setLoadError('')
    setIrv(null)
    api.get(`/api/elections/${id}`).then((data: any) => {
      const detail = hydrateElectionDetail(data)
      if (!detail) throw new Error('The election details could not be read. Please try again.')
      if (!ignore) setElection(detail as Election)
      if (detail.ballotType === 'ranked' && detail.resultsVisible) {
        api.get(`/api/elections/${id}/irv`).then((result) => {
          if (!ignore) setIrv(result)
        }).catch(() => {})
      }
    }).catch((err: any) => {
      if (!ignore) {
        setLoadError(err.message || 'Failed to load election')
        toast(err.message || 'Failed to load election', 'error')
      }
    })
    return () => { ignore = true }
  }, [id])

  const isMulti = election?.maxChoices && election.maxChoices > 1
  const isRanked = election?.ballotType === 'ranked'
  const canVote = canUserVoteInElection(election, user)

  const toggleCandidate = (id: number) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else if (isMulti || !next.size) {
        next.add(id)
      } else {
        next.clear()
        next.add(id)
      }
      return next
    })
  }

  const addCandidateToRanking = (candidateId: number) => {
    setRanking((current) => addRanking(current, candidateId))
  }

  const removeCandidateFromRanking = (candidateId: number) => {
    setRanking((current) => removeRanking(current, candidateId))
  }

  const moveCandidateInRanking = (candidateId: number, direction: -1 | 1) => {
    setRanking((current) => moveRanking(current, candidateId, direction))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const ordered = isRanked ? ranking : Array.from(selected)
    if (!ordered.length) {
      toast(isRanked ? 'Rank at least one candidate' : 'Please select at least one candidate', 'error')
      return
    }
    setSubmitting(true)
    try {
      const result = await api.post<{ receipt?: string }>(`/api/elections/${id}/vote`, { candidateIds: ordered })
      if (result?.receipt) setReceipt(result.receipt)
      setElection((current) => current ? { ...current, hasVoted: true } : current)
      toast('Ballot cast successfully!', 'success')
    } catch (err: any) {
      toast(err.message || 'Failed to cast ballot', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (!election) {
    return (
      <div className="max-w-lg mx-auto py-8">
        <div className="surface-quiet">
          {loadError ? (
            <>
              <h1 className="type-h3 text-text mb-2">Election could not be loaded</h1>
              <p className="type-card text-text-secondary">{loadError}</p>
              <Link to="/elections" className="btn btn-outline btn-sm">Browse elections</Link>
            </>
          ) : (
            <p className="text-text-secondary mb-0">Loading election…</p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="px-4 lg:px-0 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="rounded-lg bg-[var(--panel)] border border-[var(--line)] p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-2xl font-semibold text-text">{election.title}</h1>
              <p className="text-text-secondary">{election.description || 'No description provided.'}</p>
            </div>
            <span className={`status-tag ${election.status === 'open' ? 'status-tag-open' : election.status === 'scheduled' ? 'status-tag-scheduled' : 'status-tag-closed'}`}>
              {election.status}
            </span>
          </div>
          <div className="flex gap-4 mb-6">
            <span className="text-sm text-text-muted">{election.totalVotes} ballots cast</span>
            <span className="text-sm text-text-muted">{election.registeredVoters} registered voters</span>
            <span className="text-sm text-text-muted">{election.candidateCount} candidates</span>
          </div>

          {election.status === 'scheduled' && (
            <div className="rounded-lg bg-[var(--panel-strong)] border border-[var(--line)] p-4">
              <p className="text-text-secondary">Voting has not opened yet. It opens on {formatElectionDate(election.opensAt) || 'a date to be announced'}.</p>
            </div>
          )}

          {election.status === 'closed' && (
            <div className="rounded-lg bg-[var(--panel-strong)] border border-[var(--line)] p-4">
              <p className="text-text-secondary">Voting is closed for this election.</p>
            </div>
          )}

          {election.resultsVisible && election.results?.candidates?.length ? (
            <section aria-label="Election results" className="mt-6 border-t border-[var(--line)] pt-6">
              <h2 className="type-h3 text-text mb-4">Results</h2>
              <div className="space-y-4">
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
              {irv?.rounds?.length ? (
                <div className="mt-6">
                  <h3 className="type-h3 text-text mb-3">Ranked-choice rounds</h3>
                  <div className="space-y-3">
                    {irv.rounds.map((round, index) => (
                      <div key={index} className="rounded border border-[var(--line)] p-3">
                        <p className="type-meta text-text-muted mb-2">Round {index + 1} · {round.total} active ballots</p>
                        <div className="space-y-1">
                          {round.counts.map((count) => (
                            <div key={count.id} className="flex items-center justify-between gap-3 text-sm">
                              <span className="text-text-secondary">{count.name}</span>
                              <span className="figure text-text">{count.votes}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  {irv.winner && <p className="type-card text-text mt-3 mb-0">Winner: <strong>{irv.winner}</strong></p>}
                </div>
              ) : null}
            </section>
          ) : null}

          {receipt && (
            <section className="surface-primary receipt-confirm mt-6" aria-live="polite">
              <p className="eyebrow">Ballot cast</p>
              <h2 className="type-h2 text-text mb-2">Keep this receipt</h2>
              <p className="type-card text-text-secondary">
                This code proves your ballot was counted without revealing how you voted. Save it somewhere safe.
              </p>
              <p className="font-mono text-xl sm:text-2xl font-semibold text-accent-bright break-all my-4">{receipt}</p>
              <Link to={`/verify?code=${encodeURIComponent(receipt)}`} className="btn btn-primary btn-sm">Verify this receipt</Link>
            </section>
          )}

          {election.status === 'open' && !election.hasVoted && !user && (
            <div role="status" className="mt-6 rounded-lg bg-[var(--panel-strong)] border border-[var(--line)] p-4">
              <p className="text-text-secondary mb-3">Sign in with an eligible voter account to cast your ballot.</p>
              <Link to="/login" className="btn btn-outline btn-sm">Sign in</Link>
            </div>
          )}

          {election.status === 'open' && !election.hasVoted && user && !canVote && (
            <div role="status" className="mt-6 rounded-lg bg-[var(--panel-strong)] border border-[var(--line)] p-4">
              <p className="text-text-secondary mb-0">You are not eligible to vote in this election. Organization elections are limited to eligible members; observer accounts cannot cast ballots.</p>
            </div>
          )}

          {election.status === 'open' && !election.hasVoted && canVote && (
            <div className="mt-6">
              <div className="mb-5 rounded-lg border border-[var(--line)] bg-[var(--panel-strong)] p-4">
                <h3 className="text-sm font-semibold text-text mb-1">Before you vote</h3>
                <p className="text-sm text-text-secondary mb-0">
                  Your vote is secret: your identity is recorded separately from your choices. Keep your receipt code after voting so you can verify your ballot later.
                </p>
              </div>
              <h3 className="text-sm font-semibold text-text mb-4">{isRanked ? 'Rank your choices' : 'Cast your ballot'}</h3>
              <form onSubmit={handleSubmit} className="space-y-3">
                {isRanked ? (
                  <>
                    <p className="text-sm text-text-secondary mb-2">
                      Use Rank to add a candidate, then move them up or down. Your first choice is rank 1.
                    </p>
                    <div className="space-y-3">
                      {election.candidates.map((candidate) => {
                        const rankIndex = ranking.indexOf(candidate.id)
                        const ranked = rankIndex >= 0
                        return (
                          <div key={candidate.id} className="rounded border border-[var(--line)] p-3">
                            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                              <div className="flex items-start gap-3 min-w-0">
                                <span aria-hidden="true" className={`flex h-7 w-7 flex-none items-center justify-center rounded-full border text-xs font-bold ${ranked ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-bright)]' : 'border-[var(--line-strong)] text-text-muted'}`}>
                                  {ranked ? rankIndex + 1 : '—'}
                                </span>
                                <div className="min-w-0">
                                  <div className="font-semibold text-text">{candidate.name}</div>
                                  {candidate.party && <span className="text-xs text-[var(--accent-bright)]">{candidate.party}</span>}
                                  {candidate.bio && <p className="text-xs text-text-muted mt-1 mb-0">{candidate.bio}</p>}
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-2 sm:justify-end">
                                {ranked ? (
                                  <>
                                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => moveCandidateInRanking(candidate.id, -1)} disabled={rankIndex === 0} aria-label={`Move ${candidate.name} up`}>↑</button>
                                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => moveCandidateInRanking(candidate.id, 1)} disabled={rankIndex === ranking.length - 1} aria-label={`Move ${candidate.name} down`}>↓</button>
                                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeCandidateFromRanking(candidate.id)} aria-label={`Remove ${candidate.name} from ranking`}>Remove</button>
                                  </>
                                ) : (
                                  <button type="button" className="btn btn-outline btn-sm" onClick={() => addCandidateToRanking(candidate.id)} aria-label={`Rank ${candidate.name}`}>Rank</button>
                                )}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                    <p role="status" className="text-xs text-text-muted mb-0">
                      {ranking.length ? `${ranking.length} candidate${ranking.length === 1 ? '' : 's'} ranked` : 'No candidates ranked yet.'}
                    </p>
                  </>
                ) : (
                  election.candidates.map((candidate) => (
                    <label key={candidate.id} className="flex items-start gap-3 rounded border border-[var(--line)] p-3 hover:bg-[var(--panel-strong)] cursor-pointer transition-all">
                      <input
                        type={isMulti ? 'checkbox' : 'radio'}
                        name="candidate"
                        value={candidate.id.toString()}
                        checked={selected.has(candidate.id)}
                        onChange={() => toggleCandidate(candidate.id)}
                        className="mt-1 rounded border-[var(--line-strong)] text-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                      />
                      <span className="min-w-0">
                        <span className="block font-semibold text-text">{candidate.name}</span>
                        {candidate.party && <span className="block text-xs text-[var(--accent-bright)]">{candidate.party}</span>}
                        {candidate.bio && <span className="block text-xs text-text-muted mt-1">{candidate.bio}</span>}
                      </span>
                    </label>
                  ))
                )}
                <button
                  type="submit"
                  className="w-full btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={(isRanked ? ranking.length === 0 : selected.size === 0) || submitting}
                >
                  {submitting ? 'Casting ballot…' : 'Cast ballot'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
