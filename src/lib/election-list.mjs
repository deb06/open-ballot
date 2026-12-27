const STATUS_ORDER = { open: 0, scheduled: 1, closed: 2 }
const FILTERS = new Set(['all', 'open', 'scheduled', 'closed'])
const SORTS = new Set(['closing', 'newest', 'turnout'])

function timestamp(value) {
  if (typeof value !== 'string' || value.trim() === '') return null
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}

function nonNegativeNumber(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0
}

function compareNullableDates(a, b, direction = 1) {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1
  return (a - b) * direction
}

function compareIds(a, b, direction = 1) {
  return (a.id - b.id) * direction
}

export function normalizeElectionList(value) {
  if (!Array.isArray(value)) return []

  const seenIds = new Set()
  return value.flatMap((candidate) => {
    if (candidate === null || typeof candidate !== 'object' || Array.isArray(candidate)) return []

    const id = Number(candidate.id)
    const title = typeof candidate.title === 'string' ? candidate.title.trim() : ''
    const organizationId = candidate.organizationId === null || candidate.organizationId === undefined
      ? null
      : Number(candidate.organizationId)
    if (!Number.isSafeInteger(id) || id <= 0 || title === '' || !Object.hasOwn(STATUS_ORDER, candidate.status) || seenIds.has(id)) return []
    if (organizationId !== null && (!Number.isSafeInteger(organizationId) || organizationId <= 0)) return []
    seenIds.add(id)

    return [{
      ...candidate,
      id,
      title,
      description: typeof candidate.description === 'string' ? candidate.description : '',
      status: candidate.status,
      kind: candidate.kind === 'poll' ? 'poll' : 'election',
      organizationId,
      opensAt: typeof candidate.opensAt === 'string' ? candidate.opensAt : null,
      closesAt: typeof candidate.closesAt === 'string' ? candidate.closesAt : null,
      createdAt: typeof candidate.createdAt === 'string' ? candidate.createdAt : null,
      candidateCount: nonNegativeNumber(candidate.candidateCount),
      totalVotes: nonNegativeNumber(candidate.totalVotes),
      registeredVoters: nonNegativeNumber(candidate.registeredVoters),
      hasVoted: candidate.hasVoted === true,
      resultsVisible: candidate.resultsVisible === true,
    }]
  })
}

export function getTurnoutRatio(election) {
  const votes = Number(election?.totalVotes)
  const voters = Number(election?.registeredVoters)
  if (!Number.isFinite(votes) || votes < 0 || !Number.isFinite(voters) || voters <= 0) return null
  return votes / voters
}

export function getTurnoutPercent(election) {
  const ratio = getTurnoutRatio(election)
  return ratio === null ? null : Math.round(ratio * 100)
}

export function formatElectionDate(value, locale) {
  const parsed = timestamp(value)
  if (parsed === null) return null
  return new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric' }).format(parsed)
}

export function hydrateElectionDetail(payload) {
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) return null
  const election = payload.election
  if (election === null || typeof election !== 'object' || Array.isArray(election) || !Array.isArray(payload.candidates)) return null

  const candidates = payload.candidates.flatMap((candidate) => {
    if (candidate === null || typeof candidate !== 'object' || Array.isArray(candidate)) return []
    const id = Number(candidate.id)
    const name = typeof candidate.name === 'string' ? candidate.name.trim() : ''
    if (!Number.isSafeInteger(id) || id <= 0 || name === '') return []
    return [{
      id,
      name,
      party: typeof candidate.party === 'string' ? candidate.party : '',
      bio: typeof candidate.bio === 'string' ? candidate.bio : null,
    }]
  })

  return { ...election, candidates }
}

export function canUserVoteInElection(election, user) {
  if (user === null || typeof user !== 'object') return false
  if (!['admin', 'voter', 'org_admin'].includes(user.role)) return false

  if (election?.organizationId === null || election?.organizationId === undefined) return true
  if (!['voter', 'org_admin'].includes(user.role)) return false

  const electionOrganizationId = Number(election.organizationId)
  const userOrganizationId = Number(user.organizationId)
  return Number.isSafeInteger(electionOrganizationId)
    && Number.isSafeInteger(userOrganizationId)
    && electionOrganizationId > 0
    && electionOrganizationId === userOrganizationId
}

export function filterAndSortElections(elections, statusFilter = 'all', sortOrder = 'closing') {
  const safeElections = normalizeElectionList(elections)
  const filter = FILTERS.has(statusFilter) ? statusFilter : 'all'
  const sort = SORTS.has(sortOrder) ? sortOrder : 'closing'
  const result = safeElections.filter((election) => filter === 'all' || election.status === filter)

  return result.sort((a, b) => {
    if (sort === 'closing') {
      const statusDifference = STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
      if (statusDifference !== 0) return statusDifference
      const aDate = timestamp(a.status === 'scheduled' ? a.opensAt : a.closesAt)
      const bDate = timestamp(b.status === 'scheduled' ? b.opensAt : b.closesAt)
      return compareNullableDates(aDate, bDate) || compareIds(a, b)
    }

    if (sort === 'turnout') {
      const aTurnout = getTurnoutRatio(a)
      const bTurnout = getTurnoutRatio(b)
      if (aTurnout === null && bTurnout !== null) return 1
      if (aTurnout !== null && bTurnout === null) return -1
      if (aTurnout !== null && bTurnout !== null && aTurnout !== bTurnout) return bTurnout - aTurnout
      return compareIds(a, b)
    }

    const byCreation = compareNullableDates(timestamp(a.createdAt), timestamp(b.createdAt), -1)
    return byCreation || compareIds(a, b, -1)
  })
}
