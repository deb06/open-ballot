import React, { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { toast } from '../../lib/toast'

interface AdminUser {
  id: number
  name: string
  email: string
  role: string
  active: boolean
  ballotsCast?: number
}

export default function AdminUsers() {
  const { isAdmin } = useAuth()
  const platformAdmin = isAdmin()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('voter')
  const [creating, setCreating] = useState(false)
  const [csv, setCsv] = useState('')
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState('')

  const load = async (search = query) => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get<{ users: AdminUser[] }>(`/api/admin/users${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ''}`)
      setUsers(Array.isArray(response?.users) ? response.users : [])
    } catch (caught: any) {
      setError(caught?.message || 'Users could not be loaded.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load('') }, [])

  const createUser = async (event: React.FormEvent) => {
    event.preventDefault()
    setCreating(true)
    try {
      await api.post('/api/admin/users', { name, email, password, role })
      toast('User created.', 'success')
      setName(''); setEmail(''); setPassword(''); setRole('voter')
      await load()
    } catch (caught: any) {
      toast(caught?.message || 'Could not create user.', 'error')
    } finally {
      setCreating(false)
    }
  }

  const importUsers = async (event: React.FormEvent) => {
    event.preventDefault()
    setImporting(true)
    setImportResult('')
    try {
      const response = await api.post<{ created: number; skipped: number }>('/api/admin/users/import', { csv })
      setImportResult(`Created ${response.created} users, skipped ${response.skipped}.`)
      setCsv('')
      toast('User import complete.', 'success')
      await load()
    } catch (caught: any) {
      toast(caught?.message || 'Could not import users.', 'error')
    } finally {
      setImporting(false)
    }
  }

  const updateUser = async (user: AdminUser, patch: Partial<Pick<AdminUser, 'role' | 'active'>>) => {
    try {
      await api.patch(`/api/admin/users/${user.id}`, patch)
      toast('User updated.', 'success')
      await load()
    } catch (caught: any) {
      toast(caught?.message || 'Could not update user.', 'error')
    }
  }

  const roles = platformAdmin ? ['voter', 'observer', 'org_admin', 'admin'] : ['voter', 'observer', 'org_admin']

  return (
    <div className="px-4 lg:px-0 py-8">
      <header className="mb-8">
        <p className="eyebrow">Administration</p>
        <h1 className="type-display text-text mb-3">Voters</h1>
        <p className="type-card text-text-secondary">Search, create, and manage accounts in your scope.</p>
      </header>

      <form onSubmit={(event) => { event.preventDefault(); void load(query) }} className="flex flex-wrap gap-2 mb-6">
        <input className="input max-w-sm" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or email…" aria-label="Search users" />
        <button type="submit" className="btn btn-outline btn-sm">Search</button>
      </form>

      <form onSubmit={createUser} className="surface-quiet mb-8 space-y-4">
        <h2 className="type-h3 text-text mb-0">Create user</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="field"><label htmlFor="user-name">Name</label><input id="user-name" className="input" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} /></div>
          <div className="field"><label htmlFor="user-email">Email</label><input id="user-email" type="email" className="input" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
          <div className="field"><label htmlFor="user-password">Password</label><input id="user-password" type="password" className="input" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={12} /></div>
          <div className="field"><label htmlFor="user-role">Role</label><select id="user-role" className="select" value={role} onChange={(event) => setRole(event.target.value)}>{roles.map((item) => <option key={item} value={item}>{item}</option>)}</select></div>
        </div>
        <button type="submit" className="btn btn-primary btn-sm" disabled={creating}>{creating ? 'Creating…' : 'Create user'}</button>
      </form>

      <form onSubmit={importUsers} className="surface-quiet mb-8 space-y-4">
        <h2 className="type-h3 text-text mb-0">Import users from CSV</h2>
        <p className="type-meta text-text-muted mb-0">One user per line: <code>name,email,password</code>. Password is optional.</p>
        <div className="field"><label htmlFor="user-csv">CSV content</label><textarea id="user-csv" className="textarea font-mono" value={csv} onChange={(event) => setCsv(event.target.value)} rows={4} placeholder="Alex Rivera,alex@example.test,StrongPass#2026" required /></div>
        <button type="submit" className="btn btn-outline btn-sm" disabled={importing}>{importing ? 'Importing…' : 'Import users'}</button>
        {importResult && <div role="status" className="form-success">{importResult}</div>}
      </form>

      {loading ? <div className="surface-secondary type-card text-text-secondary">Loading users…</div> : error ? <div role="alert" className="form-error">{error}</div> : users.length === 0 ? <div className="surface-secondary type-card text-text-secondary">No users found.</div> : (
        <div className="space-y-3">
          {users.map((user) => (
            <article key={user.id} className="surface-secondary flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="min-w-0">
                <h2 className="type-h3 text-text mb-1">{user.name}</h2>
                <p className="type-meta text-text-secondary mb-0 break-all">{user.email} · {user.role} · {user.active ? 'Active' : 'Inactive'} · {user.ballotsCast ?? 0} ballots</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <select className="select w-auto" value={user.role} onChange={(event) => void updateUser(user, { role: event.target.value })} aria-label={`Role for ${user.name}`}>
                  {roles.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => void updateUser(user, { active: !user.active })}>{user.active ? 'Deactivate' : 'Activate'}</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
