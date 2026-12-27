import assert from 'node:assert/strict'
import test from 'node:test'
import { getElectionReadiness, getResultsVisibilityLabel } from '../src/lib/election-readiness.mjs'

test('marks a complete election as ready', () => {
  const readiness = getElectionReadiness({
    candidateCount: 3,
    registeredVoters: 12,
    opensAt: '2027-01-01T00:00:00Z',
    closesAt: '2027-01-02T00:00:00Z',
    resultsVisibility: 'after_close',
  })

  assert.equal(readiness.ready, true)
  assert.equal(readiness.completed, 4)
  assert.equal(readiness.total, 4)
})

test('identifies missing readiness items', () => {
  const readiness = getElectionReadiness({
    candidateCount: 1,
    registeredVoters: 0,
    opensAt: null,
    closesAt: '',
    resultsVisibility: '',
  })

  assert.equal(readiness.ready, false)
  assert.equal(readiness.completed, 0)
  assert.deepEqual(readiness.items.map((item) => item.ready), [false, false, false, false])
})

test('handles malformed readiness values safely', () => {
  const readiness = getElectionReadiness(null)
  assert.equal(readiness.ready, false)
  assert.equal(readiness.total, 4)
})

test('labels known and unknown results visibility values', () => {
  assert.equal(getResultsVisibilityLabel('after_close'), 'Results visible after close')
  assert.equal(getResultsVisibilityLabel('hidden'), 'Results hidden')
  assert.equal(getResultsVisibilityLabel('unknown'), 'Results visibility not set')
})
