const ACTION_LABELS = {
  'auth.register': 'Account registered',
  'auth.login': 'Signed in',
  'auth.logout': 'Signed out',
  'auth.password_change': 'Password changed',
  'auth.password_reset': 'Password reset',
  'auth.password_reset_requested': 'Password reset requested',
  'auth.verification_sent': 'Verification code sent',
  'vote.cast': 'Ballot cast',
  'poll.vote': 'Poll vote recorded',
  'election.create': 'Election created',
  'election.update': 'Election updated',
  'election.open': 'Election opened',
  'election.close': 'Election closed',
  'organization.register': 'Organization registered',
  'organization.update': 'Organization updated',
  'organization.invite': 'Invitation sent',
  'organization.status': 'Organization status changed',
  'user.create': 'User created',
  'user.update': 'User updated',
  'user.deactivate': 'User deactivated',
  'user.delete': 'User deleted',
  'api_key.create': 'API key created',
  'api_key.revoke': 'API key revoked',
  'data_request.create': 'Data request submitted',
  'data_request.resolve': 'Data request resolved',
}

export function describeAuditAction(action) {
  const value = typeof action === 'string' ? action.trim() : ''
  if (value === '') return 'Audit event'
  if (Object.hasOwn(ACTION_LABELS, value)) return ACTION_LABELS[value]
  return value.replace(/[._]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

export function shortAuditHash(hash, length = 12) {
  if (typeof hash !== 'string') return ''
  const value = hash.trim()
  if (value.length <= length) return value
  return `${value.slice(0, length)}…`
}

export function formatAuditTime(value, locale) {
  if (typeof value !== 'string' || value.trim() === '') return 'Time unavailable'
  const parsed = Date.parse(value)
  if (!Number.isFinite(parsed)) return 'Time unavailable'
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed)
}
