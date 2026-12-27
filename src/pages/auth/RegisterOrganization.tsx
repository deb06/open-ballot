import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { toast } from '../../lib/toast'

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export default function RegisterOrganization() {
  const navigate = useNavigate()
  const { refresh } = useAuth()
  const [organizationName, setOrganizationName] = useState('')
  const [slug, setSlug] = useState('')
  const [domain, setDomain] = useState('')
  const [membershipMode, setMembershipMode] = useState<'domain' | 'invite'>('domain')
  const [adminName, setAdminName] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleOrganizationName = (value: string) => {
    setOrganizationName(value)
    if (!slug || slug === slugify(organizationName)) {
      setSlug(slugify(value))
    }
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    if (adminPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (adminPassword.length < 12) {
      setError('Use a password with at least 12 characters.')
      return
    }

    setLoading(true)
    try {
      await api.post('/api/organizations/register', {
        organizationName,
        slug,
        domain,
        membershipMode,
        adminName,
        adminEmail,
        adminPassword,
      })
      await refresh()
      toast('Organization registered. Welcome to your admin dashboard.', 'success')
      navigate('/admin/org', { replace: true })
    } catch (caught: any) {
      const message = caught?.message || 'Organization registration failed.'
      setError(message)
      toast(message, 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto py-6">
      <div className="surface-quiet">
        <p className="eyebrow">For election administrators</p>
        <h1 className="type-h2 text-text mb-2">Register your organization</h1>
        <p className="type-card text-text-secondary mb-6">
          Create an organization workspace, then manage elections, candidates, members, and audit activity.
        </p>

        {error && <div role="alert" className="form-error mb-5">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="field">
              <label htmlFor="org-name">Organization name</label>
              <input id="org-name" className="input" value={organizationName} onChange={(event) => handleOrganizationName(event.target.value)} required minLength={2} maxLength={160} />
            </div>
            <div className="field">
              <label htmlFor="org-slug">Organization slug</label>
              <input id="org-slug" className="input font-mono" value={slug} onChange={(event) => setSlug(slugify(event.target.value))} required minLength={2} maxLength={80} placeholder="student-council" />
              <p className="type-meta text-text-muted mt-1 mb-0">Used in your public organization URL.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="field">
              <label htmlFor="org-domain">Email domain</label>
              <input id="org-domain" className="input" value={domain} onChange={(event) => setDomain(event.target.value)} placeholder="university.edu" />
              <p className="type-meta text-text-muted mt-1 mb-0">Members with this email domain can join automatically.</p>
            </div>
            <div className="field">
              <label htmlFor="org-mode">Membership mode</label>
              <select id="org-mode" className="select" value={membershipMode} onChange={(event) => setMembershipMode(event.target.value as 'domain' | 'invite')}>
                <option value="domain">Domain-based membership</option>
                <option value="invite">Invite-only membership</option>
              </select>
            </div>
          </div>

          <div className="border-t border-[var(--line)] pt-5">
            <h2 className="type-h3 text-text mb-4">Organization administrator</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="field">
                <label htmlFor="org-admin-name">Admin name</label>
                <input id="org-admin-name" className="input" value={adminName} onChange={(event) => setAdminName(event.target.value)} required minLength={2} maxLength={80} />
              </div>
              <div className="field">
                <label htmlFor="org-admin-email">Admin email</label>
                <input id="org-admin-email" type="email" className="input" value={adminEmail} onChange={(event) => setAdminEmail(event.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="org-admin-password">Password</label>
                <input id="org-admin-password" type="password" className="input" value={adminPassword} onChange={(event) => setAdminPassword(event.target.value)} required minLength={12} autoComplete="new-password" />
              </div>
              <div className="field">
                <label htmlFor="org-admin-confirm">Confirm password</label>
                <input id="org-admin-confirm" type="password" className="input" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={12} autoComplete="new-password" />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-5">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Registering…' : 'Register organization'}
            </button>
            <Link to="/login" className="btn btn-ghost">Already have an account? Sign in</Link>
          </div>
        </form>
      </div>
    </div>
  )
}
