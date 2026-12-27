import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      await api.post('/api/auth/forgot-password', { email })
      setSent(true)
    } catch (caught: any) {
      setError(caught?.message || 'Could not send the reset link.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto py-6">
      <div className="surface-quiet">
        <p className="eyebrow">Account recovery</p>
        <h1 className="type-h2 text-text mb-2">Reset password</h1>
        <p className="type-card text-text-secondary mb-6">Enter your e-mail to receive a reset link.</p>

        {sent ? (
          <div role="status" className="form-success">
            If an active account matches that address, a reset link has been sent. Check your inbox.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div role="alert" className="form-error">{error}</div>}
            <div className="field">
              <label htmlFor="forgot-email">Email</label>
              <input id="forgot-email" type="email" className="input" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />
            </div>
            <button type="submit" className="btn btn-primary w-full" disabled={loading}>
              {loading ? 'Sending…' : 'Send reset link'}
            </button>
          </form>
        )}
        <p className="type-meta text-text-muted mt-4 mb-0"><Link to="/login" className="text-accent-bright">Back to sign in</Link></p>
      </div>
    </div>
  )
}
