/** Cardinality first, then either caller lexicographic order or score-aware global optimization. */
export type PortfolioCandidate = {
  candidate: { candidateId: string }
  memberIds: readonly string[]
}

export type PortfolioOptimizationObjective =
  | 'lexicographic'
  | 'balanced_max_min'
  | 'total_max_sum'

export type SolveMemberDisjointPortfolioOptions<T extends PortfolioCandidate> = {
  objective?: PortfolioOptimizationObjective
  /** Monotonic strength score per candidate (higher is better, e.g. 0-100 graduated score). */
  scoreOf?: (item: T) => number | null | undefined
  /** Cap candidate pool for score-aware global search so interactive UI stays fast. */
  candidatePoolLimit?: number
}

export function solveMemberDisjointPortfolio<T extends PortfolioCandidate>(
  ordered: readonly T[],
  teamCount: number,
  searchBudget = 50_000,
  options: SolveMemberDisjointPortfolioOptions<T> = {},
) {
  const requested = Number.isSafeInteger(teamCount) && teamCount > 0 ? teamCount : 0
  const budget = Number.isSafeInteger(searchBudget) && searchBudget > 0 ? searchBudget : 0
  const objective: PortfolioOptimizationObjective = options.objective ?? 'lexicographic'
  // Exact physical membership is the resource constraint. Keep the first ranked
  // variant of an identical trio; a different Bangboo does not add three agents.
  const seenIds = new Map<string, string>()
  const seenTrios = new Set<string>()
  const candidates: T[] = []
  const masks: bigint[] = []
  const memberBits = new Map<string, bigint>()
  for (const item of ordered) {
    const id = item.candidate.candidateId
    if (
      !id ||
      item.memberIds.length !== 3 ||
      new Set(item.memberIds).size !== 3 ||
      item.memberIds.some((member) => typeof member !== 'string' || !member.trim())
    )
      throw new Error('BOX 组合搜索收到无效的三人身份。')
    const key = JSON.stringify([...item.memberIds].sort())
    const prior = seenIds.get(id)
    if (prior !== undefined && prior !== key)
      throw new Error('BOX 组合搜索收到同一候选 ID 的冲突成员。')
    if (prior !== undefined) continue
    seenIds.set(id, key)
    if (seenTrios.has(key)) continue
    seenTrios.add(key)
    let mask = 0n
    for (const member of item.memberIds) {
      if (!memberBits.has(member)) memberBits.set(member, 1n << BigInt(memberBits.size))
      mask |= memberBits.get(member)!
    }
    candidates.push(item)
    masks.push(mask)
  }
  const greedy: number[] = []
  let used = 0n
  for (let i = 0; i < candidates.length && greedy.length < requested; i++) {
    if ((masks[i]! & used) !== 0n) continue
    greedy.push(i)
    used |= masks[i]!
  }

  const popcount = (value: bigint) => {
    let count = 0
    while (value) {
      value &= value - 1n
      count++
    }
    return count
  }

  // Score-aware global branch-and-bound for multi-team objectives (Deadly Assault 3-team
  // Max-Min floor protection or Max-Sum total strength).
  if (
    (objective === 'balanced_max_min' || objective === 'total_max_sum') &&
    requested >= 2 &&
    options.scoreOf &&
    candidates.length >= 2
  ) {
    const scoreOf = options.scoreOf
    const rawScores = candidates.map((item) => {
      const value = scoreOf(item)
      return typeof value === 'number' && Number.isFinite(value) ? value : 0
    })
    const poolLimit =
      Number.isSafeInteger(options.candidatePoolLimit) && (options.candidatePoolLimit ?? 0) >= requested
        ? options.candidatePoolLimit!
        : 90
    // Keep the top-scored candidates plus all greedy picks so cardinality never regresses.
    const rankedIndices = candidates
      .map((_, index) => index)
      .sort((left, right) => rawScores[right]! - rawScores[left]! || left - right)
    const poolSet = new Set(rankedIndices.slice(0, poolLimit))
    for (const idx of greedy) poolSet.add(idx)
    const pool = [...poolSet].sort(
      (left, right) => rawScores[right]! - rawScores[left]! || left - right,
    )
    const poolMasks = pool.map((idx) => masks[idx]!)
    const poolScores = pool.map((idx) => rawScores[idx]!)
    const poolSuffixUnion: bigint[] = new Array(pool.length + 1).fill(0n)
    for (let i = pool.length - 1; i >= 0; i--)
      poolSuffixUnion[i] = poolSuffixUnion[i + 1]! | poolMasks[i]!
    const upper = Math.min(requested, pool.length, Math.floor(memberBits.size / 3))

    const scoreTuple = (indices: readonly number[]) => {
      if (!indices.length) return { count: 0, min: -Infinity, sum: 0 }
      let min = Infinity
      let sum = 0
      for (const pIdx of indices) {
        const s = poolScores[pIdx]!
        if (s < min) min = s
        sum += s
      }
      return { count: indices.length, min, sum }
    }

    const lexEarlierOriginal = (left: readonly number[], right: readonly number[]) => {
      for (let i = 0; i < left.length; i++) {
        const a = pool[left[i]!]!
        const b = pool[right[i]!]!
        if (a !== b) return a < b
      }
      return false
    }

    const isBetter = (
      cand: readonly number[],
      candMin: number,
      candSum: number,
      inc: readonly number[],
      incMin: number,
      incSum: number,
    ) => {
      if (cand.length !== inc.length) return cand.length > inc.length
      if (objective === 'balanced_max_min') {
        if (candMin !== incMin) return candMin > incMin
        if (candSum !== incSum) return candSum > incSum
      } else {
        if (candSum !== incSum) return candSum > incSum
        if (candMin !== incMin) return candMin > incMin
      }
      return lexEarlierOriginal(cand, inc)
    }

    // Seed incumbent with score-sorted greedy so pruning kicks in immediately.
    const poolGreedy: number[] = []
    let poolUsed = 0n
    for (let i = 0; i < pool.length && poolGreedy.length < requested; i++) {
      if ((poolMasks[i]! & poolUsed) !== 0n) continue
      poolGreedy.push(i)
      poolUsed |= poolMasks[i]!
    }
    let best = [...poolGreedy]
    let bestMetrics = scoreTuple(best)
    let searchSteps = 0
    let exhausted = false
    const chosen: number[] = []

    function search(
      start: number,
      target: number,
      occupied: bigint,
      curMin: number,
      curSum: number,
    ) {
      if (chosen.length === target) {
        if (isBetter(chosen, curMin, curSum, best, bestMetrics.min, bestMetrics.sum)) {
          best = [...chosen]
          bestMetrics = { count: chosen.length, min: curMin, sum: curSum }
        }
        return
      }
      const needed = target - chosen.length
      if (pool.length - start < needed) return
      const possible = Math.floor(popcount(poolSuffixUnion[start]! & ~occupied) / 3)
      if (possible < needed) return

      // Optimistic upper bounds assuming next `needed` highest-scored items fit.
      if (best.length === target) {
        let optimisticSum = curSum
        for (let k = 0; k < needed; k++) optimisticSum += poolScores[start + k]!
        const optimisticMin = Math.min(curMin, poolScores[start + needed - 1]!)
        if (objective === 'balanced_max_min') {
          if (optimisticMin < bestMetrics.min) return
          if (optimisticMin === bestMetrics.min && optimisticSum < bestMetrics.sum) return
        } else {
          if (optimisticSum < bestMetrics.sum) return
          if (optimisticSum === bestMetrics.sum && optimisticMin < bestMetrics.min) return
        }
      }

      for (let i = start; i <= pool.length - needed; i++) {
        if (searchSteps >= budget) {
          exhausted = true
          return
        }
        searchSteps++
        const mask = poolMasks[i]!
        if ((mask & occupied) !== 0n) continue
        const s = poolScores[i]!
        const nextMin = chosen.length === 0 ? s : Math.min(curMin, s)
        const nextSum = curSum + s
        // Tight single-step pruning before descending.
        if (best.length === target && objective === 'balanced_max_min' && nextMin < bestMetrics.min) {
          // Since poolScores is non-increasing, no later index can beat nextMin either!
          break
        }
        chosen.push(i)
        search(i + 1, target, occupied | mask, nextMin, nextSum)
        chosen.pop()
        if (exhausted) return
      }
    }

    for (let target = upper; target >= Math.max(1, best.length); target--) {
      search(0, target, 0n, Infinity, 0)
      if (best.length === target) break
      if (exhausted) break
    }

    return {
      selected: best.map((pIdx) => candidates[pool[pIdx]!]!),
      status:
        best.length === requested
          ? exhausted
            ? ('budget_exhausted' as const)
            : ('complete' as const)
          : exhausted
            ? ('budget_exhausted' as const)
            : ('infeasible' as const),
      searchSteps,
    }
  }

  // A full greedy result is already the lexicographically first requested
  // tuple. Preserve the existing zero-search fast path.
  if (greedy.length === requested)
    return {
      selected: greedy.map((i) => candidates[i]!),
      status: 'complete' as const,
      searchSteps: 0,
    }

  let best = [...greedy]
  let searchSteps = 0
  let exhausted = false
  const suffixUnion: bigint[] = new Array(masks.length + 1).fill(0n)
  for (let i = masks.length - 1; i >= 0; i--) suffixUnion[i] = suffixUnion[i + 1]! | masks[i]!
  const upper = Math.min(requested, candidates.length, Math.floor(memberBits.size / 3))
  const lexEarlier = (left: readonly number[], right: readonly number[]) => {
    for (let i = 0; i < left.length; i++) {
      if (left[i] !== right[i]) return left[i]! < right[i]!
    }
    return false
  }
  const chosen: number[] = []
  const retain = () => {
    if (chosen.length > best.length || (chosen.length === best.length && lexEarlier(chosen, best)))
      best = [...chosen]
  }
  // Descending targets preserve the old objective. Every feasible partial node
  // improves the incumbent immediately, even if a larger target later times out.
  function find(start: number, target: number, occupied: bigint): number[] | null {
    retain()
    if (chosen.length === target) return [...chosen]
    const needed = target - chosen.length
    const possible = Math.min(
      candidates.length - start,
      Math.floor(popcount(suffixUnion[start]! & ~occupied) / 3),
    )
    if (possible < needed) return null
    for (let i = start; i <= candidates.length - needed; i++) {
      if (searchSteps >= budget) {
        exhausted = true
        return null
      }
      searchSteps++
      if ((masks[i]! & occupied) !== 0n) continue
      chosen.push(i)
      const result = find(i + 1, target, occupied | masks[i]!)
      chosen.pop()
      if (result) return result
      if (exhausted) return null
    }
    return null
  }
  // Use the fixed greedy lower bound: a partial improvement found while
  // rejecting a larger target still needs its own lexicographic tie search.
  for (let target = upper; target > greedy.length; target--) {
    const result = find(0, target, 0n)
    if (result) {
      return {
        selected: result.map((i) => candidates[i]!),
        status: target === requested ? ('complete' as const) : ('infeasible' as const),
        searchSteps,
      }
    }
    if (exhausted) break
  }
  return {
    selected: best.map((i) => candidates[i]!),
    status: exhausted ? ('budget_exhausted' as const) : ('infeasible' as const),
    searchSteps,
  }
}
