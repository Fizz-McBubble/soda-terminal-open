// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest'
import {
  defaultTeamPortfolioPreference,
  fixture,
  memberIds,
} from './accountDecisionAuthority.testFixture'
import { projectBoxAdmissionAuthority } from './boxAdmissionAuthority'
import { FullTeamIndexesRequired } from './currentBoxTeamAdmission'
import * as index from './current31TeamIntrinsicIndex'

afterEach(() => {
  vi.restoreAllMocks()
})

it('keeps all empty formation results identical without requesting the complete index', () => {
  const startup = vi.spyOn(index, 'usesTeamStartupIntrinsicIndex')
  for (const ownedAgentIds of [
    [],
    memberIds.slice(0, 1),
    memberIds.slice(0, 2),
    [memberIds[0], memberIds[1], memberIds[0], 'agent-unreleased'],
  ]) {
    const args = {
      ...fixture(ownedAgentIds),
      ownedAgentIds,
      preference: defaultTeamPortfolioPreference,
      preferBoxAdmission: true,
    }
    startup.mockReturnValue(false)
    const complete = projectBoxAdmissionAuthority(args)
    expect(complete.exhaustiveCandidateScoring.authorityFormations).toEqual([])
    startup.mockReturnValue(true)
    expect(projectBoxAdmissionAuthority(args)).toEqual(complete)
  }
})

it('keeps the complete ranking requirement for an eligible team outside the shortlist', () => {
  vi.spyOn(index, 'usesTeamStartupIntrinsicIndex').mockReturnValue(true)
  expect(() =>
    projectBoxAdmissionAuthority({
      ...fixture(memberIds),
      ownedAgentIds: memberIds,
      preference: defaultTeamPortfolioPreference,
      preferBoxAdmission: false,
    }),
  ).toThrow(FullTeamIndexesRequired)
})
