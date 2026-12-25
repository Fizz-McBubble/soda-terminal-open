import { coreMessagesEn, coreMessagesZhCn, type CoreMessageKey } from './messages.core'
import { createTranslator, useTranslations } from './translationTools'

export { syncDocumentLocale, type AppLocale } from './locale'
export type { CoreMessageKey as MessageKey } from './messages.core'

export const translate = createTranslator<CoreMessageKey>(coreMessagesZhCn, coreMessagesEn)

export function useI18n() {
  return useTranslations(translate)
}
