import { createEmptyRoster } from '../assault/catalog'
import type { CoreWarehouse } from '../accounts/coreFlow'
import type { DriveDisc } from '../domain/schemas'
import type { AccountLoadout } from '../optimizer/optimizeAccountBuilds'
import type { TeamExecution, TeamExecutionMember } from '../decision/teamExecutionProjection'

export const agentIds = ['agent-yixuan', 'agent-pan-yinhu', 'agent-astra'] as const

function disc(index: number): DriveDisc {
  return {
    id: `disc-${index}`,
    setId: 'set-woodpecker-electro',
    slot: ((index % 6) + 1) as DriveDisc['slot'],
    level: 15,
    rarity: 'S',
    mainStat: (
      ['hp_flat', 'atk_flat', 'def_flat', 'crit_dmg', 'physical_dmg', 'energy_regen'] as const
    )[index % 6]!,
    subStats: [
      { stat: 'crit_rate', value: 2.4, upgrades: 0 },
      {
        stat: index % 6 === 1 ? 'hp_flat' : 'atk_flat',
        value: index % 6 === 1 ? 336 : 57,
        upgrades: 2,
      },
      { stat: 'atk_percent', value: 6, upgrades: 1 },
      { stat: 'def_percent', value: 9.6, upgrades: 1 },
    ],
    locked: false,
    favorite: false,
    tags: [],
    createdAt: '2026-08-26T00:00:00.000Z',
    updatedAt: '2026-08-26T00:00:00.000Z',
    dataVersion: '3.1',
  }
}

export function allocation(): AccountLoadout[] {
  return agentIds.map((agentId, agentIndex) => {
    const discs = Array.from({ length: 6 }, (_, slot) => {
      const item = disc(agentIndex * 6 + slot)
      return {
        disc: item,
        score: 80 + slot,
        mainStatScore: 20,
        subStatScore: 60 + slot,
        effectiveRolls: 5,
        reasons: [],
        effectiveLines: 3,
        wastedUpgrades: 0,
      }
    })
    return {
      agentId,
      discs,
      totalScore: discs.reduce((total, item) => total + item.score, 0),
      setCounts: { 'set-woodpecker-electro': 6 },
      setPattern: '4+2',
      confidence: 'high',
      scenario: 'review',
      contextRationale: [],
      teamAssumptions: [],
      bangbooIds: [],
      degraded: false,
      degradeReasons: [],
    }
  })
}

export function warehouse(): CoreWarehouse {
  const roster = createEmptyRoster()
  roster.agents = roster.agents.map((agent) => {
    const index = agentIds.indexOf(agent.agentId as (typeof agentIds)[number])
    return index < 0
      ? agent
      : {
          ...agent,
          owned: true,
          wEngineCopyId: `copy-${index}`,
          equippedDiscIds: Array.from({ length: 6 }, (_, slot) => `disc-${index * 6 + slot}`),
        }
  })
  roster.wEngines = [
    {
      copyId: 'copy-0',
      engineId: 'wengine-14137',
      level: 60,
      refinement: 1,
      equippedAgentId: agentIds[0],
      manualSource: 'manual_override',
    },
    {
      copyId: 'copy-1',
      engineId: 'wengine-13142',
      level: 60,
      refinement: 1,
      equippedAgentId: agentIds[1],
      manualSource: 'manual_initial_default',
    },
    {
      copyId: 'copy-2',
      engineId: 'wengine-14131',
      level: 60,
      refinement: 1,
      equippedAgentId: agentIds[2],
      manualSource: 'manual_override',
    },
  ]
  return {
    accountId: 'account-team-presentation',
    account: null,
    roster,
    discs: Array.from({ length: 18 }, (_, index) => disc(index)),
  }
}

function member(index: number): TeamExecutionMember {
  return {
    agentId: agentIds[index]!,
    current: {
      wEngineCopyId: `copy-${index}`,
      discIds: Array.from({ length: 6 }, (_, slot) => `disc-${index * 6 + slot}`),
    },
    suggested: {
      wEngine: {
        engineId: ['wengine-14137', 'wengine-13142', 'wengine-14131'][index]!,
        copyId: `copy-${index}`,
        refinement: 1,
        fact: index === 1 ? 'manual_initial_default_assumption' : 'confirmed',
      },
      discIds: Array.from({ length: 6 }, (_, slot) => `disc-${index * 6 + slot}`),
    },
    actions: [{ kind: 'keep_current_build', agentId: agentIds[index]! }],
    impacts: [],
    status: 'ready',
  }
}

export function execution(): TeamExecution {
  return {
    contract: 'soda-team-execution/r1',
    candidateId: 'candidate-team',
    reusePolicy: 'cross_scenario_reuse',
    scenario: {
      identity: 'scenario:sheer_damage+sustained_boss',
      tags: ['sheer_damage', 'sustained_boss'],
    },
    memberIds: [...agentIds],
    bangbooId: 'bangboo-belion',
    members: [member(0), member(1), member(2)],
    physicalDiscIds: Array.from({ length: 18 }, (_, index) => `disc-${index}`),
    confirmedWEngineCopyIds: ['copy-0', 'copy-2'],
    status: 'ready',
    blockers: [],
    sideEffect: 'read_only',
  }
}
