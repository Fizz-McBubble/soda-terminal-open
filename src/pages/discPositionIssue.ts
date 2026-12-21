// Shared by the two native consumers. Raw server strings are never displayed.
const issues = {
  outline_missing: ['选中框未能辨认', 'Could not read the selection outline'],
  outline_multiple: ['同时检测到多个选中框', 'Multiple selection outlines detected'],
  outline_displaced: ['选中框未移到预期行列', 'The selection did not move to the expected cell'],
  position_conflict: ['盘面与滚动位置不一致', 'Grid and scroll positions disagree'],
  grid_moving: ['盘面仍在变化', 'The grid was still changing'],
  position_unclear: ['无法确认翻过一整行', 'Could not confirm one full row'],
  incomplete: ['确认帧不足', 'Too few consistent frames'],
  row_uncertain: ['翻行位置未确认', 'Could not confirm the new row'],
  identity_uncertain: ['当前盘与所选清单不匹配', 'The disc does not match the selection'],
  readback_uncertain: [
    '标记后状态未确认，请先检查游戏内标记',
    'Could not confirm the mark. Check it in the game first',
  ],
  panel_changed: ['点击前盘面或标记已变化', 'Disc or mark changed before the click'],
} as const

export type DiscPositionIssue = keyof typeof issues

export function isDiscPositionIssue(value: unknown): value is DiscPositionIssue {
  return typeof value === 'string' && Object.hasOwn(issues, value)
}

export function discPositionProblem(value: unknown, en: boolean) {
  return isDiscPositionIssue(value) ? issues[value][en ? 1 : 0] : undefined
}
