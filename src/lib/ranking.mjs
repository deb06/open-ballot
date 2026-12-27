export function addRanking(ranking, candidateId) {
  if (!Array.isArray(ranking) || !Number.isSafeInteger(candidateId)) return Array.isArray(ranking) ? [...ranking] : []
  return ranking.includes(candidateId) ? [...ranking] : [...ranking, candidateId]
}

export function removeRanking(ranking, candidateId) {
  if (!Array.isArray(ranking)) return []
  return ranking.filter((id) => id !== candidateId)
}

export function moveRanking(ranking, candidateId, direction) {
  if (!Array.isArray(ranking)) return []
  const index = ranking.indexOf(candidateId)
  const nextIndex = index + direction
  if (index < 0 || nextIndex < 0 || nextIndex >= ranking.length) return [...ranking]
  const next = [...ranking]
  ;[next[index], next[nextIndex]] = [next[nextIndex], next[index]]
  return next
}
