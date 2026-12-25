import { useLiveQuery } from 'dexie-react-hooks'
import { database } from '../../db/databaseCore'
import { previousPreviews } from './previewValues'
import { previewPreferences } from './previewKey'

export function usePreviousPreviews(accountId?: string) {
  const snapshot = useLiveQuery(async () => {
    if (!accountId) return null
    const verified = await previewPreferences(accountId, database)
    return { accountId, plans: previousPreviews(verified) }
  }, [accountId])
  return snapshot && snapshot.accountId === accountId ? snapshot.plans : []
}
