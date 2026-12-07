import { expect, it } from 'vitest'
import { createEmptyRoster } from '../accounts/rosterHydration'
import { publicDevelopmentDirectoryCatalog } from '../application/publicDevelopmentDirectoryCatalog'
import { projectDevelopmentWorkbenchEquipmentFacts } from '../application/developmentWorkbenchPresentationProjection'
import { createAgentDevelopmentWorkbenchData } from './createAgentDevelopmentWorkbenchData'
import { targetTeamBuildDirectionConditions } from '../application/targetTeamEffectivePotentialConditions'
import { teamPlanBuildDirections } from './teamPlanBuildDirections'
import { getCandidateWarehouseConstraintForTeam } from '../gameDataPacks/candidateWarehouseConstraints'
import type { RosterAgent } from '../assault/types'

const roster = createEmptyRoster()
const actor: RosterAgent = {
  ...roster.agents.find((agent) => agent.agentId === 'agent-billy')!,
  owned: true,
  level: 60,
  mindscape: 0,
  progressionManuallySet: true,
  wEngineCopyId: null,
  wEngineDetails: { id: 'wengine-13004', name: '星徽引擎', level: 40, ascension: 3, refinement: 2 },
}
const equipment = projectDevelopmentWorkbenchEquipmentFacts(
  {
    account: null,
    accountId: 'account-engine-fixture',
    roster: { ...roster, agents: [actor], wEngines: [] },
    discs: [],
  },
  actor.agentId,
)!
function project(agent: RosterAgent, activeRoster?: typeof roster) {
  return createAgentDevelopmentWorkbenchData({
    agentId: agent.agentId,
    agent,
    roster: activeRoster,
    catalog: publicDevelopmentDirectoryCatalog.find((row) => row.stableId === agent.agentId)!,
    legacyCatalog: undefined,
    equipment,
    routeProjection: null,
    selectedDiscs: [],
    planningDrafts: [],
    accountId: 'account-engine-fixture',
    requestedPlanId: null,
    candidateSnapshot: null,
    candidateSnapshotStale: false,
    currentCandidateSnapshot: null,
    selectedCandidateIndex: 0,
    candidates: [],
    selectedCandidate: undefined,
    candidateLoadout: undefined,
    candidateChoices: [],
    hasComparablePlan: false,
    replacementCount: undefined,
    analysisRequested: false,
    savedAgentBuild: undefined,
  })
}

it('keeps fresh current equipment ahead of a stale captured route', () => {
  const updated = {
    ...actor,
    wEngineDetails: {
      id: 'wengine-13003',
      name: '雨林饕客',
      level: 51,
      ascension: null,
      refinement: null,
    },
  }
  const before = JSON.stringify({ updated, equipment })
  expect(project(updated).engine).toMatchObject({
    currentId: 'wengine-13003',
    name: '雨林饕客',
    level: 51,
    refinement: null,
    visual: { entityId: 'wengine-13003' },
  })
  expect(JSON.stringify({ updated, equipment })).toBe(before)
})

it('does not restore cleared equipment from the previous route', () => {
  const updated = {
    ...actor,
    wEngineDetails: { id: '', name: '', level: null, ascension: null, refinement: null },
  }
  expect(project(updated).engine).toMatchObject({
    currentId: null,
    name: '未记录音擎',
    level: null,
    refinement: null,
  })
  expect(project(updated).engine.visual).toBeUndefined()
})

it('retains resolved copy facts only for an existing copy link', () => {
  const linked = {
    ...actor,
    wEngineCopyId: 'synthetic-owned-copy',
    wEngineDetails: { id: '', name: '', level: null, ascension: null, refinement: null },
  }
  expect(project(linked).engine).toMatchObject({
    currentId: 'wengine-13004',
    name: '星徽引擎',
    level: 40,
    refinement: 2,
  })
})

it('keeps Sunbringer penetration visible with its own target and selects the exact guide when owned', () => {
  const memberIds = ['agent-sunbringer', 'agent-robin', 'agent-rina'] as const
  const activeRoster = {
    ...roster,
    agents: roster.agents.map((entry) => ({
      ...entry,
      owned: memberIds.some((id) => id === entry.agentId),
    })),
  }
  const sunbringer = activeRoster.agents.find(({ agentId }) => agentId === memberIds[0])!
  const guide = project(sunbringer, activeRoster).graduation
  const penetration = guide.discs.teamDirections?.find(({ title }) => title === '穿透配装')
  expect(penetration?.memberIds).toEqual(memberIds)
  expect(penetration?.description).toContain('河豚电音2件')
  expect(penetration?.description).toContain('5号位穿透率')
  expect(penetration?.team).toBe('搭配知更鸟、丽娜')
  expect(penetration?.target).toContain('124%')
  expect(penetration?.note).toContain('1,800')
  expect(penetration?.selectableDirectionId).toMatch(/sunbringer-robin-rina-penetration$/u)
  expect(guide.panel[0]?.value).toContain('128%')
})

it('offers both valid Nangong source choices for each conflicting trio', () => {
  const memberSets = [
    ['agent-miyabi', 'agent-nangong', 'agent-yuzuha'],
    ['agent-miyabi', 'agent-nangong', 'agent-nicole'],
    ['agent-alice', 'agent-nangong', 'agent-yuzuha'],
    ['agent-yanagi', 'agent-nangong', 'agent-yuzuha'],
  ]
  const owned = new Set(memberSets.flat())
  const activeRoster = {
    ...roster,
    agents: roster.agents.map((agent) => ({ ...agent, owned: owned.has(agent.agentId) })),
  }
  const nangong = activeRoster.agents.find(({ agentId }) => agentId === 'agent-nangong')!
  for (const memberIds of memberSets) {
    const choices = teamPlanBuildDirections({ memberIds, roster: activeRoster }).filter(
      (option) => option.agentId === nangong.agentId,
    )
    expect(choices).toHaveLength(2)
    expect(new Set(choices.map(({ directionId }) => directionId)).size).toBe(2)
    for (const [label, four, two] of [
      ['攻略配装', 'set-astral-voice', 'set-phaethons-melody'],
      ['评级实装', 'set-phaethons-melody', 'set-freedom-blues'],
    ]) {
      const selected = choices.find((option) => option.label.includes(label!))!
      const developmentTeamDirection = {
        agentId: nangong.agentId,
        directionId: selected.directionId!,
      }
      const conditions = targetTeamBuildDirectionConditions({
        memberIds,
        roster: activeRoster,
        developmentTeamDirection,
      })
      expect(
        getCandidateWarehouseConstraintForTeam(nangong.agentId, { memberIds, ...conditions })
          ?.setPlans,
      ).toEqual([
        expect.objectContaining({
          pattern: '4+2',
          primarySetIds: [four],
          secondarySetIds: [two],
        }),
      ])
    }
  }
  const uniformTrio = ['agent-astra', 'agent-nangong', 'agent-promeia']
  const uniformConditions = targetTeamBuildDirectionConditions({
    memberIds: uniformTrio,
    roster: activeRoster,
  })
  expect(
    getCandidateWarehouseConstraintForTeam(nangong.agentId, {
      memberIds: uniformTrio,
      ...uniformConditions,
    })?.setPlans?.length ?? 0,
  ).toBeGreaterThan(0)
  expect(teamPlanBuildDirections({ memberIds: uniformTrio, roster: activeRoster })).toEqual([])
})
