import { describe, it, expect } from 'vitest'
import { releasedAmounts, compareAmounts } from './releasedAmounts'
import { savedTrainingSource, getTrainingSource, trainingBudget } from './trainingBudget'
import { phaseOneAgents } from './phaseOne.fixture'
import { previewRevision } from './scheduledPlan'

const targets = {
  cap: 20,
  core: 2,
  skills: { basic: 2, dodge: 1, assist: 1, special: 1, chain: 1 },
}
describe('released materials and preview quantities', () => {
  it('uses actual paid rows for the same released agent, and accounts for replacements', () => {
    // Robin: first promotion costs 24,000. Core A/B add 5,000 and 12,000.
    // One basic upgrade costs 2,000. No EXP or Cinema-derived levels.
    const current = releasedAmounts('agent-robin', targets)
    expect(current).toHaveLength(4)
    expect(current).toEqual(
      expect.arrayContaining([
        { itemId: '10', quantity: 43000 },
        { itemId: '100215', quantity: 4 },
        { itemId: '110517', quantity: 2 },
        { itemId: '100115', quantity: 2 },
      ]),
    )
    expect(compareAmounts(current!, current)).toEqual([])
    const old = [
      { itemId: '10', quantity: 41000 },
      { itemId: '100215', quantity: 4 },
      { itemId: '110511', quantity: 2 },
      { itemId: '100115', quantity: 2 },
    ]
    expect(compareAmounts(old, current)).toEqual([
      { itemId: '10', oldAmount: 41000, amount: 43000 },
      { itemId: '110511', oldAmount: 2, amount: 0 },
      { itemId: '110517', oldAmount: 0, amount: 2 },
    ])
    expect(compareAmounts(old, null)).toBeNull()
    expect(releasedAmounts('agent-robin', { ...targets, cap: 25 })).toBeNull()
    expect(
      releasedAmounts('agent-robin', { ...targets, skills: { ...targets.skills, chain: 13 } }),
    ).toBeNull()
  })
  it('requires the original release key and source and never promotes on the clock', () => {
    const agent = phaseOneAgents({ query: 'Kafka' })[0]!
    const row = {
      agentId: agent.stableId,
      version: agent.version,
      phase: agent.phase,
      source: previewRevision(agent)!,
    }
    expect(savedTrainingSource(row)).toEqual(getTrainingSource(agent))
    for (const patch of [
      { version: '3.2' },
      { phase: 'phase_i' },
      { agentId: 'agent-robin' },
      { source: 'different' },
    ])
      expect(savedTrainingSource({ ...row, ...patch })).toBeUndefined()
    for (const target of [
      targets,
      { cap: 60, core: 6, skills: { basic: 12, dodge: 12, assist: 12, special: 12, chain: 12 } },
    ]) {
      const expected = trainingBudget(savedTrainingSource(row)!, target)!.totals
      expect(compareAmounts(expected, releasedAmounts(agent.stableId, target))).toEqual([])
    }
    expect(releasedAmounts('agent-not-released', targets)).toBeNull()
  })
})
