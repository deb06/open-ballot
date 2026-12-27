import assert from 'node:assert/strict'
import test from 'node:test'
import { describeAuditAction, formatAuditTime, shortAuditHash } from '../src/lib/audit-timeline.mjs'

test('describes known audit actions in plain language', () => {
  assert.equal(describeAuditAction('vote.cast'), 'Ballot cast')
  assert.equal(describeAuditAction('auth.login'), 'Signed in')
  assert.equal(describeAuditAction('organization.invite'), 'Invitation sent')
})

test('falls back to a readable label for unknown actions', () => {
  assert.equal(describeAuditAction('custom.event_name'), 'Custom Event Name')
  assert.equal(describeAuditAction(''), 'Audit event')
  assert.equal(describeAuditAction(null), 'Audit event')
})

test('shortens hashes and handles invalid values', () => {
  assert.equal(shortAuditHash('abcdef1234567890'), 'abcdef123456…')
  assert.equal(shortAuditHash('abc'), 'abc')
  assert.equal(shortAuditHash(null), '')
})

test('formats valid timestamps and handles invalid values', () => {
  assert.equal(formatAuditTime(null), 'Time unavailable')
  assert.equal(formatAuditTime('not-a-date'), 'Time unavailable')
  assert.equal(typeof formatAuditTime('2027-01-02T03:04:05Z', 'en-US'), 'string')
})
