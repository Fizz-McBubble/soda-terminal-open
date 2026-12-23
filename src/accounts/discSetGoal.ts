import { database, type SodaDatabase } from '../db/databaseCore'
import { updateAccountRoster } from './repository'
import {
  discSetSelectionSchema,
  type DiscSetSelection,
} from './developmentComparisonParametersSchema'
import { discSetTarget } from './discSetTarget'

export function saveDiscSetGoal(
  accountId: string,
  agentId: string,
  prior: DiscSetSelection | undefined,
  next: DiscSetSelection | undefined,
  db: SodaDatabase = database,
) {
  return db.transaction('rw', db.accounts, db.accountRosters, db.settings, async () => {
    if ((await db.settings.get('active-account-id'))?.value !== accountId)
      throw new Error('account_changed')
    if (next && (!discSetSelectionSchema.safeParse(next).success || !discSetTarget(next)))
      throw new Error('invalid_sets')
    return updateAccountRoster(
      accountId,
      (current) => {
        const target = current.agents.find((a) => a.agentId === agentId)
        if (!target?.owned || target.discSetGoal?.join('|') !== prior?.join('|'))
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
