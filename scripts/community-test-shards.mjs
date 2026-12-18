import { communityTests } from './community-test-manifest.mjs'
import timings from './community-test-timings.v1.json' with { type: 'json' }

export function assertCompleteCommunityShardPlan(files, shards) {
  const expected = new Set(files)
  if (expected.size !== files.length) throw new Error('Duplicate community test in the manifest')
  const seen = new Set()
  for (const file of shards.flat()) {
    if (!expected.has(file)) throw new Error(`Unexpected community test in the shards: ${file}`)
    if (seen.has(file)) throw new Error(`Duplicate community test in the shards: ${file}`)
    seen.add(file)
  }
  const missing = files.filter((file) => !seen.has(file))
  if (missing.length)
    throw new Error(`Missing community tests in the shards: ${missing.join(', ')}`)
}

export const communityTestShardCount = 8

export function planCommunityTestShards(
  files = communityTests,
  costs = timings.completionGapsMsByFile,
  shardCount = communityTestShardCount,
) {
  const measured = files.flatMap((file) => {
    if (!Object.hasOwn(costs, file)) return []
    const cost = costs[file]
    if (!Number.isSafeInteger(cost) || cost <= 0)
      throw new Error(`Invalid community test weight: ${file}`)
    return [cost]
  })
  measured.sort((a, b) => a - b)
  const defaultCost = measured[Math.floor(measured.length / 2)] ?? 1000
  const ranked = [...files]
    .sort()
    .map((file) => ({ file, cost: Object.hasOwn(costs, file) ? costs[file] : defaultCost }))
    .sort((a, b) => b.cost - a.cost)
  const buckets = Array.from({ length: shardCount }, () => ({ files: [], cost: 0 }))
  for (const { file, cost } of ranked) {
    const shortest = buckets.reduce((first, next) => (first.cost <= next.cost ? first : next))
    shortest.files.push(file)
    shortest.cost += cost
  }
  const shards = buckets.map((bucket) => bucket.files)
  assertCompleteCommunityShardPlan(files, shards)
  return shards
}
