import {
  getActiveAccount,
  getAccountRoster,
  getAccountSelectionDiagnostic,
} from '../accounts/repository'
import { database } from '../db/databaseCore'

import { readEntryState } from '../application/entryReadState'
export function readShellAccountSummary() {
  return readEntryState(
    () =>
      database.transaction(
        'r',
        [database.settings, database.accounts, database.accountDriveDiscs, database.accountRosters],
        async () => {
          const [account, accountDiagnostic] = await Promise.all([
            getActiveAccount(),
            getAccountSelectionDiagnostic(),
          ])
          if (!account)
            return {
              accountId: null,
              name: '',
              discCount: 0,
              agentCount: 0,
              hasAccount: false,
              accountDiagnostic,
              catalogPriority: null,
            }
          const [discCount, roster] = await Promise.all([
            database.accountDriveDiscs.where('accountId').equals(account.id).count(),
            getAccountRoster(account.id),
          ])
          const ownedAgents = roster.agents.filter((agent) => agent.owned)
          const catalogPriority = {
            agents: ownedAgents.map(({ agentId }) => agentId),
            bangboos: roster.bangboos
              .filter(({ owned }) => owned)
              .map(({ bangbooId }) => bangbooId),
            engines: (roster.wEngines ?? []).map(({ engineId }) => engineId),
            includeDiscs: discCount > 0,
          }
          return {
            accountId: account.id,
            name: account.displayName,
            discCount,
            agentCount: ownedAgents.length,
            hasAccount: true,
            accountDiagnostic,
            catalogPriority,
          }
        },
      ),
    '暂时无法读取本地账户，原资料保留。',
  )
}
