import { database, type SodaDatabase } from '../db/databaseCore'
import { updateAccountRoster } from './repository'
import {
  discGoal,
  discGoalSchema,
  preferenceKey,
  preferenceOf,
  type DiscGoal,
} from './discPreference'

export function saveDiscSetGoal(
  accountId: string,
  agentId: string,
  prior: DiscGoal | undefined,
  next: DiscGoal | undefined,
  db: SodaDatabase = database,
) {
  return db.transaction('rw', db.accounts, db.accountRosters, db.settings, async () => {
    if ((await db.settings.get('active-account-id'))?.value !== accountId)
      throw new Error('account_changed')
    if (next && (!discGoalSchema.safeParse(next).success || !discGoal(preferenceOf(next))))
      throw new Error('invalid_sets')
    return updateAccountRoster(
      accountId,
      (current) => {
        const target = current.agents.find((a) => a.agentId === agentId)
        if (
          !target?.owned ||
          preferenceKey(preferenceOf(target.discSetGoal)) !== preferenceKey(preferenceOf(prior))
        )
          throw new Error('agent_changed')
        const updated = { ...target }
        if (next) updated.discSetGoal = next
        else delete updated.discSetGoal
        return {
          ...current,
          agents: current.agents.map((agent) => (agent === target ? updated : agent)),
        }
      },
      db,
    )
  })
}
