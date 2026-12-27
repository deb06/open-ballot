import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import { toast } from '../../lib/toast'

interface CreatedPoll {
  poll: { slug: string; title: string }
  shareLink: string
}

export default function PollNew() {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [closesAt, setClosesAt] = useState('')
  const [resultsVisibility, setResultsVisibility] = useState('after_vote')
  const [ballotType, setBallotType] = useState('single')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [created, setCreated] = useState<CreatedPoll | null>(null)

  const updateOption = (index: number, value: string) => {
    setOptions((current) => current.map((option, optionIndex) => optionIndex === index ? value : option))
  }

  const addOption = () => {
    setOptions((current) => current.length >= 12 ? current : [...current, ''])
  }

  const removeOption = (index: number) => {
    setOptions((current) => current.length <= 2 ? current : current.filter((_, optionIndex) => optionIndex !== index))
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    const cleanedOptions = options.map((option) => option.trim()).filter(Boolean)
    if (cleanedOptions.length < 2) {
      setError('Add at least two options.')
      return
    }
    if (closesAt && Number.isNaN(Date.parse(closesAt))) {
      setError('Enter a valid closing date.')
      return
    }

    setLoading(true)
    try {
      const response = await api.post<CreatedPoll>('/api/polls', {
        title,
        description,
        options: cleanedOptions,
        closesAt: closesAt ? new Date(closesAt).toISOString() : null,
        resultsVisibility,
        ballotType,
      })
      setCreated(response)
      toast('Poll created.', 'success')
    } catch (caught: any) {
      const message = caught?.message || 'Could not create the poll.'
      setError(message)
      toast(message, 'error')
    } finally {
      setLoading(false)
    }
  }

  if (created) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <div className="surface-primary">
          <p className="eyebrow">Poll created</p>
          <h1 className="type-h2 text-text mb-2">{created.poll.title}</h1>
          <p className="type-card text-text-secondary">Share this link with anyone who should vote:</p>
          <p className="font-mono text-sm break-all rounded border border-[var(--line)] bg-[var(--input-bg)] p-3 text-accent-bright">{created.shareLink}</p>
          <div className="flex flex-wrap gap-2 mt-4">
            <Link to={`/p/${created.poll.slug}`} className="btn btn-primary btn-sm">Open poll</Link>
            <Link to="/polls/new" className="btn btn-outline btn-sm">Create another</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto py-8">
      <div className="surface-quiet">
        <p className="eyebrow">Public poll</p>
        <h1 className="type-h2 text-text mb-2">Create a poll</h1>
        <p className="type-card text-text-secondary mb-6">One question, a few options, and a link anyone can vote from.</p>

        {error && <div role="alert" className="form-error mb-5">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="field">
            <label htmlFor="poll-title">Question</label>
            <input id="poll-title" className="input" value={title} onChange={(event) => setTitle(event.target.value)} required minLength={3} maxLength={120} />
          </div>
          <div className="field">
            <label htmlFor="poll-description">Description</label>
            <textarea id="poll-description" className="textarea" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={3} />
          </div>

          <fieldset className="field">
            <legend>Options</legend>
            <div className="space-y-2">
              {options.map((option, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    className="input"
                    aria-label={`Option ${index + 1}`}
                    value={option}
                    onChange={(event) => updateOption(index, event.target.value)}
                    required={index < 2}
                    maxLength={80}
                    placeholder={`Option ${index + 1}`}
                  />
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeOption(index)} disabled={options.length <= 2} aria-label={`Remove option ${index + 1}`}>Remove</button>
                </div>
              ))}
            </div>
            <button type="button" className="btn btn-outline btn-sm self-start mt-2" onClick={addOption} disabled={options.length >= 12}>Add option</button>
          </fieldset>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="field">
              <label htmlFor="poll-closes">Closing date (optional)</label>
              <input id="poll-closes" type="datetime-local" className="input" value={closesAt} onChange={(event) => setClosesAt(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="poll-results">Results visibility</label>
              <select id="poll-results" className="select" value={resultsVisibility} onChange={(event) => setResultsVisibility(event.target.value)}>
                <option value="after_vote">After voting</option>
                <option value="always">Always visible</option>
                <option value="after_close">After close</option>
                <option value="hidden">Hidden</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="poll-type">Ballot type</label>
            <select id="poll-type" className="select" value={ballotType} onChange={(event) => setBallotType(event.target.value)}>
              <option value="single">Single choice</option>
              <option value="ranked">Ranked choice</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating poll…' : 'Create poll'}
          </button>
        </form>
      </div>
    </div>
  )
}
