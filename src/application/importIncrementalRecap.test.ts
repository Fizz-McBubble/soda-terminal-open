import { describe, expect, it } from 'vitest'
import type { AccountDriveDisc, AccountRosterRecord } from '../accounts/types'
import type { RosterAgent } from '../assault/types'
import { computeImportIncrementalRecap } from './importIncrementalRecap'

function makeDisc(id: string, rarity: 'S' | 'A' | 'B', level: number): AccountDriveDisc {
  return {
    scopedId: `account-test::${id}`,
    accountId: 'account-test',
    sourceLegacyId: null,
    migratedAt: null,
    id,
    setId: 'woodpecker-electro',
    slot: 1,
    level,
    rarity,
    mainStat: 'hp_flat',
    subStats: [],
    locked: false,
    favorite: false,
    tags: [],
    createdAt: '2026-12-17T00:00:00.000Z',
    updatedAt: '2026-12-17T00:00:00.000Z',
    dataVersion: '3.4',
  }
}

function makeAgent(overrides: Partial<RosterAgent> & { agentId: string }): RosterAgent {
  return {
    owned: true,
    priority: 1,
    level: 60,
    mindscape: 0,
    skills: '11/11/11/11/11/F',
    wEngine: '',
    refinement: 1,
    agentVersion: '3.4',
    completeness: 'complete',
    currentEquipment: 'known',
    source: 'asset_quick_read',
    manualSource: null,
    syncedAt: '2026-12-17T00:00:00.000Z',
    lockedFields: [],
    skillLevels: { basic: 11, dodge: 11, assist: 11, special: 11, chain: 11, core: 6 },
    wEngineDetails: { id: 'wengine-a', name: 'A', level: 60, refinement: 1 },
    wEngineCopyId: null,
    equippedDiscIds: null,
    ...overrides,
  }
}

function makeRoster(agents: RosterAgent[]): AccountRosterRecord {
  return {
    accountId: 'account-test',
    updatedAt: '2026-12-17T00:00:00.000Z',
    source: 'manual',
    roster: {
      schemaVersion: 3,
      sourceCompleteness: 'complete',
      bangboos: [],
      updatedAt: '2026-12-17T00:00:00.000Z',
      agents,
    },
  }
}

describe('computeImportIncrementalRecap', () => {
  it('counts new S discs, newly maxed +15 discs, and ignores A/B discs in S counters', () => {
    const before = {
      discs: [makeDisc('d1', 'S', 12), makeDisc('d2', 'S', 15)],
      roster: makeRoster([makeAgent({ agentId: 'agent-sunbringer', level: 50, mindscape: 0 })]),
    }
    const after = {
      discs: [
        makeDisc('d1', 'S', 15),
        makeDisc('d2', 'S', 15),
        makeDisc('d3', 'S', 0),
        makeDisc('d4', 'S', 15),
        makeDisc('d5', 'A', 12),
      ],
      roster: makeRoster([
        makeAgent({
          agentId: 'agent-sunbringer',
          level: 60,
          mindscape: 1,
          skillLevels: { basic: 11, dodge: 11, assist: 11, special: 12, chain: 11, core: 7 },
          wEngineDetails: { id: 'wengine-a', name: 'A', level: 60, refinement: 2 },
        }),
        makeAgent({ agentId: 'agent-robin', level: 40, mindscape: 0 }),
      ]),
    }

    const recap = computeImportIncrementalRecap(before, after)
    expect(recap.newSDiscs).toBe(2)
    expect(recap.upgradedSDiscs).toBe(1)
    expect(recap.newMaxedSDiscs).toBe(2)
    expect(recap.totalSDiscs).toBe(4)
    expect(recap.netDiscDelta).toBe(3)
    expect(recap.lowerRankChanges).toEqual([{ rank: 'A', added: 1, updated: 0, removed: 0 }])
    expect(recap.newAgents).toEqual([{ agentId: 'agent-robin', level: 40, mindscape: 0 }])
    expect(recap.upgradedAgents).toEqual([
      {
        agentId: 'agent-sunbringer',
        previousLevel: 50,
        nextLevel: 60,
        previousMindscape: 0,
        nextMindscape: 1,
        coreDelta: 1,
        skillDelta: 1,
        wEngineChanged: false,
        wEngineLevelUp: false,
        wEngineRefinementUp: true,
      },
    ])
    expect(recap.hasMeaningfulChanges).toBe(true)
  })

  it.each(['A', 'B'] as const)(
    'tracks %s inventory changes independently of S-rank analysis',
    (rank) => {
      const disc = makeDisc('one', rank, 0)
      const current = { discs: [disc], roster: null }
      const fresh = computeImportIncrementalRecap({ discs: [], roster: null }, current)
      expect(fresh).toMatchObject({
        hasMeaningfulChanges: true,
        newSDiscs: 0,
        totalSDiscs: 0,
        netDiscDelta: 1,
        lowerRankChanges: [{ rank, added: 1, updated: 0, removed: 0 }],
      })
      const next = computeImportIncrementalRecap(current, {
        discs: [makeDisc('other', rank, 0)],
        roster: null,
      })
      expect(next.netDiscDelta).toBe(0)
      expect(next.lowerRankChanges).toEqual([{ rank, added: 1, updated: 0, removed: 1 }])
      const upgraded = computeImportIncrementalRecap(current, {
        discs: [{ ...disc, level: 3 }],
        roster: null,
      })
      expect(upgraded.upgradedSDiscs).toBe(0)
      expect(upgraded.lowerRankChanges).toEqual([{ rank, added: 0, updated: 1, removed: 0 }])
    },
  )

  it('ignores import metadata and substat order on an A re-read, but notices corrected values', () => {
    const a = makeDisc('a', 'A', 0)
    a.subStats = [
      { stat: 'hp_flat', value: 79, upgrades: 0 },
      { stat: 'crit_rate', value: 1.6, upgrades: 0 },
    ]
    const prior = { discs: [a], roster: null }
    const repeat = {
      ...a,
      subStats: a.subStats.toReversed(),
      tags: ['keep'],
      updatedAt: '2026-12-27T00:00:00.000Z',
    }
    expect(computeImportIncrementalRecap(prior, { discs: [repeat], roster: null })).toMatchObject({
      hasMeaningfulChanges: false,
      lowerRankChanges: [],
    })
    repeat.subStats[1] = { ...repeat.subStats[1]!, value: 78 }
    expect(
      computeImportIncrementalRecap(prior, { discs: [repeat], roster: null }).lowerRankChanges,
    ).toEqual([{ rank: 'A', added: 0, updated: 1, removed: 0 }])
  })

  it('reports no meaningful changes on identical re-import', () => {
    const facts = {
      discs: [makeDisc('d1', 'S', 15)],
      roster: makeRoster([makeAgent({ agentId: 'agent-sunbringer' })]),
    }
    const recap = computeImportIncrementalRecap(facts, facts)
    expect(recap.hasMeaningfulChanges).toBe(false)
    expect(recap.newSDiscs).toBe(0)
    expect(recap.newMaxedSDiscs).toBe(0)
    expect(recap.newAgents).toEqual([])
    expect(recap.upgradedAgents).toEqual([])
  })
})
