import { accountAndHelpMessagesZhCn } from './messages.accountAndHelp'
import { assetsMessagesZhCn } from './messages.assets'
import { developmentMessagesZhCn } from './messages.development'
import { executionMessagesZhCn } from './messages.execution'
import { secondaryMessagesZhCn } from './messages.secondary'
import { teamsMessagesZhCn } from './messages.teams'
import { warehouseMessagesZhCn } from './messages.warehouse'

import { coreMessagesZhCn, type CoreMessageKey } from './messages.core'
export type { CoreMessageKey } from './messages.core'

export type MessageKey =
  | CoreMessageKey
  | keyof typeof accountAndHelpMessagesZhCn
  | keyof typeof assetsMessagesZhCn
  | keyof typeof developmentMessagesZhCn
  | keyof typeof executionMessagesZhCn
  | keyof typeof secondaryMessagesZhCn
  | keyof typeof teamsMessagesZhCn
  | keyof typeof warehouseMessagesZhCn

export const messagesZhCn: Readonly<Record<MessageKey, string>> = Object.assign(
  {},
  accountAndHelpMessagesZhCn,
  assetsMessagesZhCn,
  developmentMessagesZhCn,
  executionMessagesZhCn,
  secondaryMessagesZhCn,
  teamsMessagesZhCn,
  warehouseMessagesZhCn,
  coreMessagesZhCn,
)
