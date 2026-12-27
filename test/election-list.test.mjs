import assert from 'node:assert/strict'
import test from 'node:test'
import {
  canUserVoteInElection,
  filterAndSortElections,
  formatElectionDate,
  getTurnoutPercent,
  hydrateElectionDetail,
  getTurnoutRatio,
  normalizeElectionList,
} from '../src/lib/election-list.mjs'

const elections = [
  { id: 1, title: 'Open 1', status: 'open', closesAt: '2027-03-10T00:00:00Z', createdAt: '2027-01-01T00:00:00Z', totalVotes: 20, registeredVoters: 100 },
  { id: 2, title: 'Scheduled 2', status: 'scheduled', opensAt: '2027-02-01T00:00:00Z', createdAt: '2027-01-03T00:00:00Z', totalVotes: 0, registeredVoters: 0 },
  { id: 3, title: 'Closed 3', status: 'closed', closesAt: '2027-01-20T00:00:00Z', createdAt: '2027-01-02T00:00:00Z', totalVotes: 45, registeredVoters: 50 },
  { id: 4, title: 'Open no date', status: 'open', closesAt: null, createdAt: '2027-01-04T00:00:00Z', totalVotes: 1, registeredVoters: 0 },
]

test('filters by status without changing the source list', () => {
  const source = [...elections]
  const open = filterAndSortElections(source, 'open', 'newest')

  assert.deepEqual(open.map((item) => item.id), [4, 1])
  assert.deepEqual(source.map((item) => item.id), [1, 2, 3, 4])
})

test('closing order groups open, scheduled, then closed and puts missing dates last', () => {
  const result = filterAndSortElections(elections, 'all', 'closing')
  assert.deepEqual(result.map((item) => item.id), [1, 4, 2, 3])
})

test('newest order sorts valid timestamps descending and missing timestamps last', () => {
  const result = filterAndSortElections([
    { id: 1, title: 'No date', status: 'open', createdAt: null },
    { id: 2, title: 'Older', status: 'open', createdAt: '2027-01-01T00:00:00Z' },
    { id: 3, title: 'Newer', status: 'open', createdAt: '2027-01-03T00:00:00Z' },
  ], 'all', 'newest')

  assert.deepEqual(result.map((item) => item.id), [3, 2, 1])
})

test('turnout sorting puts missing denominators last and computes finite percentages', () => {
  const result = filterAndSortElections(elections, 'all', 'turnout')
  assert.deepEqual(result.map((item) => item.id), [3, 1, 2, 4])
  assert.equal(getTurnoutPercent(elections[0]), 20)
  assert.equal(getTurnoutPercent(elections[2]), 90)
  assert.equal(getTurnoutPercent(elections[1]), null)
  assert.equal(getTurnoutPercent({ totalVotes: 3, registeredVoters: 0 }), null)
})

test('invalid dates are ignored rather than throwing or producing a label', () => {
  assert.equal(formatElectionDate(null), null)
  assert.equal(formatElectionDate('not-a-date'), null)
  assert.equal(typeof formatElectionDate('2027-05-12T00:00:00Z'), 'string')
})

test('malformed election records are dropped and missing fields receive safe defaults', () => {
  const normalized = normalizeElectionList([
    null,
    { id: 'not-an-id', title: 'Broken', status: 'open' },
    { id: 8, title: 'Unknown state', status: 'pending' },
    { id: 9, title: 'Valid election', status: 'open', candidateCount: 2.8, totalVotes: -1, registeredVoters: '7.9' },
    { id: 10, title: 'Invalid organization', status: 'open', organizationId: 'invalid' },
    { id: 9, title: 'Duplicate election', status: 'closed' },
  ])

  assert.equal(normalized.length, 1)
  assert.equal(normalized[0].id, 9)
  assert.equal(normalized[0].title, 'Valid election')
  assert.equal(normalized[0].description, '')
  assert.equal(normalized[0].candidateCount, 2)
  assert.equal(normalized[0].totalVotes, 0)
  assert.equal(normalized[0].registeredVoters, 7)
  assert.deepEqual(normalizeElectionList([{ id: 10, title: 'Organization election', status: 'open', organizationId: '42' }])[0].organizationId, 42)
})

test('turnout sorting preserves ratio precision when displayed percentages round equally', () => {
  const lower = { id: 11, title: 'Lower rate', status: 'closed', totalVotes: 9, registeredVoters: 91 }
  const higher = { id: 12, title: 'Higher rate', status: 'closed', totalVotes: 10, registeredVoters: 101 }

  assert.equal(getTurnoutPercent(lower), getTurnoutPercent(higher))
  assert.ok(getTurnoutRatio(higher) > getTurnoutRatio(lower))
  assert.deepEqual(filterAndSortElections([lower, higher], 'all', 'turnout').map((item) => item.id), [12, 11])
})

test('election detail attaches top-level API candidates and drops malformed entries', () => {
  const detail = hydrateElectionDetail({
    election: { id: 33, title: 'Detail response' },
    candidates: [
      { id: '4', name: 'Candidate Four', party: null, bio: 'Bio' },
      null,
      { id: 'invalid', name: 'Broken candidate' },
    ],
  })

  assert.deepEqual(detail.candidates, [{ id: 4, name: 'Candidate Four', party: '', bio: 'Bio' }])
  assert.equal(hydrateElectionDetail({ election: { id: 33 }, candidates: null }), null)
})

test('organization ballot actions require a matching member role', () => {
  const publicElection = { organizationId: null }
  const organizationElection = { organizationId: 42 }

  assert.equal(canUserVoteInElection(publicElection, { role: 'voter' }), true)
  assert.equal(canUserVoteInElection(publicElection, { role: 'observer' }), false)
  assert.equal(canUserVoteInElection(organizationElection, { role: 'voter', organizationId: 42 }), true)
  assert.equal(canUserVoteInElection(organizationElection, { role: 'org_admin', organizationId: 42 }), true)
  assert.equal(canUserVoteInElection(organizationElection, { role: 'observer', organizationId: 42 }), false)
  assert.equal(canUserVoteInElection(organizationElection, { role: 'voter', organizationId: 7 }), false)
  assert.equal(canUserVoteInElection(organizationElection, { role: 'admin', organizationId: null }), false)
  assert.equal(canUserVoteInElection(organizationElection, null), false)
})
