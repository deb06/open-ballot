import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import { toast } from '../../lib/toast'
import { formatElectionDate } from '../../lib/election-list.mjs'
import { getElectionReadiness, getResultsVisibilityLabel } from '../../lib/election-readiness.mjs'

interface AdminElection {
  id: number
  title: string
  description: string | null
  status: string
  resultsVisibility: string
  ballotType: string
  maxChoices: number
  opensAt: string | null
  closesAt: string | null
  candidateCount: number
  registeredVoters: number
  totalVotes: number
}

interface Candidate {
  id: number
  name: string
  party: string
  bio: string | null
}

function toDateTimeLocal(value: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16)
}

function ElectionEditor({ election, onSaved }: { election: AdminElection; onSaved: () => void }) {
  const [title, setTitle] = useState(election.title)
  const [description, setDescription] = useState(election.description || '')
  const [opensAt, setOpensAt] = useState(toDateTimeLocal(election.opensAt))
  const [closesAt, setClosesAt] = useState(toDateTimeLocal(election.closesAt))
  const [resultsVisibility, setResultsVisibility] = useState(election.resultsVisibility)
  const [ballotType, setBallotType] = useState(election.ballotType || 'single')
  const [maxChoices, setMaxChoices] = useState(election.maxChoices || 1)
  const [saving, setSaving] = useState(false)

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    try {
      await api.patch(`/api/admin/elections/${election.id}`, {
        title,
        description,
        opensAt: opensAt ? new Date(opensAt).toISOString() : null,
        closesAt: closesAt ? new Date(closesAt).toISOString() : null,
        resultsVisibility,
        ballotType,
        maxChoices,
      })
      toast('Election updated.', 'success')
      onSaved()
    } catch (caught: any) {
      toast(caught?.message || 'Could not update election.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="mt-3 space-y-3 rounded border border-[var(--line)] bg-[var(--panel-strong)] p-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="field"><label htmlFor={`edit-title-${election.id}`}>Title</label><input id={`edit-title-${election.id}`} className="input" value={title} onChange={(event) => setTitle(event.target.value)} required minLength={3} maxLength={120} /></div>
        <div className="field"><label htmlFor={`edit-visibility-${election.id}`}>Results visibility</label><select id={`edit-visibility-${election.id}`} className="select" value={resultsVisibility} onChange={(event) => setResultsVisibility(event.target.value)}><option value="after_close">After close</option><option value="after_vote">After voting</option><option value="always">Always visible</option><option value="hidden">Hidden</option></select></div>
        <div className="field md:col-span-2"><label htmlFor={`edit-description-${election.id}`}>Description</label><textarea id={`edit-description-${election.id}`} className="textarea" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={2} /></div>
        <div className="field"><label htmlFor={`edit-opens-${election.id}`}>Opens</label><input id={`edit-opens-${election.id}`} type="datetime-local" className="input" value={opensAt} onChange={(event) => setOpensAt(event.target.value)} /></div>
        <div className="field"><label htmlFor={`edit-closes-${election.id}`}>Closes</label><input id={`edit-closes-${election.id}`} type="datetime-local" className="input" value={closesAt} onChange={(event) => setClosesAt(event.target.value)} /></div>
        <div className="field"><label htmlFor={`edit-type-${election.id}`}>Ballot type</label><select id={`edit-type-${election.id}`} className="select" value={ballotType} onChange={(event) => setBallotType(event.target.value)}><option value="single">Single choice</option><option value="ranked">Ranked choice</option></select></div>
        <div className="field"><label htmlFor={`edit-max-${election.id}`}>Max choices</label><input id={`edit-max-${election.id}`} type="number" className="input" min={1} max={20} value={maxChoices} onChange={(event) => setMaxChoices(Math.max(1, Number(event.target.value) || 1))} /></div>
      </div>
      <button type="submit" className="btn btn-outline btn-sm" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
    </form>
  )
}

function CandidateManager({ electionId, disabled }: { electionId: number; disabled: boolean }) {
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [name, setName] = useState('')
  const [party, setParty] = useState('')
  const [bio, setBio] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get<{ candidates: Candidate[] }>(`/api/elections/${electionId}`)
      setCandidates(Array.isArray(response?.candidates) ? response.candidates : [])
    } catch (caught: any) {
      setError(caught?.message || 'Candidates could not be loaded.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [electionId])

  const addCandidate = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      await api.post(`/api/admin/elections/${electionId}/candidates`, { name, party, bio })
      setName(''); setParty(''); setBio('')
      toast('Candidate added.', 'success')
      await load()
    } catch (caught: any) {
      toast(caught?.message || 'Could not add candidate.', 'error')
    }
  }

  const removeCandidate = async (candidateId: number) => {
    try {
      await api.delete(`/api/admin/candidates/${candidateId}`)
      toast('Candidate removed.', 'success')
      await load()
    } catch (caught: any) {
      toast(caught?.message || 'Could not remove candidate.', 'error')
    }
  }

  return (
    <div className="rounded border border-[var(--line)] bg-[var(--panel-strong)] p-4">
      <h3 className="type-h3 text-text mb-3">Candidates</h3>
      {loading ? <p className="type-meta text-text-secondary">Loading candidates…</p> : error ? <p role="alert" className="type-meta text-[var(--danger)]">{error}</p> : (
        <ul className="space-y-2 mb-4">
          {candidates.length === 0 ? <li className="type-meta text-text-muted">No candidates yet.</li> : candidates.map((candidate) => (
            <li key={candidate.id} className="flex items-center justify-between gap-3 text-sm">
              <span className="text-text">{candidate.name}{candidate.party ? ` · ${candidate.party}` : ''}</span>
              {!disabled && <button type="button" className="btn btn-ghost btn-sm" onClick={() => void removeCandidate(candidate.id)}>Remove</button>}
            </li>
          ))}
        </ul>
      )}
      {!disabled && (
        <form onSubmit={addCandidate} className="space-y-3 border-t border-[var(--line)] pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="field"><label htmlFor={`candidate-name-${electionId}`}>Name</label><input id={`candidate-name-${electionId}`} className="input" value={name} onChange={(event) => setName(event.target.value)} required maxLength={80} /></div>
            <div className="field"><label htmlFor={`candidate-party-${electionId}`}>Party / affiliation</label><input id={`candidate-party-${electionId}`} className="input" value={party} onChange={(event) => setParty(event.target.value)} maxLength={60} /></div>
          </div>
          <div className="field"><label htmlFor={`candidate-bio-${electionId}`}>Short description</label><input id={`candidate-bio-${electionId}`} className="input" value={bio} onChange={(event) => setBio(event.target.value)} maxLength={300} /></div>
          <button type="submit" className="btn btn-outline btn-sm">Add candidate</button>
        </form>
      )}
    </div>
  )
}

export default function AdminElections() {
  const [elections, setElections] = useState<AdminElection[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryKey, setRetryKey] = useState(0)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [opensAt, setOpensAt] = useState('')
  const [closesAt, setClosesAt] = useState('')
  const [resultsVisibility, setResultsVisibility] = useState('after_close')
  const [ballotType, setBallotType] = useState('single')
  const [maxChoices, setMaxChoices] = useState(1)
  const [creating, setCreating] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError('')
    api.get<{ elections: AdminElection[] }>('/api/admin/elections')
      .then((response) => {
        if (!Array.isArray(response?.elections)) throw new Error('The admin election list could not be read. Please try again.')
        if (!ignore) setElections(response.elections)
      })
      .catch((caught: unknown) => {
        if (!ignore) setError(caught instanceof Error ? caught.message : 'Elections are unavailable right now.')
      })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [retryKey])

  const createElection = async (event: React.FormEvent) => {
    event.preventDefault()
    setFormError('')
    setCreating(true)
    try {
      await api.post('/api/admin/elections', {
        title,
        description,
        opensAt: opensAt ? new Date(opensAt).toISOString() : null,
        closesAt: closesAt ? new Date(closesAt).toISOString() : null,
        resultsVisibility,
        ballotType,
        maxChoices,
      })
      setTitle(''); setDescription(''); setOpensAt(''); setClosesAt(''); setResultsVisibility('after_close'); setBallotType('single'); setMaxChoices(1)
      toast('Draft election created.', 'success')
      setRetryKey((current) => current + 1)
    } catch (caught: any) {
      const message = caught?.message || 'Could not create election.'
      setFormError(message)
      toast(message, 'error')
    } finally {
      setCreating(false)
    }
  }

  const updateStatus = async (election: AdminElection, status: 'open' | 'closed') => {
    try {
      await api.patch(`/api/admin/elections/${election.id}`, { status })
      toast(status === 'open' ? 'Voting opened.' : 'Voting closed.', 'success')
      setRetryKey((current) => current + 1)
    } catch (caught: any) {
      toast(caught?.message || 'Could not update election status.', 'error')
    }
  }

  return (
    <div className="px-4 lg:px-0 py-8">
      <header className="max-w-3xl mb-8">
        <p className="eyebrow">Administration</p>
        <h1 className="type-display text-text mb-3">Elections</h1>
        <p className="type-card text-text-secondary">Create drafts, manage candidates, review readiness, and open or close voting.</p>
      </header>

      <form onSubmit={createElection} className="surface-quiet mb-8 space-y-4">
        <h2 className="type-h3 text-text mb-0">Create draft election</h2>
        {formError && <div role="alert" className="form-error">{formError}</div>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="field"><label htmlFor="election-title">Title</label><input id="election-title" className="input" value={title} onChange={(event) => setTitle(event.target.value)} required minLength={3} maxLength={120} /></div>
          <div className="field"><label htmlFor="election-visibility">Results visibility</label><select id="election-visibility" className="select" value={resultsVisibility} onChange={(event) => setResultsVisibility(event.target.value)}><option value="after_close">After close</option><option value="after_vote">After voting</option><option value="always">Always visible</option><option value="hidden">Hidden</option></select></div>
          <div className="field md:col-span-2"><label htmlFor="election-description">Description</label><textarea id="election-description" className="textarea" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={2} /></div>
          <div className="field"><label htmlFor="election-opens">Opens</label><input id="election-opens" type="datetime-local" className="input" value={opensAt} onChange={(event) => setOpensAt(event.target.value)} /></div>
          <div className="field"><label htmlFor="election-closes">Closes</label><input id="election-closes" type="datetime-local" className="input" value={closesAt} onChange={(event) => setClosesAt(event.target.value)} /></div>
          <div className="field"><label htmlFor="election-type">Ballot type</label><select id="election-type" className="select" value={ballotType} onChange={(event) => setBallotType(event.target.value)}><option value="single">Single choice</option><option value="ranked">Ranked choice</option></select></div>
          <div className="field"><label htmlFor="election-max">Max choices</label><input id="election-max" type="number" className="input" min={1} max={20} value={maxChoices} onChange={(event) => setMaxChoices(Math.max(1, Number(event.target.value) || 1))} /></div>
        </div>
        <button type="submit" className="btn btn-primary btn-sm" disabled={creating}>{creating ? 'Creating…' : 'Create draft'}</button>
      </form>

      {loading ? (
        <div role="status" aria-live="polite" className="surface-secondary type-card text-text-secondary">Loading elections…</div>
      ) : error ? (
        <section role="alert" className="surface-quiet">
          <h2 className="type-h3 text-text mb-2">Elections could not be loaded</h2>
          <p className="type-card text-text-secondary">{error}</p>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setRetryKey((current) => current + 1)}>Try again</button>
        </section>
      ) : elections.length === 0 ? (
        <section className="surface-secondary px-6 py-12 text-center">
          <h2 className="type-h3 text-text mb-2">No elections yet</h2>
          <p className="type-card text-text-secondary mb-0">Create a draft above to get started.</p>
        </section>
      ) : (
        <section aria-label="Admin elections" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {elections.map((election) => {
            const readiness = getElectionReadiness(election)
            const opens = formatElectionDate(election.opensAt)
            const closes = formatElectionDate(election.closesAt)
            const locked = election.status === 'closed' || election.totalVotes > 0
            return (
              <article key={election.id} className="surface-primary flex min-w-0 flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="type-h3 text-text mb-1 break-words">{election.title}</h2>
                    <p className="type-card text-text-secondary mb-0">{election.description?.trim() || 'No description provided.'}</p>
                  </div>
                  <span className={`status-tag ${election.status === 'open' ? 'status-tag-open' : election.status === 'scheduled' ? 'status-tag-scheduled' : 'status-tag-closed'}`}>{election.status}</span>
                </div>

                <dl className="grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-4 text-sm">
                  <div><dt className="text-text-muted">Candidates</dt><dd className="figure font-semibold text-text">{election.candidateCount}</dd></div>
                  <div><dt className="text-text-muted">Ballots cast</dt><dd className="figure font-semibold text-text">{election.totalVotes}</dd></div>
                  <div><dt className="text-text-muted">Opens</dt><dd className="text-text-secondary">{opens || 'Not set'}</dd></div>
                  <div><dt className="text-text-muted">Closes</dt><dd className="text-text-secondary">{closes || 'Not set'}</dd></div>
                  <div className="col-span-2"><dt className="text-text-muted">Results</dt><dd className="text-text-secondary">{getResultsVisibilityLabel(election.resultsVisibility)}</dd></div>
                </dl>

                <section aria-label={`Readiness checklist for ${election.title}`} className="rounded border border-[var(--line)] bg-[var(--panel-strong)] p-4">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <h3 className="type-h3 text-text mb-0">Readiness checklist</h3>
                    <span className={`type-meta font-bold ${readiness.ready ? 'text-[var(--success)]' : 'text-[var(--accent-bright)]'}`}>{readiness.completed}/{readiness.total} ready</span>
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

                <details>
                  <summary className="type-meta text-text-muted cursor-pointer">Edit election</summary>
                  <ElectionEditor election={election} onSaved={() => setRetryKey((current) => current + 1)} />
                </details>

                <details>
                  <summary className="type-meta text-text-muted cursor-pointer">Manage candidates</summary>
                  <div className="mt-3"><CandidateManager electionId={election.id} disabled={locked} /></div>
                </details>

                <div className="flex flex-wrap gap-2">
                  <Link to={`/election/${election.id}`} className="btn btn-outline btn-sm">View election</Link>
                  {election.status === 'draft' && (
                    <button type="button" className="btn btn-primary btn-sm" disabled={!readiness.ready} onClick={() => void updateStatus(election, 'open')}>Open voting</button>
                  )}
                  {election.status === 'open' && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => void updateStatus(election, 'closed')}>Close voting</button>
                  )}
                </div>
              </article>
            )
          })}
        </section>
      )}
    </div>
  )
}
