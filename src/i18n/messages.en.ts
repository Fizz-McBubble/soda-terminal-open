import { accountAndHelpMessagesEn } from './messages.accountAndHelp.en'
import { assetsMessagesEn } from './messages.assets'
import { developmentMessagesEn } from './messages.development.en'
import { executionMessagesEn } from './messages.execution.en'
import { secondaryMessagesEn } from './messages.secondary.en'
import { teamsMessagesEn } from './messages.teams'
import { warehouseMessagesEn } from './messages.warehouse.en'
import { coreMessagesEn } from './messages.core'
import type { MessageKey } from './messages.zh-CN'

export const messagesEn: Readonly<Record<MessageKey, string>> = Object.assign(
  {},
  accountAndHelpMessagesEn,
  assetsMessagesEn,
  developmentMessagesEn,
  executionMessagesEn,
  secondaryMessagesEn,
  teamsMessagesEn,
  warehouseMessagesEn,
  coreMessagesEn,
)
