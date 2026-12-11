import type { z } from 'zod'
import { getAppLocale } from '../i18n/locale'

const fieldLabels = new Map([
  ['format', ['备份类型', 'Backup type']],
  ['formatVersion', ['备份格式版本', 'Backup format version']],
  ['exportedAt', ['导出时间', 'Export time']],
  ['databaseSchemaVersion', ['备份数据版本', 'Data version']],
  ['account', ['账户信息', 'Account details']],
  ['displayName', ['显示名称', 'Display name']],
  ['isDefault', ['默认账户标记', 'Default account setting']],
  ['createdAt', ['创建时间', 'Created date']],
  ['updatedAt', ['更新时间', 'Updated date']],
  ['dataPackRefs', ['资料版本', 'Data pack version']],
  ['gameDataVersion', ['游戏版本', 'Game version']],
  ['buildKnowledgeVersion', ['养成资料版本', 'Build guide version']],
  ['counts', ['备份声明数量', 'Declared counts']],
  ['driveDiscs', ['驱动盘', 'Drive Discs']],
  ['discEvaluations', ['鉴定历史', 'Appraisal history']],
  ['scanBatches', ['扫描批次', 'Scan batches']],
  ['scanItems', ['扫描条目', 'Scan entries']],
  ['roster', ['养成资料', 'Roster']],
  ['agents', ['代理人', 'Agents']],
  ['wEngines', ['音擎', 'W-Engines']],
  ['bangboos', ['邦布', 'Bangboo']],
  ['optimizationResults', ['配装结果', 'Build results']],
  ['preferences', ['偏好', 'Preferences']],
  ['planningDrafts', ['已保存方案', 'Saved plans']],
  ['scopedId', ['账户记录标识', 'Account record key']],
  ['accountId', ['账户归属', 'Account ownership']],
  ['id', ['记录标识', 'Record key']],
  ['discId', ['关联驱动盘', 'Referenced Drive Disc']],
  ['batchId', ['所属批次', 'Scan batch']],
  ['equippedDiscIds', ['当前装备', 'Current equipment']],
  ['setName', ['套装名称', 'Set name']],
  ['setId', ['套装标识', 'Set identifier']],
  ['slot', ['号位', 'Slot']],
  ['rarity', ['品质', 'Rarity']],
  ['level', ['等级', 'Level']],
  ['mainStat', ['主词条', 'Main stat']],
  ['subStats', ['副词条', 'Substats']],
  ['stat', ['词条类型', 'Stat type']],
  ['value', ['数值', 'Value']],
  ['upgrades', ['强化次数', 'Upgrade count']],
  ['tags', ['标签', 'Tags']],
])

const typeLabels = new Map([
  ['array', ['列表', 'a list']],
  ['boolean', ['开关值', 'a boolean']],
  ['int', ['整数', 'an integer']],
  ['number', ['有效数字', 'a finite number']],
  ['object', ['对象', 'an object']],
  ['string', ['文本', 'text']],
])

export function backupFieldLabel(key: string, english = getAppLocale() === 'en') {
  return fieldLabels.get(key)?.[english ? 1 : 0]
}

function issueLocation(path: PropertyKey[], english: boolean) {
  const segments: string[] = []
  for (const key of path) {
    if (segments.length === 8) break
    if (key === 'data' && segments.length === 0) continue
    if (typeof key === 'number') {
      if (segments.length && Number.isSafeInteger(key) && key >= 0)
        segments[segments.length - 1] += english ? ` #${key + 1}` : `第 ${key + 1} 项`
      continue
    }
    const label = typeof key === 'string' ? backupFieldLabel(key, english) : undefined
    if (!label) {
      segments.push(english ? 'Internal field' : '内部字段')
      break
    }
    segments.push(label)
  }
  if (!segments.length) return english ? 'Backup contents' : '备份内容'
  return english ? `Backup / ${segments.join(' / ')}` : `备份${segments.join(' / ')}`
}

export function backupValidationMessage(issue?: z.core.$ZodIssue) {
  const english = getAppLocale() === 'en'
  if (!issue)
    return english
      ? 'Unable to check this backup. Export a new single-account backup.'
      : '无法检查这份备份，请重新导出完整的单账户备份。'
  const location = issueLocation(issue.path, english)
  switch (issue.code) {
    case 'too_big':
    case 'too_small': {
      const larger = issue.code === 'too_big'
      const limit = larger ? issue.maximum : issue.minimum
      if (issue.origin === 'string' || issue.origin === 'array') {
        if (english) {
          const unit = issue.origin === 'string' ? 'characters' : 'items'
          return `${location} allows at ${larger ? 'most' : 'least'} ${limit} ${unit}.`
        }
        const unit = issue.origin === 'string' ? ' 个字符' : ' 项'
        return `${location}${larger ? '最多' : '至少'}允许 ${limit}${unit}。`
      }
      if (english) {
        const comparison =
          issue.inclusive === false
            ? larger
              ? 'less than'
              : 'greater than'
            : larger
              ? 'at most'
              : 'at least'
        return `${location} must be ${comparison} ${limit}.`
      }
      const comparison =
        issue.inclusive === false ? (larger ? '小于' : '大于') : larger ? '不大于' : '不小于'
      return `${location}必须${comparison} ${limit}。`
    }
    case 'invalid_type': {
      const expected = typeLabels.get(issue.expected)?.[english ? 1 : 0]
      return english
        ? `${location} is missing or has the wrong type${expected ? `; expected ${expected}` : ''}.`
        : `${location}缺失或类型不正确${expected ? `，应为${expected}` : ''}。`
    }
    case 'invalid_format':
      return english
        ? `${location} has an invalid format${issue.format === 'datetime' ? '; expected a valid date and time' : ''}.`
        : `${location}格式不正确${issue.format === 'datetime' ? '，应为有效的日期和时间' : ''}。`
    case 'invalid_value': {
      const unsupportedFormat = issue.path[0] === 'format' || issue.path[0] === 'formatVersion'
      if (english)
        return unsupportedFormat
          ? `${location} is unsupported. Choose a single-account backup exported from Soda Terminal.`
          : `${location} has an unsupported value.`
      return unsupportedFormat
        ? `${location}不受支持，请选择此工具导出的单账户备份。`
        : `${location}不在支持的取值范围内。`
    }
    default:
      return english
        ? `${location} does not meet the backup requirements. Export a new complete backup.`
        : `${location}不符合备份要求，请重新导出完整备份。`
  }
}

export class BackupInspectionError extends Error {}
