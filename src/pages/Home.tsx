import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { toast } from '../lib/toast'
import { useAuth } from '../lib/auth'
import { canUserVoteInElection, formatElectionDate, getTurnoutPercent } from '../lib/election-list.mjs'
import { describeAuditAction, formatAuditTime, shortAuditHash } from '../lib/audit-timeline.mjs'

const SAMPLE_RECEIPT = {
  receipt: 'OB-7F3A-9C2E-1B8D',
  merkle: 'included · proof valid',
  audit: 'chainhead verified',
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
  slug: string | null
  organizationId: number | null
  createdBy: number | null
  brandColor: string | null
  logoUrl: string | null
  opensAt: string | null
  closesAt: string | null
  createdAt: string | null
  updatedAt: string | null
  candidateCount: number
  totalVotes: number
  registeredVoters: number
  hasVoted: boolean
  resultsVisible: boolean
}

interface Stats {
  appName: string
  openElections: number
  scheduledElections: number
  completedElections: number
  ballotsCast: number
  registeredVoters: number
}

interface AuditEntry {
  id: number
  createdAt: string
  actor: string
  action: string
  hash: string
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat().format(Number.isFinite(value) && value >= 0 ? value : 0)
}

function statusClass(status: string): string {
  if (status === 'open') return 'status-tag status-tag-open'
  if (status === 'scheduled') return 'status-tag status-tag-scheduled'
  return 'status-tag status-tag-closed'
}

function statusLabel(status: string): string {
  if (status === 'open') return 'Open'
  if (status === 'scheduled') return 'Scheduled'
  return 'Closed'
}

export default function Home() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [elections, setElections] = useState<Election[]>([])
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'open' | 'closed'>('all')
  const { user, isAdmin, isOrgAdmin } = useAuth()
  const isOrgAdminUser = isAdmin() || isOrgAdmin()

  useEffect(() => {
    const load = async () => {
      try {
        const [sRes, eRes, aRes] = await Promise.all([
          api.get<Stats>('/api/stats'),
          api.get<{ elections: Election[] }>('/api/elections'),
          api.get<{ entries: AuditEntry[] }>('/api/audit/chain?limit=3').catch(() => null),
        ])
        setStats(sRes)
        setElections(Array.isArray(eRes.elections) ? eRes.elections : [])
        setAuditEntries(Array.isArray(aRes?.entries) ? aRes.entries : [])
      } catch (err: any) {
        toast(err.message || 'Failed to load data', 'error')
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [])

  const openElections = elections.filter((election) => election.status === 'open')
  const openCount = openElections.length
  const completedCount = elections.filter((election) => election.status === 'closed').length

  const filteredElections = elections.filter((election) => {
    if (filter === 'open') return election.status === 'open'
    if (filter === 'closed') return election.status === 'closed'
    return true
  })

  return (
    <div className="space-y-0">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(18rem,0.8fr)] gap-8 max-w-7xl mx-auto px-4 items-center">
        <section className="hero relative overflow-hidden grid-cols-1 min-w-0">
          <div className="relative z-10 w-full min-w-0 py-6 lg:py-10">
            <div className="space-y-7">
              <p className="eyebrow">Secret ballot · Receipt-verifiable · Public audit chain</p>
              <h1 className="type-display text-text">
                A secret ballot. <span className="font-normal italic text-accent">A receipt you can verify.</span>
              </h1>
              <p className="type-body text-text-secondary max-w-[58ch]">
                Open Ballot separates who voted from what was chosen, records every ballot in a public audit chain, and gives you a receipt you can check without revealing your choice.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link to="/elections" className="btn btn-primary btn-lg">
                  Browse elections
                  <svg className="ml-2 w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14" />
                    <path d="m13 6 6 6-6 6" />
                  </svg>
                </Link>
                <Link to="/verify" className="btn btn-outline btn-lg">
                  Verify a receipt
                </Link>
              </div>

              <div className="pt-4 w-full">
                <div className="surface-primary font-mono text-[0.8rem]">
                  <div className="text-text-muted text-[0.72rem] tracking-[0.08em] uppercase border-b border-[var(--line)] pb-2 mb-3 flex items-center gap-2">
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /><path d="m9 15 2 2 4-4" /></svg>
                    Verified receipt · record excerpt
                  </div>
                  <dl className="space-y-2 text-text-secondary">
                    <div className="flex gap-4">
                      <dt className="w-[72px] flex-none text-text-muted">receipt</dt>
                      <dd className="text-accent-bright break-all">{SAMPLE_RECEIPT.receipt}</dd>
                    </div>
                    <div className="flex gap-4">
                      <dt className="w-[72px] flex-none text-text-muted">merkle</dt>
                      <dd className="text-accent-bright">{SAMPLE_RECEIPT.merkle}</dd>
                    </div>
                    <div className="flex gap-4">
                      <dt className="w-[72px] flex-none text-text-muted">audit</dt>
                      <dd className="text-accent-bright">{SAMPLE_RECEIPT.audit}</dd>
                    </div>
                  </dl>
                  <p className="text-[0.7rem] text-text-muted mt-3 mb-0">Sample record. Your receipt code proves your ballot was counted without revealing how you voted.</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs text-text-secondary">
                <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />One person, one vote</span>
                <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />Secret ballot</span>
                <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />Receipt verified</span>
              </div>
            </div>
          </div>
        </section>

        {isOrgAdminUser ? (
          <section className="relative w-full max-w-none mx-auto px-0 py-4 lg:py-8">
            <div className="surface-secondary">
              <div className="flex items-center justify-between gap-3 mb-5">
                <p className="type-meta text-text-muted tracking-[0.06em] uppercase mb-0">Platform activity</p>
                <span className="status-tag status-tag-open">Live</span>
              </div>
              <h2 className="type-h3 text-text mb-5">Every ballot counts</h2>
              <div className="space-y-5">
                {[
                  { label: 'Ballots cast', value: stats?.ballotsCast ?? 0 },
                  { label: 'Registered voters', value: stats?.registeredVoters ?? 0 },
                  { label: 'Elections open', value: stats?.openElections ?? 0 },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <span className="type-meta text-text-secondary">{item.label}</span>
                      <span className="figure text-sm font-bold text-text">{formatNumber(item.value)}</span>
                    </div>
                    <div className="progress-track"><div className="progress-fill" style={{ width: '100%' }} /></div>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2 mt-6 pt-4 border-t border-[var(--line)] type-meta text-text-muted">
                <svg className="w-[14px] h-[14px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x={3} y={11} width={18} height={11} rx={2} /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                {Math.round(stats && stats.registeredVoters > 0 ? (stats.ballotsCast / stats.registeredVoters) * 100 : 0)}% turnout across all recorded ballots
              </div>
              <Link to="/admin" className="btn btn-primary btn-sm mt-5">Open admin dashboard</Link>
            </div>
          </section>
        ) : (
          <section className="relative w-full max-w-none mx-auto px-0 py-4 lg:py-8">
            <div className="surface-secondary">
              <div className="type-meta text-text-secondary tracking-[0.08em] uppercase border-b border-[var(--line)] pb-3 mb-3 flex items-center gap-2">
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 2v2" /><path d="M12 20v2" /><path d="M4 9.5L9 4l5 5M5 20h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2-2v12a2 2 0 0 0 2 2z" /></svg>
                How it works
              </div>
              <div className="space-y-0 py-2">
                {[
                  ['Register once', 'Create your account with email verification.'],
                  ['Vote anonymously', 'Your ballot is stored without your identity.'],
                  ['Verify your receipt', 'Check your ballot is counted — anytime.'],
                ].map(([title, text], index) => (
                  <div key={title} className={`flex items-start gap-3 ${index < 2 ? 'border-b border-[var(--line)] pb-3 mb-3' : ''}`}>
                    <span className="w-7 h-7 flex-none rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-bold flex items-center justify-center border border-[var(--accent)]">{index + 1}</span>
                    <div>
                      <strong className="text-text">{title}</strong>
                      <p className="type-meta text-text-secondary mt-1 mb-0">{text}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 pt-4 border-t border-[var(--line)] flex flex-wrap gap-2">
                <Link to="/register" className="btn btn-primary btn-sm">Get started</Link>
                <Link to="/organizations" className="btn btn-outline btn-sm">Browse organizations</Link>
              </div>
            </div>
          </section>
        )}
      </div>

      {!isOrgAdminUser && (
        <section aria-label="Platform statistics" className="max-w-7xl mx-auto px-4 pt-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Open elections', value: stats?.openElections ?? 0 },
              { label: 'Ballots recorded', value: stats?.ballotsCast ?? 0 },
              { label: 'Registered voters', value: stats?.registeredVoters ?? 0 },
              { label: 'Completed elections', value: stats?.completedElections ?? 0 },
            ].map((tile) => (
              <div key={tile.label} className="surface-secondary">
                <span className="figure text-[clamp(1.4rem,3vw,1.9rem)] font-bold leading-[1.1] tracking-[-0.03em] text-text">{formatNumber(tile.value)}</span>
                <p className="type-meta text-text-secondary mt-1 mb-0">{tile.label}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {!isOrgAdminUser && (
        <section className="max-w-7xl mx-auto px-4 py-10 lg:py-14">
          <div className="flex items-end justify-between gap-4 flex-wrap mb-5">
            <div>
              <h2 className="type-h2 text-text mb-1">Open now</h2>
              <p className="type-card text-text-secondary mb-0">Published elections and polls you can inspect right now.</p>
            </div>
            <Link to="/elections" className="btn btn-outline btn-sm">Browse all elections</Link>
          </div>
          {loading ? (
            <div className="surface-secondary type-card text-text-secondary">Loading elections…</div>
          ) : openElections.length === 0 ? (
            <div className="surface-secondary type-card text-text-secondary">
              No elections are open right now. <Link to="/elections" className="text-accent-bright">Browse all elections</Link> to see upcoming and closed ballots.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {openElections.slice(0, 3).map((election) => {
                const turnout = getTurnoutPercent(election)
                return (
                  <article key={election.id} className="surface-primary flex min-w-0 flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className={statusClass(election.status)}>{statusLabel(election.status)}</span>
                      <span className="type-meta text-text-muted figure">{formatNumber(election.candidateCount)} {election.kind === 'poll' ? 'options' : 'candidates'}</span>
                    </div>
                    <h3 className="type-h3 text-text mb-0 break-words">{election.title}</h3>
                    <p className="type-card text-text-secondary mb-0 line-clamp-2">{election.description?.trim() || 'No description was provided for this ballot.'}</p>
                    <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--line)] pt-3 type-meta text-text-secondary">
                      <span className="figure">{formatNumber(election.totalVotes)} ballots cast</span>
                      {turnout !== null && <span className="figure">{turnout}% turnout</span>}
                    </div>
                    <Link to={`/election/${election.id}`} className="btn btn-outline btn-sm self-start">
                      {canUserVoteInElection(election, user) && !election.hasVoted ? 'Vote now' : 'View election'}
                    </Link>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      )}

      {!isOrgAdminUser && (
        <>
          <section className="max-w-7xl mx-auto px-4 py-10 lg:py-14">
            <div className="mb-6">
              <h2 className="type-h2 text-text mb-1">How verification works</h2>
              <p className="type-card text-text-secondary mb-0">A receipt proves inclusion without revealing your choice.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                { title: 'Cast a ballot', text: 'Your identity is recorded separately from what you chose.' },
                { title: 'Keep your receipt', text: 'The receipt code is your proof that the ballot was recorded.' },
                { title: 'Check the proof', text: 'Verify the receipt and inspect the public audit chain at any time.' },
              ].map((step, index) => (
                <div key={step.title} className="surface-secondary">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-bold border border-[var(--accent)] mb-4">{index + 1}</span>
                  <h3 className="type-h3 text-text mb-2">{step.title}</h3>
                  <p className="type-card text-text-secondary mb-0">{step.text}</p>
                </div>
              ))}
            </div>
            <div className="mt-5">
              <Link to="/verify" className="btn btn-outline btn-sm">Verify a receipt</Link>
            </div>
          </section>

          <section className="max-w-7xl mx-auto px-4 pb-10 lg:pb-14">
            <div className="surface-primary">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
                <div className="max-w-2xl">
                  <p className="eyebrow">For election administrators</p>
                  <h2 className="type-h2 text-text mb-2">Run an election people can check.</h2>
                  <p className="type-card text-text-secondary mb-0">
                    Create elections, manage candidates and voters, set dates and results visibility, and review the audit trail from one workspace.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link to="/register-organization" className="btn btn-primary btn-sm">Register organization</Link>
                  <Link to="/admin" className="btn btn-outline btn-sm">Admin dashboard</Link>
                </div>
              </div>
            </div>
          </section>

          <section className="max-w-7xl mx-auto px-4 pb-10 lg:pb-14">
            <div className="mb-6">
              <h2 className="type-h2 text-text mb-1">Who it’s for</h2>
              <p className="type-card text-text-secondary mb-0">One platform, three clear roles.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                { title: 'Voters', text: 'Register, vote secretly, keep a receipt, and verify it later.' },
                { title: 'Election administrators', text: 'Create elections, manage candidates and voters, and review audit activity.' },
                { title: 'Observers and the public', text: 'Inspect the audit chain and verify published results.' },
              ].map((item) => (
                <div key={item.title} className="surface-secondary">
                  <h3 className="type-h3 text-text mb-2">{item.title}</h3>
                  <p className="type-card text-text-secondary mb-0">{item.text}</p>
                </div>
              ))}
            </div>
          </section>

          {auditEntries.length > 0 && (
            <section className="max-w-7xl mx-auto px-4 pb-10 lg:pb-14">
              <div className="flex items-end justify-between gap-4 flex-wrap mb-5">
                <div>
                  <h2 className="type-h2 text-text mb-1">Public audit chain</h2>
                  <p className="type-card text-text-secondary mb-0">Recent events from the append-only audit trail.</p>
                </div>
                <Link to="/audit" className="btn btn-outline btn-sm">Open audit timeline</Link>
              </div>
              <div className="space-y-3">
                {auditEntries.map((entry) => (
                  <div key={entry.id} className="surface-quiet flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                    <div>
                      <p className="font-semibold text-text mb-0">{describeAuditAction(entry.action)}</p>
                      <p className="type-meta text-text-muted mb-0">{entry.actor} · {formatAuditTime(entry.createdAt)}</p>
                    </div>
                    <code className="type-meta text-text-secondary break-all">{shortAuditHash(entry.hash, 20)}</code>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="max-w-7xl mx-auto px-4 pb-10 lg:pb-14">
            <div className="mb-6">
              <h2 className="type-h2 text-text mb-1">Common questions</h2>
              <p className="type-card text-text-secondary mb-0">Short answers about voting, receipts, and privacy.</p>
            </div>
            <div className="space-y-3">
              {[
                ['Can anyone see how I voted?', 'No. Participation records who voted, while ballots record what was chosen without a voter id or timestamp.'],
                ['What does a receipt prove?', 'It proves your ballot was included in the tally without revealing your choice.'],
                ['How is one person, one vote enforced?', 'A unique database constraint on participation rejects a second ballot from the same voter in the same election.'],
                ['Is Open Ballot free?', 'Yes. Account creation, voting, receipt verification, and organization management are free.'],
              ].map(([question, answer]) => (
                <details key={question} className="surface-quiet">
                  <summary className="type-h3 text-text cursor-pointer">{question}</summary>
                  <p className="type-card text-text-secondary mt-3 mb-0">{answer}</p>
                </details>
              ))}
            </div>
          </section>
        </>
      )}

      {isOrgAdminUser && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-7xl mx-auto py-6 lg:py-10 px-4">
          {[
            { label: 'Elections open now', value: stats?.openElections ?? 0 },
            { label: 'Ballots recorded', value: stats?.ballotsCast ?? 0 },
            { label: 'Registered voters', value: stats?.registeredVoters ?? 0 },
            { label: 'Elections completed', value: stats?.completedElections ?? 0 },
          ].map((tile) => (
            <div key={tile.label} className="surface-secondary">
              <span className="figure text-[clamp(1.5rem,3vw,2rem)] font-bold leading-[1.1] tracking-[-0.03em] text-text">{formatNumber(tile.value)}</span>
              <p className="type-meta text-text-secondary mt-1 mb-0">{tile.label}</p>
            </div>
          ))}
        </section>
      )}

      {isOrgAdminUser && (
        <section id="elections" className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex items-end justify-between gap-4 flex-wrap mb-6">
            <div>
              <h2 id="elections-title" className="type-h2 text-text mb-1">Elections</h2>
              <p className="type-card text-text-secondary mb-0">Every published ballot, open and past.</p>
            </div>
            <div className="inline-flex gap-1 rounded bg-[var(--panel)] border border-[var(--line)] p-1">
              {[
                { key: 'all', label: 'All', count: elections.length },
                { key: 'open', label: 'Open', count: openCount },
                { key: 'closed', label: 'Closed', count: completedCount },
              ].map((f) => (
                <button key={f.key} type="button" onClick={() => setFilter(f.key as 'all' | 'open' | 'closed')} aria-pressed={filter === f.key} className={`text-sm font-semibold px-3 py-2 rounded transition-colors ${filter === f.key ? 'bg-[var(--accent)] text-[var(--on-accent)]' : 'text-text-secondary hover:bg-[var(--panel-strong)] hover:text-text'}`}>
                  {f.label} <span className="ml-1 figure font-normal">{f.count}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredElections.length === 0 ? (
              <div className="col-span-full">
                <div className="surface-secondary px-6 py-12 text-center">
                  <h2 className="type-h3 text-text mb-2">No elections here yet</h2>
                  <p className="type-card text-text-secondary mb-0">There are no published elections at the moment. Check back soon.</p>
                </div>
              </div>
            ) : filteredElections.map((election) => {
              const turnout = getTurnoutPercent(election)
              return (
                <article key={election.id} className="surface-primary flex min-w-0 flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className={statusClass(election.status)}>{statusLabel(election.status)}</span>
                    <span className="type-meta text-text-muted figure">{formatNumber(election.candidateCount)} {election.candidateCount === 1 ? 'candidate' : 'candidates'}</span>
                  </div>
                  <h3 className="type-h3 text-text mb-0 break-words">{election.title}</h3>
                  <p className="type-card text-text-secondary mb-0 line-clamp-3">{election.description || 'No description was provided for this election.'}</p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-3 type-meta text-text-secondary">
                    <span>{formatElectionDate(election.status === 'scheduled' ? election.opensAt : election.closesAt) || 'Date not set'}</span>
                    <span className="figure">{formatNumber(election.totalVotes)} ballots</span>
                    {turnout !== null && <span className="figure">{turnout}% turnout</span>}
                  </div>
                  <Link to={`/election/${election.id}`} className="btn btn-outline btn-sm self-start">
                    {election.status === 'open' && canUserVoteInElection(election, user) && !election.hasVoted ? 'Vote now' : 'View election'}
                  </Link>
                </article>
              )
            })}
          </div>
        </section>
      )}

      <section className="max-w-7xl mx-auto py-14 lg:py-20 px-4">
        <div className="flex items-end gap-4 flex-wrap mb-7">
          <h2 className="type-h2 text-text mb-0">How voting works</h2>
          <p className="type-card text-text-secondary mb-0">Three steps, no queues, no paper forms.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { title: 'Register once', text: 'Create your account with your name and email. Your password is hashed with scrypt — never stored in plaintext.' },
            { title: 'Vote anonymously', text: 'Choose your candidate and confirm. Your identity and your choice are stored separately, so no one can tell how you voted.' },
            { title: 'Verify with your receipt', text: 'Every ballot produces a unique receipt code. Use it any time to prove your ballot was included in the final tally.' },
          ].map((step, index) => (
            <div key={step.title} className="surface-secondary">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-bold border border-[var(--accent)] mb-4">{index + 1}</span>
              <h3 className="type-h3 text-text mb-2">{step.title}</h3>
              <p className="type-card text-text-secondary mb-0">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 pb-16">
        <div className="flex items-end justify-between gap-4 flex-wrap mb-6">
          <div>
            <h2 className="type-h2 text-text mb-1">Built for integrity</h2>
            <p className="type-card text-text-secondary mb-0">The safeguards behind every tally.</p>
          </div>
          <span className="type-meta text-text-muted">Audited design</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { title: 'One person, one vote', text: 'A unique key on the participation table rejects a second ballot from the same voter, even under concurrent requests.' },
            { title: 'Secret ballots', text: 'Participation (who voted) and ballots (what was chosen) are separate tables. Ballots have no voter id and no timestamp.' },
            { title: 'Tamper evidence', text: 'Every administrative action and ballot event is written to an append-only audit log with timestamps and IPs.' },
          ].map((item) => (
            <div key={item.title} className="surface-secondary">
              <h3 className="type-h3 text-text mb-2">{item.title}</h3>
              <p className="type-card text-text-secondary mb-0">{item.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
