import { describe, expect, it } from 'vitest'
import { createEmptyRoster } from '../assault/catalog'
import { preferredTeamPlanBuildDirection, teamPlanBuildDirections } from './teamPlanBuildDirections'

describe('teamPlanBuildDirections', () => {
  it('omits already-active automatic Rina Moonlight direction and labels Sunbringer PEN clearly', () => {
    const base = createEmptyRoster()
    const roster = {
      ...base,
      agents: base.agents.map((agent) =>
        ['agent-robin', 'agent-sunbringer', 'agent-rina'].includes(agent.agentId)
          ? {
              ...agent,
              owned: true,
              potentialImage: agent.agentId === 'agent-rina' ? 1 : agent.potentialImage,
            }
          : agent,
      ),
    }
    const directions = teamPlanBuildDirections({
      memberIds: ['agent-robin', 'agent-sunbringer', 'agent-rina'],
      roster,
    })
    expect(directions.some((item) => item.agentId === 'agent-rina')).toBe(false)
    expect(directions).toHaveLength(1)
    expect(directions[0]).toMatchObject({
      agentId: 'agent-sunbringer',
      label: '穿透配装',
      preferredForTeam: false,
    })
    expect(preferredTeamPlanBuildDirection(directions)).toBeUndefined()
  })

  it('auto-prefers Roxy and Trigger Bloodwing as Team Standard', () => {
    const base = createEmptyRoster()
    const own = (ids: string[]) => ({
      ...base,
      agents: base.agents.map((agent) =>
        ids.includes(agent.agentId) ? { ...agent, owned: true } : agent,
      ),
    })
    const roxyDirs = teamPlanBuildDirections({
      memberIds: ['agent-robin', 'agent-roxy', 'agent-sunbringer'],
      roster: own(['agent-robin', 'agent-roxy', 'agent-sunbringer']),
    })
    expect(preferredTeamPlanBuildDirection(roxyDirs)).toMatchObject({
      agentId: 'agent-roxy',
      label: '本队标准 · 赤翼夜曲',
      preferredForTeam: true,
    })
    const triggerDirs = teamPlanBuildDirections({
      memberIds: ['agent-robin', 'agent-sunbringer', 'agent-trigger'],
      roster: own(['agent-robin', 'agent-sunbringer', 'agent-trigger']),
    })
    expect(preferredTeamPlanBuildDirection(triggerDirs)).toMatchObject({
      agentId: 'agent-trigger',
      label: '本队标准 · 赤翼夜曲',
      preferredForTeam: true,
    })
  })

  it('tries PEN only for the observed M1+ Rina and Weeping Cradle without a second prompt', () => {
    const base = createEmptyRoster()
    const makeRoster = (rinaMindscape: number, rinaEngineId: string | null) => ({
      ...base,
      agents: base.agents.map((agent) =>
        ['agent-robin', 'agent-sunbringer', 'agent-rina'].includes(agent.agentId)
          ? {
              ...agent,
              owned: true,
              ...(agent.agentId === 'agent-rina'
                ? {
                    mindscape: rinaMindscape,
                    wEngineDetails: {
                      ...agent.wEngineDetails,
                      id: rinaEngineId,
                      name: rinaEngineId ? '啜泣摇篮' : null,
                    },
                  }
                : {}),
            }
          : agent,
      ),
    })
    const m3SigRoster = makeRoster(3, 'wengine-14121')
    const dirs = teamPlanBuildDirections({
      memberIds: ['agent-robin', 'agent-sunbringer', 'agent-rina'],
      roster: m3SigRoster,
    })
    expect(dirs.find((x) => x.label === '穿透配装')).toMatchObject({
      agentId: 'agent-sunbringer',
      canTrial: true,
    })
    for (const roster of [makeRoster(0, 'wengine-14121'), makeRoster(3, 'wengine-13103')]) {
      const rows = teamPlanBuildDirections({
        memberIds: ['agent-robin', 'agent-sunbringer', 'agent-rina'],
        roster,
      })
      expect(rows.find((x) => x.label === '穿透配装')?.canTrial).toBe(false)
    }
  })
  it('uses the whole direction catalogue and keeps manual experiments and teammate conditions distinct', () => {
    const base = createEmptyRoster()
    const options = (names: string[], mindscape = 2) => {
      const memberIds = names.map((x) => 'agent-' + x)
      const roster = {
        ...base,
        agents: base.agents.map((a) => ({ ...a, owned: memberIds.includes(a.agentId), mindscape })),
      }
      return teamPlanBuildDirections({ memberIds, roster }).filter((x) => x.canTrial)
    }
    expect(options(['ellen', 'rina', 'dialyn']).map((x) => x.label)).toEqual(
      expect.arrayContaining(['丽娜穿透配装', '琉音终结配装']),
    )
    expect(options(['ellen', 'lycaon', 'dialyn']).some((x) => x.label === '丽娜穿透配装')).toBe(
      false,
    )
    for (const [ids, minimum, title] of [
      [['cissia', 'astra', 'dialyn'], 2, '二影主输出配装'],
      [['zhu-yuan', 'astra', 'nicole'], 1, '一影站场配装'],
      [['evelyn', 'astra', 'nicole'], 0, '双支援站场配装'],
    ] as [string[], number, string][]) {
      expect(options(ids, minimum).some((x) => x.label === title)).toBe(true)
      if (minimum) expect(options(ids, minimum - 1).some((x) => x.label === title)).toBe(false)
    }
    expect(options(['miyabi', 'remielle', 'yanagi']).some((x) => x.label === '精通异常配装')).toBe(
      false,
    )
  })
})
