import { afterEach, describe, expect, it } from 'vitest'
import {
  targetPanelDisplayValue,
  targetPanelPresentation,
} from '../application/buildTargetPresentation'
import { playerConditionLines } from '../application/playerDecisionPresentation'
import { publicDevelopmentDirectoryCatalog } from '../application/publicDevelopmentDirectoryCatalog'
import { graduationConditionPresentation } from '../features/agentDevelopmentGolden/graduationConditionPresentation'
import { workbenchPanelConditionPresentation } from '../features/agentDevelopmentGolden/workbenchPanelConditions'
import { createEmptyRoster } from '../accounts/rosterHydration'
import { projectDevelopmentWorkbenchEquipmentFacts } from '../application/developmentWorkbenchPresentationProjection'
import { presentAgentDevelopmentGraduationConditions } from '../pages/createAgentDevelopmentWorkbenchData'
import { workbenchEnginePresentation } from '../features/agentDevelopmentGolden/workbenchEnginePresentation'
import { getReviewedCinemaGuidance } from '../gameDataPacks/active/reviewedCinemaGuidance'
import { getReviewedCinemaGuidanceEn } from '../gameDataPacks/active/reviewedCinemaGuidanceEn'
import { getCurrentBuildTargetPanel } from '../gameDataPacks/currentBuildAuthority'
import { graduationTeamDirections } from '../pages/agentDevelopmentWorkbenchModel'
import { reviewedSunbringerGraduationGuide } from '../pages/sunbringerGraduationGuide'
import {
  formatWorkbenchTeamRatingNote,
  localizeConditionalBuildDirection,
} from '../pages/workbenchTeamAdvicePresentation'
import { getAgentName } from './localizedRosterNames'
import { resetAppLocaleForTest, setAppLocale } from './locale'
import { localizeTargetDisplayValueEn } from './targetPanelConditionsEn'

const emptyRoster = createEmptyRoster('2026-11-01T00:00:00Z')
function engineSubject(agentId: string) {
  const actor = emptyRoster.agents.find((agent) => agent.agentId === agentId)!
  const equipment = projectDevelopmentWorkbenchEquipmentFacts(
    {
      account: null,
      accountId: 'synthetic-engine-ui',
      roster: {
        ...emptyRoster,
        agents: [
          {
            ...actor,
            owned: true,
            level: 60,
            mindscape: 0,
            skillLevels: { basic: 7, dodge: 7, assist: 7, special: 7, chain: 7, core: 4 },
          },
        ],
      },
      discs: [],
    },
    agentId,
  )!
  const conditions = presentAgentDevelopmentGraduationConditions({
    engineConditions: equipment.engineConditions ?? [],
    panelConditions: equipment.targetPanel?.conditions ?? [],
  })
  return {
    agentId,
    engine: equipment.engine,
    graduation: {
      skills: [],
      skillPriority: [] as string[],
      panel: [],
      teams: [],
      discs: { sets: [], mainStats: [], subStats: '' },
      engines: equipment.graduationEngines,
      engineConditions: conditions.engineConditions,
    },
  }
}

const hanChar = /\p{Script=Han}/u

describe('English locale zero-CJK regression gate', () => {
  afterEach(() => resetAppLocaleForTest())

  it('covers all active agents W-Engine guidance in English with zero Han characters', () => {
    setAppLocale('en')
    expect(publicDevelopmentDirectoryCatalog).toHaveLength(65)
    expect(
      publicDevelopmentDirectoryCatalog.some((entry) => entry.stableId === 'agent-kafka'),
    ).toBe(true)
    for (const actor of publicDevelopmentDirectoryCatalog) {
      const result = workbenchEnginePresentation(engineSubject(actor.stableId))
      expect(result.advice.length, actor.stableId).toBeGreaterThan(0)
      for (const group of result.advice) {
        expect(group.name, `${actor.stableId}/${group.engineId} name`).not.toMatch(hanChar)
        for (const line of group.lines) {
          expect(line, `${actor.stableId}/${group.engineId} line`).not.toMatch(hanChar)
        }
      }
      for (const rec of result.visibleRecommendations) {
        expect(rec.name, `${actor.stableId} rec name`).not.toMatch(hanChar)
        expect(rec.tierLabel, `${actor.stableId} tierLabel`).not.toMatch(hanChar)
      }
    }
  })

  it('covers 100% of reviewed Cinema effects and investment conditions in English with zero Han characters', () => {
    for (const actor of publicDevelopmentDirectoryCatalog) {
      const zh = getReviewedCinemaGuidance(actor.stableId)
      if (!zh) continue
      const en = getReviewedCinemaGuidanceEn(actor.stableId)
      expect(en, `${actor.stableId} missing EN cinema entry`).toBeDefined()
      for (const [level, effect] of Object.entries(zh.effects ?? {})) {
        const translated = en?.effects?.[Number(level)]
        expect(
          translated,
          `${actor.stableId} M${level} missing EN effect for ${effect}`,
        ).toBeTruthy()
        expect(translated, `${actor.stableId} M${level} contains Han`).not.toMatch(hanChar)
      }
      for (const item of zh.investment ?? []) {
        const translated = en?.conditions?.[item.condition]
        expect(translated, `${actor.stableId} missing EN condition: ${item.condition}`).toBeTruthy()
        expect(translated, `${actor.stableId} condition contains Han`).not.toMatch(hanChar)
      }
    }
  })

  it('emits zero Han characters in English workbench team rating notes and rotation summaries across all agents', () => {
    setAppLocale('en')
    for (const actor of publicDevelopmentDirectoryCatalog) {
      const directions = graduationTeamDirections(actor.stableId, [], [])
      const teams = actor.stableId === 'agent-kafka' ? directions : directions.slice(0, 3)
      for (const team of teams) {
        const note = formatWorkbenchTeamRatingNote(team.rating, team.note, 'en')
        expect(note, `${actor.stableId} rating note`).not.toMatch(hanChar)
        for (const condition of team.conditions ?? []) {
          expect(condition, `${actor.stableId} team condition`).not.toMatch(hanChar)
        }
      }
    }
  })

  it('localizes conditional build direction engine clauses in English with zero Han characters', () => {
    setAppLocale('en')
    const localized = localizeConditionalBuildDirection(
      {
        title: '穿透配装',
        team: '丽娜 · 知更鸟',
        target: '局外暴击率 124%（满核心技、精1蜃炎梦火、荆棘玫瑰4件）',
        note: '挽昼初始防御力达到 1,800 时，荆棘玫瑰提供 16% 暴击率。丽娜一影并带专属音擎时优先比较这套，爆发前让丽娜的人偶留在场上。',
        engines: ['丽娜携带啜泣摇篮', '挽昼携带蜃炎梦火'],
        memberIds: ['agent-rina', 'agent-robin', 'agent-sunbringer'] as const,
      },
      'agent-sunbringer',
      'en',
      (id) => getAgentName(id),
    )
    expect(localized.title).not.toMatch(hanChar)
    expect(localized.team).not.toMatch(hanChar)
    expect(localized.target).not.toMatch(hanChar)
    expect(localized.engines).toEqual([
      'Rina with Weeping Cradle',
      'Sunbringer with Dragonfire Mirage',
    ])
    for (const engine of localized.engines) expect(engine).not.toMatch(hanChar)
  })

  it('emits zero Han characters in English target-panel values and conditions across all agents', () => {
    setAppLocale('en')
    const statLabels = [
      '生命值',
      '攻击力',
      '防御力',
      '冲击力',
      '暴击率',
      '暴击伤害',
      '异常掌控',
      '异常精通',
      '穿透率',
      '能量自动回复',
    ] as const
    for (const actor of publicDevelopmentDirectoryCatalog) {
      const contexts = [
        undefined,
        { agentId: actor.stableId, coreLevel: 7, specialLevel: 12, agentLevel: 60, mindscape: 0 },
        ...(actor.stableId === 'agent-claret'
          ? [
              {
                agentId: 'agent-claret',
                coreLevel: 7,
                agentLevel: 60,
                engineId: 'wengine-14161',
                engineRefinement: 1,
              },
              {
                agentId: 'agent-claret',
                coreLevel: 7,
                agentLevel: 50,
                engineId: 'wengine-13001',
                engineRefinement: 5,
              },
            ]
          : []),
        ...(actor.stableId === 'agent-roxy'
          ? [
              {
                agentId: 'agent-roxy',
                coreLevel: 7,
                agentLevel: 60,
                engineId: 'wengine-14162',
                engineRefinement: 1,
              },
            ]
          : []),
        ...(actor.stableId === 'agent-severian'
          ? [
              {
                agentId: 'agent-severian',
                coreLevel: 7,
                agentLevel: 60,
                engineId: 'wengine-14163',
                engineRefinement: 1,
              },
            ]
          : []),
        ...(actor.stableId === 'agent-remielle'
          ? [
              {
                agentId: 'agent-remielle',
                coreLevel: 7,
                agentLevel: 60,
                memberIds: ['agent-remielle', 'agent-velina', 'agent-phoenix'],
              },
            ]
          : []),
      ]
      for (const ctx of contexts) {
        const panel = getCurrentBuildTargetPanel(actor.stableId, ctx)
        if (!panel) continue
        const presented = workbenchPanelConditionPresentation(
          graduationConditionPresentation(panel.conditions ?? []),
        )
        for (const line of playerConditionLines(presented)) {
          expect(line.text, `${actor.stableId} panel condition`).not.toMatch(hanChar)
        }
        for (const label of statLabels) {
          const display = targetPanelDisplayValue(panel, label)
          if (display) {
            expect(
              localizeTargetDisplayValueEn(display),
              `${actor.stableId} ${label} display`,
            ).not.toMatch(hanChar)
          }
          const p = targetPanelPresentation(panel, label, ctx)
          if (p.value) {
            expect(
              localizeTargetDisplayValueEn(p.value),
              `${actor.stableId} ${label} value`,
            ).not.toMatch(hanChar)
          }
          for (const line of playerConditionLines(graduationConditionPresentation(p.conditions))) {
            expect(line.text, `${actor.stableId} ${label} condition`).not.toMatch(hanChar)
          }
        }
      }
    }
    const sunbringer = reviewedSunbringerGraduationGuide('agent-sunbringer')
    expect(sunbringer).toBeDefined()
    for (const line of playerConditionLines(sunbringer!.conditions)) {
      expect(line.text, 'sunbringer guide condition').not.toMatch(hanChar)
    }
    for (const alt of sunbringer!.mainStatAlternatives) {
      for (const line of playerConditionLines([alt.condition])) {
        expect(line.text, `sunbringer alt ${alt.sourceId}`).not.toMatch(hanChar)
      }
    }
  })
})
