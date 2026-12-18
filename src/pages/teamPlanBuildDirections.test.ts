import { describe, expect, it } from 'vitest'
import { createEmptyRoster } from '../assault/catalog'
import {
  preferredTeamPlanBuildDirection,
  teamPlanBuildDirections,
} from './teamPlanBuildDirections'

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
})
