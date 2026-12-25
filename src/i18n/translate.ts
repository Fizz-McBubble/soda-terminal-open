import { messagesEn } from './messages.en'
import { messagesZhCn, type MessageKey } from './messages.zh-CN'
import { createTranslator, useTranslations } from './translationTools'

export {
  formatLocaleDate,
  formatLocaleNumber,
  formatLocalePercent,
  useAppLocale,
  type TranslationParams,
} from './translationTools'

export const translate = createTranslator<MessageKey>(messagesZhCn, messagesEn)

export function useI18n() {
  return useTranslations(translate)
}
