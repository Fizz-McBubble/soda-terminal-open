import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { database } from '../db/databaseCore'
import type { GoldenWorkbenchData } from '../features/agentDevelopmentGolden/types'
import type { Props } from './agentDevelopmentWorkbenchViewState'
import {
  idleDiscSupply,
  recommendedDiscPatterns,
  trainingDiscSupply,
  assessTrainingDiscs,
} from '../application/trainingDiscSupply'

// The light first paint reads only the equipped pieces. Read the relevant sets
// separately, without blocking that paint or passing more data to the solver.
export function useTrainingDiscSupply(
  subject: GoldenWorkbenchData,
  accountId: string,
  input: Props['supplyInput'],
  scoped: boolean,
) {
  const status = assessTrainingDiscs(subject)
  const eligible =
    input?.warehouse.accountId === accountId &&
    !subject.activeDirection &&
    !subject.comparisonTarget &&
    !subject.currentPanel.refreshState &&
    subject.mode !== 'saved' &&
    subject.discSource !== '当前方案' &&
    subject.discSource !== '仓库候选' &&
    (status.missing.length || status.check.length || status.setStatus !== 'match')
  const key =
    eligible && scoped
      ? [
          ...new Set(
            recommendedDiscPatterns(subject).flatMap((pattern) => pattern.map((p) => p.entityId)),
          ),
        ]
          .sort()
          .join(',')
      : ''
  const stock = useLiveQuery(async () => {
    if (!key) return
    try {
      const discs = await database.accountDriveDiscs
        .where('[accountId+setId]')
        .anyOf(key.split(',').map((id) => [accountId, id]))
        .toArray()
      return { accountId, key, discs }
    } catch {
      return undefined
    }
  }, [accountId, key])
  const idle = useMemo(() => {
    if (!eligible || !input) return
    if (!scoped) return idleDiscSupply(input.warehouse, input.drafts)
    if (!key || stock?.accountId !== accountId || stock.key !== key) return
    return idleDiscSupply({ ...input.warehouse, discs: stock.discs }, input.drafts)
  }, [accountId, eligible, input, key, scoped, stock])
  return idle ? trainingDiscSupply(subject, idle) : undefined
}
