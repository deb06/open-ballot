import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { toast } from '../../lib/toast'
import { formatElectionDate } from '../../lib/election-list.mjs'

interface PollCandidate {
  id: number
  name: string
  party: string
  votes?: number
  share?: number
}

interface Poll {
  id: number
  title: string
  description: string | null
  status: string
  slug: string
  closesAt: string | null
  totalVotes: number
  hasVoted: boolean
  resultsVisible: boolean
  results?: {
    candidates: PollCandidate[]
    totalVotes: number
  }
}

export default function PollDetail() {
  const { slug } = useParams()
  const [poll, setPoll] = useState<Poll | null>(null)
  const [candidates, setCandidates] = useState<PollCandidate[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [receipt, setReceipt] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    if (!slug) return
    setLoading(true)
    setError('')
    api.get<{ poll: Poll; candidates: PollCandidate[] }>(`/api/polls/${encodeURIComponent(slug)}`)
      .then((response) => {
        if (!ignore) {
          setPoll(response.poll)
          setCandidates(Array.isArray(response.candidates) ? response.candidates : [])
        }
      })
      .catch((caught: any) => {
        if (!ignore) setError(caught?.message || 'Poll not found.')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => { ignore = true }
  }, [slug])

  const handleVote = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!selected || !slug) return
    setSubmitting(true)
    try {
      const response = await api.post<{ receipt?: string }>(`/api/polls/${encodeURIComponent(slug)}/vote`, { candidateId: selected })
      if (response?.receipt) setReceipt(response.receipt)
      setPoll((current) => current ? { ...current, hasVoted: true } : current)
      toast('Vote recorded.', 'success')
    } catch (caught: any) {
      toast(caught?.message || 'Could not record your vote.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="max-w-3xl mx-auto py-8"><div className="surface-secondary type-card text-text-secondary">Loading poll…</div></div>
  }

  if (error || !poll) {
    return (
      <div className="max-w-3xl mx-auto py-8">
        <div className="surface-quiet">
          <h1 className="type-h2 text-text mb-2">Poll not found</h1>
          <p className="type-card text-text-secondary">{error || 'That poll could not be found.'}</p>
          <Link to="/elections" className="btn btn-outline btn-sm">Browse elections</Link>
        </div>
      </div>
    )
  }

  const results = poll.results
  const closes = formatElectionDate(poll.closesAt)

  return (
    <div className="max-w-3xl mx-auto py-8">
      <div className="surface-quiet">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <p className="eyebrow">Public poll</p>
            <h1 className="type-h2 text-text mb-2">{poll.title}</h1>
            <p className="type-card text-text-secondary mb-0">{poll.description || 'No description provided.'}</p>
          </div>
          <span className={`status-tag ${poll.status === 'open' ? 'status-tag-open' : poll.status === 'scheduled' ? 'status-tag-scheduled' : 'status-tag-closed'}`}>{poll.status}</span>
        </div>

        <div className="flex flex-wrap gap-4 type-meta text-text-muted mb-6">
          <span className="figure">{poll.totalVotes} votes</span>
          {closes && <span>Closes {closes}</span>}
        </div>

        {receipt && (
          <section className="surface-primary receipt-confirm mb-6" aria-live="polite">
            <p className="eyebrow">Vote recorded</p>
            <h2 className="type-h3 text-text mb-2">Keep this receipt</h2>
            <p className="type-card text-text-secondary">Use this code to verify your poll vote later.</p>
            <p className="font-mono text-lg sm:text-xl font-semibold text-accent-bright break-all my-3">{receipt}</p>
            <Link to={`/verify?code=${encodeURIComponent(receipt)}`} className="btn btn-primary btn-sm">Verify this receipt</Link>
          </section>
        )}

        {poll.status === 'open' && !poll.hasVoted && (
          <form onSubmit={handleVote} className="space-y-3 mb-6">
            <h2 className="type-h3 text-text mb-2">Choose an option</h2>
            {candidates.map((candidate) => (
              <label key={candidate.id} className="flex items-start gap-3 rounded border border-[var(--line)] p-3 hover:bg-[var(--panel-strong)] cursor-pointer">
                <input
                  type="radio"
                  name="poll-option"
                  value={candidate.id}
                  checked={selected === candidate.id}
                  onChange={() => setSelected(candidate.id)}
                  className="mt-1 rounded border-[var(--line-strong)] text-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                />
                <span className="font-semibold text-text">{candidate.name}</span>
              </label>
            ))}
            <button type="submit" className="btn btn-primary" disabled={!selected || submitting}>
              {submitting ? 'Recording vote…' : 'Vote'}
            </button>
          </form>
        )}

        {poll.hasVoted && !receipt && (
          <div role="status" className="rounded border border-[var(--line)] bg-[var(--panel-strong)] p-4 mb-6">
            <p className="type-card text-text-secondary mb-0">You have already voted in this poll.</p>
          </div>
        )}

        {poll.status === 'closed' && (
          <div className="rounded border border-[var(--line)] bg-[var(--panel-strong)] p-4 mb-6">
            <p className="type-card text-text-secondary mb-0">This poll is closed.</p>
          </div>
        )}

        {poll.resultsVisible && results && (
          <section aria-label="Poll results" className="border-t border-[var(--line)] pt-6">
            <h2 className="type-h3 text-text mb-4">Results</h2>
            <div className="space-y-4">
              {results.candidates.map((candidate) => (
                <div key={candidate.id}>
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <span className="text-text">{candidate.name}</span>
                    <span className="figure type-meta text-text-secondary">{candidate.votes ?? 0} · {candidate.share ?? 0}%</span>
                  </div>
                  <div className="progress-track"><div className="progress-fill" style={{ width: `${Math.max(0, Math.min(100, candidate.share ?? 0))}%` }} /></div>
                </div>
              ))}
            </div>
          </section>
        )}

        {!poll.resultsVisible && (
          <p className="type-meta text-text-muted mb-0">Results are not public for this poll yet.</p>
        )}
      </div>
    </div>
  )
}
