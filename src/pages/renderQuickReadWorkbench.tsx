import { type AssetQuickReadState } from './AssetQuickReadEntry'

import { type AssetQuickReadControllerProps as Props } from './assetQuickReadControllerContract'
import type { ReactNode } from 'react'
import type { AssetQuickReadEntryProps } from './assetQuickReadEntryContract'
export function renderQuickReadWorkbench({
  workbench,
  hasTask,
  operation,
  isEn,
  recoveryNotice,
  recovery,
  state,
  busy,
  inspectFile,
}: {
  workbench: Props['workbench']
  hasTask: boolean
  operation: string | null
  isEn: boolean
  recoveryNotice: string
  recovery: ReactNode
  state: AssetQuickReadState
  busy: boolean
  inspectFile: (file: File) => Promise<void>
}): AssetQuickReadEntryProps['renderParts'] {
  return workbench
    ? (parts) =>
        workbench({
          ...parts,
          task:
            hasTask || parts.stageActive ? (
              <>
                {parts.task ??
                  (operation === 'file' ? (
                    <p role="status">
                      {isEn
                        ? 'Checking the local Quick Read file. Your account is unchanged.'
                        : '正在检查本机资产快读文件，账户尚未修改。'}
                    </p>
                  ) : null)}
              </>
            ) : null,
          recovery: null,
          importHistory: recoveryNotice ? (
            <>
              <p>{recoveryNotice}</p>
              {recovery}
            </>
          ) : null,
          state,
          busy,
          hasTask: hasTask || parts.stageActive,
          inspectFile,
        })
    : undefined
}
