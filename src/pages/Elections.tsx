import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { canUserVoteInElection, filterAndSortElections, formatElectionDate, getTurnoutPercent, normalizeElectionList } from '../lib/election-list.mjs'

type ElectionStatus = 'open' | 'scheduled' | 'closed'
type StatusFilter = 'all' | ElectionStatus
type SortOrder = 'closing' | 'newest' | 'turnout'

interface Election {
  id: number
  title: string
  description: string | null
  status: ElectionStatus
  kind: string
  organizationId: number | null
  resultsVisibility: string
  opensAt: string | null
  closesAt: string | null
  createdAt: string | null
  candidateCount: number
  totalVotes: number
  registeredVoters: number
  hasVoted: boolean
  resultsVisible: boolean
}

const statusStyles: Record<ElectionStatus, string> = {
  open: 'text-[var(--success)] bg-[var(--success-soft)] border-[rgba(52,211,153,0.28)]',
  scheduled: 'text-[var(--accent-bright)] bg-[var(--accent-soft)] border-[rgba(217,164,65,0.28)]',
  closed: 'text-text-secondary bg-[var(--panel-strong)] border-[var(--line-strong)]',
}

function numberLabel(value: number): string {
  return new Intl.NumberFormat().format(Number.isFinite(value) && value >= 0 ? value : 0)
}

export default function Elections() {
  const { user } = useAuth()
  const [elections, setElections] = useState<Election[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sortOrder, setSortOrder] = useState<SortOrder>('closing')
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError('')

    api.get<{ elections: Election[] }>('/api/elections')
      .then((response) => {
        if (!Array.isArray(response?.elections)) {
          throw new Error('The election list could not be read. Please try again.')
        }
        if (!ignore) setElections(normalizeElectionList(response.elections))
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
  }, [retryKey, user?.id, user?.role])

  const visibleElections = useMemo(
    () => filterAndSortElections(elections, statusFilter, sortOrder),
    [elections, statusFilter, sortOrder],
  )

  const counts = useMemo(() => ({
    all: elections.length,
    open: elections.filter((election) => election.status === 'open').length,
    scheduled: elections.filter((election) => election.status === 'scheduled').length,
    closed: elections.filter((election) => election.status === 'closed').length,
  }), [elections])

  const filters: { key: StatusFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'open', label: 'Open' },
    { key: 'scheduled', label: 'Upcoming' },
    { key: 'closed', label: 'Closed' },
  ]

  return (
    <main className="max-w-7xl mx-auto px-4 py-10 lg:py-14">
      <header className="max-w-3xl mb-8">
        <p className="eyebrow">PUBLIC BALLOTS</p>
        <h1 className="font-display text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.05] tracking-[-0.035em] text-text mb-4">
          Browse elections
        </h1>
        <p className="text-text-secondary text-lg max-w-[62ch]">
          Explore published elections and polls. Sign in to cast a ballot; keep your receipt to verify it later.
        </p>
        {!user && <Link to="/login" className="btn btn-outline btn-sm mt-2">Sign in to vote</Link>}
      </header>

      {!loading && !error && elections.length > 0 && (
        <section aria-label="Election list controls" className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
          <div role="group" aria-label="Filter elections by status" className="inline-flex flex-wrap gap-1 rounded bg-[var(--panel)] border border-[var(--line)] p-1 self-start">
            {filters.map((filter) => (
              <button
                key={filter.key}
                type="button"
                aria-pressed={statusFilter === filter.key}
                onClick={() => setStatusFilter(filter.key)}
                className={`text-sm font-semibold px-3 py-2 rounded transition-colors ${statusFilter === filter.key ? 'bg-[var(--accent)] text-[var(--on-accent)]' : 'text-text-secondary hover:bg-[var(--panel-strong)] hover:text-text'}`}
              >
                {filter.label} <span className="ml-1 tabular-nums">{counts[filter.key]}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 self-start lg:self-auto">
            <label htmlFor="election-sort" className="text-sm text-text-secondary">Sort by</label>
            <select
              id="election-sort"
              className="select w-auto min-w-[190px]"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value as SortOrder)}
            >
              <option value="closing">Closing / opening soonest</option>
              <option value="newest">Newest first</option>
              <option value="turnout">Highest turnout</option>
            </select>
          </div>
        </section>
      )}

      {loading ? (
        <div role="status" aria-live="polite" className="rounded-lg border border-[var(--line)] bg-[var(--panel)] p-6 text-text-secondary">
          Loading published ballots…
        </div>
      ) : error ? (
        <section role="alert" className="rounded-lg border border-[var(--line)] bg-[var(--panel)] p-6">
          <h2 className="text-xl font-semibold text-text mb-2">Elections could not be loaded</h2>
          <p className="text-text-secondary">{error}</p>
          <button type="button" className="btn btn-outline btn-sm mt-2" onClick={() => setRetryKey((current) => current + 1)}>
            Try again
          </button>
        </section>
      ) : visibleElections.length === 0 ? (
        <section className="rounded-lg border border-[var(--line)] bg-[var(--panel)] px-6 py-12 text-center">
          <h2 className="font-display text-2xl text-text mb-2">
            {elections.length === 0 ? 'No published ballots yet' : 'No ballots match this filter'}
          </h2>
          <p className="text-text-secondary mb-0">
            {elections.length === 0 ? 'Published elections will appear here when they are available.' : 'Choose another status filter to see more elections.'}
          </p>
        </section>
      ) : (
        <section aria-label="Published elections" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleElections.map((election) => {
            const turnout = getTurnoutPercent(election)
            const relevantDate = election.status === 'scheduled' ? election.opensAt : election.closesAt
            const dateLabel = election.status === 'scheduled' ? 'Opens' : election.status === 'closed' ? 'Closed' : 'Closes'
            const formattedDate = formatElectionDate(relevantDate)
            const actionLabel = election.status === 'open' && canUserVoteInElection(election, user) && !election.hasVoted
              ? 'Vote now'
              : 'View election'

            return (
              <article key={election.id} className="flex min-w-0 flex-col gap-4 rounded-lg border border-[var(--line)] bg-[var(--panel)] p-5 shadow-[var(--shadow-sm)] transition-colors hover:border-[var(--line-strong)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`text-xs font-bold uppercase tracking-[0.06em] border rounded px-[11px] py-[4px] ${statusStyles[election.status]}`}>
                    {election.status}
                  </span>
                  <div className="flex items-center gap-2 text-xs text-text-muted">
                    {election.kind === 'poll' && <span className="rounded border border-[var(--line)] px-2 py-1">Poll</span>}
                    <span>{numberLabel(election.candidateCount)} {election.kind === 'poll' ? 'options' : election.candidateCount === 1 ? 'candidate' : 'candidates'}</span>
                  </div>
                </div>

                <div className="min-w-0">
                  <h2 className="font-display text-xl leading-snug text-text mb-2 break-words">
                    <Link to={`/election/${election.id}`} className="hover:text-[var(--accent-bright)]">{election.title}</Link>
                  </h2>
                  <p className="text-sm text-text-secondary mb-0 line-clamp-3">
                    {election.description?.trim() || 'No description was provided for this ballot.'}
                  </p>
                </div>

                <dl className="grid grid-cols-2 gap-x-3 gap-y-2 mt-auto border-t border-[var(--line)] pt-4 text-sm">
                  <div>
                    <dt className="text-text-muted">Ballots cast</dt>
                    <dd className="font-semibold text-text tabular-nums">{numberLabel(election.totalVotes)}</dd>
                  </div>
                  {turnout !== null && (
                    <div>
                      <dt className="text-text-muted">Turnout</dt>
                      <dd className="font-semibold text-text tabular-nums">{turnout}%</dd>
                    </div>
                  )}
                  {formattedDate && (
                    <div className="col-span-2 text-text-secondary">
                      <dt className="inline text-text-muted">{dateLabel}: </dt>
                      <dd className="inline">{formattedDate}</dd>
                    </div>
                  )}
                </dl>

                <Link to={`/election/${election.id}`} className="btn btn-outline btn-sm self-start">
                  {actionLabel}
                </Link>
              </article>
            )
          })}
        </section>
      )}
    </main>
  )
}
