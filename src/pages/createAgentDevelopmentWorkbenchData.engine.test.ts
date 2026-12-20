import { candidateDiscRecommendations } from './candidateDiscRecommendations'
import { getCandidateWarehouseConstraint } from '../gameDataPacks/candidateWarehouseConstraints'
import { candidateSetPlansForConstraint } from '../gameDataPacks/candidateWarehouseDiscProfile'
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
function project(agent: RosterAgent, activeRoster?: typeof roster, facts = equipment) {
  return createAgentDevelopmentWorkbenchData({
    agentId: agent.agentId,
    agent,
    roster: activeRoster,
    catalog: publicDevelopmentDirectoryCatalog.find((row) => row.stableId === agent.agentId)!,
    legacyCatalog: undefined,
    equipment: facts,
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
  expect(penetration?.sets[0]).toMatchObject({ twoPiece: { name: '河豚电音' } })
  expect(penetration?.mainStats).toContainEqual({ slot: '5号位', value: '穿透率' })
  expect(penetration?.team).toBe('搭配知更鸟、丽娜')
  expect(penetration?.target).toContain('124%')
  expect(penetration?.note).toContain('1,800')
  expect(penetration?.selectableDirectionId).toMatch(/sunbringer-robin-rina-penetration$/u)
  expect(guide.panel[0]?.value).toContain('128%')
  const constraint = getCandidateWarehouseConstraint(memberIds[0])!
  const order = (critRate: number) =>
    candidateDiscRecommendations(candidateSetPlansForConstraint(constraint), constraint, {
      values: { critRate },
      currentSetIds: ['set-34300', 'set-woodpecker-electro'],
      coreLevel: 7,
      engine: { engineId: 'wengine-14160', refinement: 1 },
    }).map((set) => [set.twoPiece?.name, set.twoPiecePriority?.order])
  expect(order(129)).toContainEqual(['炎狱重金属', 1])
  expect(order(136)).toContainEqual(['炎狱重金属', 0])
  expect(order(136)).toContainEqual(['啄木鸟电音', 1])
  const upgraded = project(
    {
      ...sunbringer,
      wEngineDetails: { id: 'wengine-14160', name: '蜃炎梦火', level: 60, refinement: 5 },
    },
    activeRoster,
  ).graduation
  expect(upgraded.panel[0]?.value).toBe('120%')
  const copyOnly = project(
    {
      ...sunbringer,
      wEngineCopyId: 'linked-mirage',
      wEngineDetails: { id: '', name: '', level: null, ascension: null, refinement: null },
    },
    activeRoster,
    {
      ...equipment,
      engine: { ...equipment.engine, currentId: 'wengine-14160', name: '蜃炎梦火', refinement: 4 },
    },
  )
  expect(copyOnly.engine.refinement).toBe(4)
  expect(copyOnly.graduation.panel[0]?.value).toBe('122%')
})

it('shows the Zhu Yuan station build with a target and lets a one-cinema roster select it', () => {
  const members = ['agent-zhu-yuan', 'agent-astra', 'agent-nicole']
  for (const mindscape of [0, 1]) {
    const agents = roster.agents.map((entry) => ({
      ...entry,
      owned: members.includes(entry.agentId),
      mindscape: entry.agentId === 'agent-zhu-yuan' ? mindscape : entry.mindscape,
    }))
    const zhu = agents.find(({ agentId }) => agentId === 'agent-zhu-yuan')!
    const direction = project(zhu, { ...roster, agents }).graduation.discs.teamDirections?.[0]
    expect(direction).toMatchObject({
      title: '一影站场配装',
      team: '搭配耀嘉音、妮可',
      target: expect.stringContaining('60%–70%'),
    })
    if (mindscape === 1) {
      expect(direction?.selectableDirectionId).toMatch(/zhu-yuan-m1-on-field$/u)
      const context = targetTeamBuildDirectionConditions({
        memberIds: members,
        roster: { ...roster, agents },
        developmentTeamDirection: {
          agentId: zhu.agentId,
          directionId: direction!.selectableDirectionId!,
        },
      })
      const fit = getCandidateWarehouseConstraintForTeam(zhu.agentId, {
        ...context,
        memberIds: members,
      })
      expect(fit?.setPlans?.[0]).toMatchObject({ primarySetIds: ['set-the-sky-ablaze'] })
      expect(fit?.mainStats['6']).toEqual(['atk_percent'])
    } else {
      expect(direction?.selectableDirectionId).toBeUndefined()
    }
  }
})

it('limits the Cissia solo carry choice to the reviewed two-cinema lineup', () => {
  const memberIds = ['agent-cissia', 'agent-dialyn', 'agent-astra']
  const agents = roster.agents.map((entry) => ({
    ...entry,
    owned: memberIds.includes(entry.agentId),
    mindscape: entry.agentId === 'agent-cissia' ? 2 : entry.mindscape,
  }))
  const cissia = agents.find(({ agentId }) => agentId === 'agent-cissia')!
  const activeRoster = { ...roster, agents }
  const direction = project(cissia, activeRoster).graduation.discs.teamDirections?.find(
    ({ title }) => title === '二影主输出配装',
  )
  expect(direction).toMatchObject({
    team: '搭配琉音、耀嘉音',
    target: expect.stringContaining('50%–57%'),
    selectableDirectionId: expect.stringMatching(/cissia-m2-solo-carry$/u),
  })
  const context = targetTeamBuildDirectionConditions({
    memberIds,
    roster: activeRoster,
    developmentTeamDirection: {
      agentId: cissia.agentId,
      directionId: direction!.selectableDirectionId!,
    },
  })
  const fit = getCandidateWarehouseConstraintForTeam(cissia.agentId, { ...context, memberIds })
  expect(fit?.setPlans?.[0]).toMatchObject({ primarySetIds: ['set-dawns-bloom'] })
  expect(fit?.mainStats['6']).toEqual(['energy_regen'])
  const lowerCinema = agents.map((agent) =>
    agent.agentId === cissia.agentId ? { ...agent, mindscape: 1 } : agent,
  )
  expect(
    project(
      { ...cissia, mindscape: 1 },
      { ...roster, agents: lowerCinema },
    ).graduation.discs.teamDirections?.find(({ title }) => title === '二影主输出配装')
      ?.selectableDirectionId,
  ).toBeUndefined()
})

it('links Astra’s complementary set to Evelyn’s selected double-support build', () => {
  const memberIds = ['agent-evelyn', 'agent-astra', 'agent-nicole']
  const agents = roster.agents.map((entry) => ({
    ...entry,
    owned: memberIds.includes(entry.agentId),
  }))
  const activeRoster = { ...roster, agents }
  const evelyn = agents.find(({ agentId }) => agentId === 'agent-evelyn')!
  const direction = project(evelyn, activeRoster).graduation.discs.teamDirections?.[0]
  expect(direction).toMatchObject({
    title: '双支援站场配装',
    target: expect.stringContaining('55%–75%'),
    selectableDirectionId: expect.stringMatching(/evelyn-astra-nicole-on-field$/u),
  })
  const plain = targetTeamBuildDirectionConditions({ memberIds, roster: activeRoster })
  const picked = targetTeamBuildDirectionConditions({
    memberIds,
    roster: activeRoster,
    developmentTeamDirection: {
      agentId: evelyn.agentId,
      directionId: direction!.selectableDirectionId!,
    },
  })
  expect(
    getCandidateWarehouseConstraintForTeam('agent-astra', { ...plain, memberIds })
      ?.reviewedTeamDirectionId,
  ).toBeUndefined()
  expect(
    getCandidateWarehouseConstraintForTeam('agent-astra', { ...picked, memberIds })?.setPlans?.[0],
  ).toMatchObject({
    primarySetIds: ['set-moonlight-lullaby'],
  })
  expect(
    getCandidateWarehouseConstraintForTeam(evelyn.agentId, { ...picked, memberIds })?.setPlans?.[0],
  ).toMatchObject({
    primarySetIds: ['set-astral-voice'],
    secondarySetIds: ['set-inferno-metal'],
  })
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
