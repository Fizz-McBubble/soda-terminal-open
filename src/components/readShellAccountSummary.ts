import {
  getActiveAccount,
  getAccountRoster,
  getAccountSelectionDiagnostic,
} from '../accounts/repository'
import { database } from '../db/databaseCore'

import { getVisualAsset, officialCatalogAssets } from '../assets/visualAssets'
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
              catalogPriority: [],
            }
          const [discCount, roster] = await Promise.all([
            database.accountDriveDiscs.where('accountId').equals(account.id).count(),
            getAccountRoster(account.id),
          ])
          const ownedAgents = roster.agents.filter((agent) => agent.owned)
          const catalogPriority = [
            ...ownedAgents.map(({ agentId }) => getVisualAsset('agent', agentId)),
            ...roster.bangboos
              .filter(({ owned }) => owned)
              .map(({ bangbooId }) => getVisualAsset('bangboo', bangbooId)),
            ...(roster.wEngines ?? []).map(({ engineId }) => getVisualAsset('wengine', engineId)),
            ...(discCount > 0
              ? officialCatalogAssets.filter(({ entityType }) => entityType === 'drive_disc_set')
              : []),
          ].flatMap((asset) => (asset?.remoteUrl ? [asset.remoteUrl] : []))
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
