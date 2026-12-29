import { expect, it } from 'vitest'
import secondary from '../pages/secondarySurfaceCopy.en.json'
import { planSaveFeedback } from '../pages/planSaveFeedback'
import { messagesEn } from './messages.en'
import { messagesZhCn, type MessageKey } from './messages.zh-CN'

function argumentsIn(text: string) {
  const args = [...text.matchAll(/\{(\w+)(?:\|s)?\}/gu)].map((match) => match[1])
  return [...new Set(args)].sort()
}

it('keeps the recovery action in both languages without exposing internal save details', () => {
  const reason = '资源到账输入未持久化，请重新比较后再保存。'
  expect(planSaveFeedback(reason, 'zh-CN')).toBe('未能保存资源获取时间，请重新比较后再保存。')
  expect(planSaveFeedback(reason, 'en')).toBe(
    'Resource timing was not saved. Compare again before saving.',
  )
  expect(planSaveFeedback('当前配装结果缺少失衡期计算身份，不能保存。', 'en')).toMatch(
    /Stun details/,
  )
  expect(planSaveFeedback('无法确认方案是否与当前资料一致，请重新分析后再保存。', 'en')).toMatch(
    /Analyze again/,
  )
})

it('pairs the shipped Chinese and English labels, including plural and positional arguments', () => {
  const keys = Object.keys(messagesZhCn) as MessageKey[]
  expect(Object.keys(messagesEn).sort()).toEqual([...keys].sort())
  const pairs = keys.map((key) => [key, messagesZhCn[key], messagesEn[key]])
  for (const [zh, en] of Object.entries(secondary)) pairs.push([zh, zh, en])
  const issues = []
  for (const [key, zh, en] of pairs) {
    if (!zh?.trim() || !en?.trim()) issues.push([key, 'empty'])
    else if (argumentsIn(zh).join() !== argumentsIn(en).join()) issues.push([key, 'arguments'])
    if (
      !['locale.switcher.zh', 'locale.switcher.menuHeading'].includes(key) &&
      /\p{Script=Han}/u.test(en)
    )
      issues.push([key, 'Chinese text in English'])
  }
  expect(issues).toEqual([])
})

it('keeps storage implementation and processing stages out of player instructions', () => {
  const entries = [
    ...Object.values(messagesZhCn),
    ...Object.values(messagesEn),
    ...Object.keys(secondary),
    ...Object.values(secondary),
  ]
  expect(
    entries.filter((text) =>
      /低频上下文|运行环境初始化|盘面指纹|输入未持久化|方案版本校验未通过|\b(?:preflight|scope metadata|stat fingerprints?|runtime initialization|IndexedDB|NaN|undefined)\b/iu.test(
        text,
      ),
    ),
  ).toEqual([])
})
