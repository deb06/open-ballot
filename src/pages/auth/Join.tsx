import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { toast } from '../../lib/toast'

export default function Join() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const navigate = useNavigate()
  const { refresh } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [age18, setAge18] = useState(false)
  const [terms, setTerms] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    if (!token) {
      setError('This invitation link is missing its token.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    if (!age18 || !terms) {
      setError('Confirm your age and accept the Terms and Privacy Policy.')
      return
    }
    setLoading(true)
    try {
      await api.post('/api/auth/register', {
        name,
        email,
        password,
        ageConfirmed: age18,
        termsAccepted: terms,
        inviteToken: token,
      })
      await refresh()
      toast('You have joined the organization.', 'success')
      navigate('/', { replace: true })
    } catch (caught: any) {
      const message = caught?.message || 'Could not accept the invitation.'
      setError(message)
      toast(message, 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto py-6">
      <div className="surface-quiet">
        <p className="eyebrow">Organization invitation</p>
        <h1 className="type-h2 text-text mb-2">Join your organization</h1>
        <p className="type-card text-text-secondary mb-6">Create your account with the email your administrator invited.</p>

        {!token && <div role="alert" className="form-error mb-5">This invitation link is missing its token. Ask your administrator for a new link.</div>}
        {error && <div role="alert" className="form-error mb-5">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="field">
            <label htmlFor="join-name">Full name</label>
            <input id="join-name" className="input" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={80} />
          </div>
          <div className="field">
            <label htmlFor="join-email">Invited email</label>
            <input id="join-email" type="email" className="input" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="join-password">Password</label>
            <input id="join-password" type="password" className="input" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={12} autoComplete="new-password" />
          </div>
          <div className="field">
            <label htmlFor="join-confirm">Confirm password</label>
            <input id="join-confirm" type="password" className="input" value={confirm} onChange={(event) => setConfirm(event.target.value)} required minLength={12} autoComplete="new-password" />
          </div>
          <label className="flex items-start gap-2 text-sm text-text-secondary">
            <input type="checkbox" checked={age18} onChange={(event) => setAge18(event.target.checked)} className="mt-1" required />
            I am at least 18 years old.
          </label>
          <label className="flex items-start gap-2 text-sm text-text-secondary">
            <input type="checkbox" checked={terms} onChange={(event) => setTerms(event.target.checked)} className="mt-1" required />
            I agree to the <Link to="/terms" className="text-accent-bright">Terms of Service</Link> and <Link to="/privacy" className="text-accent-bright">Privacy Policy</Link>.
          </label>
          <button type="submit" className="btn btn-primary w-full" disabled={loading || !token}>
            {loading ? 'Joining…' : 'Join organization'}
          </button>
        </form>
        <p className="type-meta text-text-muted mt-4 mb-0">Already have an account? <Link to="/login" className="text-accent-bright">Sign in</Link></p>
      </div>
    </div>
  )
}
