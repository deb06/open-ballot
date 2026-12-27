import React, { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../../lib/api'

export default function ResetPassword() {
  const { token } = useParams()
  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    if (!token) {
      setError('This reset link is missing its token.')
      return
    }
    if (newPassword !== confirm) {
      setError('Passwords do not match.')
      return
    }
    if (newPassword.length < 12) {
      setError('Use a password with at least 12 characters.')
      return
    }
    setLoading(true)
    try {
      await api.post('/api/auth/reset-password', { token, newPassword })
      setDone(true)
    } catch (caught: any) {
      setError(caught?.message || 'Could not reset your password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto py-6">
      <div className="surface-quiet">
        <p className="eyebrow">Account recovery</p>
        <h1 className="type-h2 text-text mb-2">Choose a new password</h1>
        <p className="type-card text-text-secondary mb-6">Set a new password for your Open Ballot account.</p>

        {done ? (
          <div role="status" className="form-success">
            Password updated. You can now <Link to="/login" className="text-accent-bright">sign in</Link>.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div role="alert" className="form-error">{error}</div>}
            <div className="field">
              <label htmlFor="reset-password">New password</label>
              <input id="reset-password" type="password" className="input" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="At least 12 characters" required minLength={12} autoComplete="new-password" />
            </div>
            <div className="field">
              <label htmlFor="reset-confirm">Confirm new password</label>
              <input id="reset-confirm" type="password" className="input" value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="Repeat your password" required minLength={12} autoComplete="new-password" />
            </div>
            <button type="submit" className="btn btn-primary w-full" disabled={loading}>
              {loading ? 'Updating…' : 'Reset password'}
            </button>
          </form>
        )}
        <p className="type-meta text-text-muted mt-4 mb-0"><Link to="/login" className="text-accent-bright">Back to sign in</Link></p>
      </div>
    </div>
  )
}
