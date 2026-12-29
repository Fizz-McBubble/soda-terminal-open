import { secondarySurfaceText } from './secondarySurfaceCopy'
import type { AppLocale } from '../i18n/locale'

// Keep calculation and persistence contracts stable. Only translate messages already
// screened by playerErrorMessage, never the original exception or a saved plan name.
const saveReasons = new Map([
  ['技能事件计算身份缺失或变化，请重新比较。', '技能资料已变化或不完整，请重新比较。'],
  ['资源到账输入未持久化，请重新比较后再保存。', '未能保存资源获取时间，请重新比较后再保存。'],
  ['失衡期计算身份缺失，请重新比较。', '缺少失衡期间的资料，请重新比较。'],
  ['当前配装结果缺少失衡期计算身份，不能保存。', '缺少失衡期间的资料，请重新比较。'],
])

export function planSaveFeedback(message: string, locale: AppLocale) {
  const copy = secondarySurfaceText(saveReasons.get(message) ?? message, [], locale)
  return locale === 'en' && /\p{Script=Han}/u.test(copy)
    ? 'Could not save this plan. Please try again.'
    : copy
}
