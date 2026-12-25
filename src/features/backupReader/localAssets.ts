import { previewPrefix } from '../scheduledTraining/previewKey'
import Dexie from 'dexie'
import { resolveActiveAccount } from '../../accounts/accountSelectionDiagnostic'
import { accountBackupSchema } from '../../accounts/backupSchemas'
import { exportRosterSnapshot } from '../../accounts/publicRosterSnapshot'
import { database } from '../../db/databaseCore'

// Do not open a new database just to show the empty state. Skip scans, undo data and calculation history.
export async function localAccounts() {
  if (!(await Dexie.exists(database.name))) return []
  const active = await resolveActiveAccount()
  const accounts = (await database.accounts.toArray()).filter(
    (a) => a.status === 'active' && a.id !== active?.id,
  )
  return (active ? [active, ...accounts] : accounts).map(({ id, displayName }) => ({
    id,
    displayName,
  }))
}

const visible = accountBackupSchema.shape.data.pick({
  driveDiscs: true,
  roster: true,
  planningDrafts: true,
})
export async function localAssets(id: string) {
  return database.transaction(
    'r',
    [
      database.accountRosters,
      database.accountDriveDiscs,
      database.accountPlanningDrafts,
      database.accountPreferences,
    ],
    async () => {
      const [roster, driveDiscs, planningDrafts, preferences] = await Promise.all([
        database.accountRosters.get(id),
        database.accountDriveDiscs.where('accountId').equals(id).toArray(),
        database.accountPlanningDrafts.where('accountId').equals(id).toArray(),
        database.accountPreferences
          .where('[accountId+key]')
          .between([id, previewPrefix], [id, previewPrefix + '\uffff'])
          .toArray(),
      ])
      return {
        ...visible.parse({
          roster: roster ? exportRosterSnapshot(roster.roster) : null,
          driveDiscs,
          planningDrafts,
        }),
        preferences,
      }
    },
  )
}
export type Assets = Omit<Awaited<ReturnType<typeof localAssets>>, 'preferences'> & {
  preferences?: readonly { key: string; value: unknown }[]
}
