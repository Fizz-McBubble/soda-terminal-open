import userEvent from '@testing-library/user-event'

import { database } from '../db/database'

import {
  findAnalyzeCurrentTeamButton,
  findFitTeamEquipmentButton,
  findTeamEquipmentHeading,
} from './optimizerFlowTestFixtures'
export async function openTeamEquipment(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await findAnalyzeCurrentTeamButton())
  await user.click(await findFitTeamEquipmentButton())
  await findTeamEquipmentHeading()
}

export async function snapshotAccount() {
  return {
    rosters: await database.accountRosters.toArray(),
    discs: await database.accountDriveDiscs.toArray(),
    drafts: await database.accountPlanningDrafts.toArray(),
  }
}

export async function updateWarehouseRollDistribution() {
  const disc = await database.accountDriveDiscs.filter((record) => record.id === 'team-0-1').first()
  if (!disc) throw new Error('Expected the first member’s slot-one test disc')
  // Shift one legal S-rank upgrade from ATK% to CRIT DMG. Personal tags are
  // deliberately omitted from the browser calculation input fingerprint.
  await database.accountDriveDiscs.update(disc.scopedId, {
    subStats: disc.subStats.map((line) => {
      if (line.stat === 'crit_dmg') return { ...line, value: 24, upgrades: 4 }
      if (line.stat === 'atk_percent') return { ...line, value: 6, upgrades: 1 }
      return line
    }),
  })
}
