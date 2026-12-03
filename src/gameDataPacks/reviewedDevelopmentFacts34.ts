import type { skillLabels } from '../pages/agentDevelopmentSkillPriority'
import { getAgentEncyclopedia } from './currentEncyclopedia'
import { currentVersionProjection } from './currentVersionProjection'

type Skill = keyof typeof skillLabels

// The 3.4 game skill-priority entries cover potential levels 0 through 6.
// Keep the published tiers without turning the order into numeric skill goals.
const skillPriorities = {
  'agent-ju-fufu': [
    ['core', 'chain'],
    ['special', 'assist'],
    ['basic', 'dodge'],
  ],
  'agent-vivian': [['core', 'basic'], ['special', 'chain', 'assist'], ['dodge']],
  'agent-phoenix': [
    ['core', 'basic'],
    ['special', 'chain'],
    ['assist', 'dodge'],
  ],
  'agent-severian': [['core', 'basic'], ['chain', 'special', 'assist'], ['dodge']],
} satisfies Record<string, Skill[][]>

const reviewedSourceSha256 = {
  'agent-ju-fufu': '0147956b803c4b26241784b6a933315ef0e6f58fa382e6eac9445c0008709a7b',
  'agent-vivian': 'cb719ebb6e4dfc896267f89011d52e8afef42911c20654496e69937e3ade8eec',
  'agent-phoenix': '196a1a4645c965fb2edd24152a58df017dbdb5f6fdd975094cfcc7315354ac1a',
  'agent-severian': '479444e00be90c36835cd3a16e047849ad624680831798193a9d4b6a191dc963',
  'agent-remielle': 'cebe990fbe0b36fb25d09f86b2240f8d8db3ea77e2fecbbca897dcb56fe0aa7e',
} satisfies Record<string, string>

export function reviewedDevelopmentSource34(agentId: string) {
  if (currentVersionProjection.gameVersion !== '3.4') return undefined
  const agent = getAgentEncyclopedia(agentId)
  const sha256 = reviewedSourceSha256[agentId as keyof typeof reviewedSourceSha256]
  if (!agent || !sha256 || agent.source.version !== '3.4' || agent.source.sha256 !== sha256)
    return undefined
  return {
    id: `nanoka-3.4-character-${agent.gameId}:development`,
    sourceVersion: '3.4',
    evaluatedForVersion: '3.4',
    checkedAt: '2026-12-03',
    contentHash: sha256,
  }
}

export function getReviewedDevelopmentSkillGroups34(agentId: string): Skill[][] | undefined {
  if (!reviewedDevelopmentSource34(agentId)) return undefined
  return skillPriorities[agentId as keyof typeof skillPriorities]
}
