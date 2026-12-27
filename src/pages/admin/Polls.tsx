import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import { toast } from '../../lib/toast'

interface AdminPoll {
  id: number
  title: string
  slug: string
  status: string
  totalVotes: number
  creator: string
  openReports: number
}

export default function AdminPolls() {
  const [polls, setPolls] = useState<AdminPoll[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get<{ polls: AdminPoll[] }>('/api/admin/polls')
      setPolls(Array.isArray(response?.polls) ? response.polls : [])
    } catch (caught: any) {
      setError(caught?.message || 'Polls could not be loaded.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  const moderate = async (poll: AdminPoll, action: 'close' | 'reopen') => {
    try {
      await api.patch(`/api/admin/polls/${poll.id}`, { action })
      toast(action === 'close' ? 'Poll closed.' : 'Poll reopened.', 'success')
      await load()
    } catch (caught: any) {
      toast(caught?.message || 'Could not update poll.', 'error')
    }
  }

  return (
    <div className="px-4 lg:px-0 py-8">
      <header className="mb-8">
        <p className="eyebrow">Administration</p>
        <h1 className="type-display text-text mb-3">Polls</h1>
        <p className="type-card text-text-secondary">Review public polls and moderate reported content.</p>
      </header>

      {loading ? <div className="surface-secondary type-card text-text-secondary">Loading polls…</div> : error ? <div role="alert" className="form-error">{error}</div> : polls.length === 0 ? <div className="surface-secondary type-card text-text-secondary">No polls found.</div> : (
        <div className="space-y-3">
          {polls.map((poll) => (
            <article key={poll.id} className="surface-secondary flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="min-w-0">
                <h2 className="type-h3 text-text mb-1">{poll.title}</h2>
                <p className="type-meta text-text-secondary mb-0">by {poll.creator} · {poll.totalVotes} votes · {poll.openReports} open reports</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`status-tag ${poll.status === 'open' ? 'status-tag-open' : 'status-tag-closed'}`}>{poll.status}</span>
                <Link to={`/p/${poll.slug}`} className="btn btn-outline btn-sm">View</Link>
                {poll.status === 'open' ? (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => void moderate(poll, 'close')}>Close</button>
                ) : (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => void moderate(poll, 'reopen')}>Reopen</button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
