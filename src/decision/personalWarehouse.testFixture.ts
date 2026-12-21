import { createEmptyRoster } from '../assault/catalog'
import { defaultTeamPortfolioPreference } from '../accounts/teamPortfolioPreference'
import type { AccountDecisionQueryInput } from '../application/calculationQueryContract'
import type { DriveDisc } from '../domain/schemas'
import { getCandidateWarehouseConstraint } from '../gameDataPacks/candidateWarehouseConstraints'
export function disc(slot: 1 | 2 | 3 | 4 | 5 | 6, id: string): DriveDisc {
  const constraint = getCandidateWarehouseConstraint('agent-billy')!
  const plan = constraint.setPlans![0]!
  return {
    id,
    slot,
    setId: slot <= 4 ? plan.primarySetIds[0]! : plan.secondarySetIds[0]!,
    level: 15,
    rarity: 'S',
    mainStat:
      slot === 1
        ? 'hp_flat'
        : slot === 2
          ? 'atk_flat'
          : slot === 3
            ? 'def_flat'
            : constraint.mainStats[String(slot) as '4' | '5' | '6']![0]!,
    subStats: [],
    locked: false,
    favorite: false,
    tags: [],
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-01T00:00:00.000Z',
    dataVersion: '3.1',
  }
}

export function input(): AccountDecisionQueryInput {
  const roster = createEmptyRoster('2026-09-01T00:00:00.000Z')
  roster.agents = roster.agents.map((agent) =>
    agent.agentId === 'agent-billy' || agent.agentId === 'agent-anby'
      ? { ...agent, owned: true }
      : agent,
  )
  return {
    warehouse: {
      accountId: 'account-development-query',
      account: null,
      roster,
      discs: Array.from({ length: 12 }, (_, index) =>
        disc(((index % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6, `disc-${index}`),
      ),
    },
    drafts: [
      {
        scopedId: 'account-development-query:anby-plan',
        accountId: 'account-development-query',
        id: 'anby-plan',
        kind: 'agent',
        name: '安比方案',
        state: 'saved',
        selection: { agentIds: ['agent-anby'], bangbooId: null, scenario: 'general' },
        manualOverrides: {
          wEngineDirection: 'none',
          discDirection: 'none',
          progressionDirection: 'none',
          notes: 'fixture',
        },
        knowledgeRefs: [],
        warehouseRefs: ['disc-0', 'disc-1', 'disc-2', 'disc-3', 'disc-4', 'disc-5'],
        comparisonCapability: 'direction',
        createdAt: '2026-09-01T00:00:00.000Z',
        updatedAt: '2026-09-01T00:00:00.000Z',
        revision: 1,
      },
    ],
    activePlanIds: { 'agent-anby': 'anby-plan' },
    developmentPriorityAgentIds: ['agent-billy'],
    preference: defaultTeamPortfolioPreference,
  }
}
