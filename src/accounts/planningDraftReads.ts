import { database, type SodaDatabase } from '../db/databaseCore'
import { getScopedId } from './types'

/** Read-only access does not import save-time combat/source validation. */
export async function listAccountPlanningDrafts(accountId: string, db: SodaDatabase = database) {
  return db.accountPlanningDrafts.where('accountId').equals(accountId).sortBy('updatedAt')
}

export async function getAccountPlanningDraft(
  accountId: string,
  id: string,
  db: SodaDatabase = database,
) {
  return db.accountPlanningDrafts.get(getScopedId(accountId, id))
}

/** Deleting a draft does not require save-time combat/source validation catalogs. */
export async function deleteAccountPlanningDraft(
  accountId: string,
  id: string,
  db: SodaDatabase = database,
) {
  return db.transaction(
    'rw',
    [db.accountPlanningDrafts, db.accounts, db.settings, db.accountPreferences],
    async () => {
      const active = await db.settings.get('active-account-id')
      if (active?.value !== accountId) throw new Error('当前账户已切换，方案没有保存。')
      const account = await db.accounts.get(accountId)
      if (!account || account.status !== 'active') throw new Error('当前账户不可用。')
      await db.accountPlanningDrafts.delete(getScopedId(accountId, id))
      const key = getScopedId(accountId, 'development.active-agent-plan-ids')
      const preference = await db.accountPreferences.get(key)
      if (
        preference?.value &&
        typeof preference.value === 'object' &&
        !Array.isArray(preference.value)
      ) {
        const entries = Object.entries(preference.value)
        const remaining = entries.filter(([, planId]) => planId !== id)
        if (remaining.length !== entries.length)
          await db.accountPreferences.put({
            ...preference,
            value: Object.fromEntries(remaining),
            updatedAt: new Date().toISOString(),
          })
      }
    },
  )
}
