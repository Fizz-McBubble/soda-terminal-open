import { getScopedId } from '../../accounts/types'
import type { SodaDatabase } from '../../db/databaseCore'

export const previewPrefix = 'upcoming-plan:cn:'

export async function previewPreferences(accountId: string, database: SodaDatabase) {
  const rows = await database.accountPreferences
    .where('[accountId+key]')
    .between([accountId, previewPrefix], [accountId, previewPrefix + '\uffff'])
    .toArray()
  return rows.filter(
    (row) => row.accountId === accountId && row.scopedId === getScopedId(accountId, row.key),
  )
}
