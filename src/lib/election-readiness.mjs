const RESULTS_VISIBILITY_LABELS = {
  always: 'Results visible during voting',
  after_vote: 'Results visible after voting',
  after_close: 'Results visible after close',
  hidden: 'Results hidden',
}

export function getResultsVisibilityLabel(value) {
  return Object.hasOwn(RESULTS_VISIBILITY_LABELS, value) ? RESULTS_VISIBILITY_LABELS[value] : 'Results visibility not set'
}

export function getElectionReadiness(election) {
  const candidateCount = Number(election?.candidateCount)
  const registeredVoters = Number(election?.registeredVoters)
  const opensAt = typeof election?.opensAt === 'string' && election.opensAt.trim() !== ''
  const closesAt = typeof election?.closesAt === 'string' && election.closesAt.trim() !== ''
  const resultsVisibility = typeof election?.resultsVisibility === 'string' && election.resultsVisibility.trim() !== ''

  const items = [
    { key: 'candidates', label: 'At least two candidates added', ready: Number.isFinite(candidateCount) && candidateCount >= 2 },
    { key: 'voters', label: 'Voter register has at least one voter', ready: Number.isFinite(registeredVoters) && registeredVoters > 0 },
    { key: 'dates', label: 'Opening and closing dates set', ready: opensAt && closesAt },
    { key: 'privacy', label: 'Results visibility confirmed', ready: resultsVisibility },
  ]

  return {
    items,
    ready: items.every((item) => item.ready),
    completed: items.filter((item) => item.ready).length,
    total: items.length,
  }
}
