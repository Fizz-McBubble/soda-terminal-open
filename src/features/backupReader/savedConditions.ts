import type { DiscPreference } from '../../accounts/discPreference'
import { publicAssetCatalog } from '../../application/publicAssetCatalog'
import type { AppLocale } from '../../i18n/locale'
import { resolveEntityName, resolveStatLabel } from '../../i18n/entityDictionary'
import type { StatKey } from '../../domain/schemas'

export type PreferenceRow = { label: string; value: string }
export const catalog = new Map(
  [
    ...publicAssetCatalog.agents,
    ...publicAssetCatalog.wengines,
    ...publicAssetCatalog.bangboos,
    ...publicAssetCatalog.driveDiscSets,
  ].map((item) => [item.stableId, item]),
)

export function conditionLabels(locale: AppLocale) {
  const en = locale === 'en'
  const name = (id: string) => {
    const item = catalog.get(id)
    return item ? resolveEntityName(item.entityType, id, item.playerName, locale) : id
  }
  const stat = (key: StatKey) => resolveStatLabel(key, { locale })
  function conditions(fit: DiscPreference) {
    const rows: PreferenceRow[] = []
    const { sets, secondarySetIds, mainStats } = fit
    const either = (values: string[]) => values.join(en ? ' or ' : ' 或 ')
    if (sets?.length === 3) {
      rows.push({ label: '2+2+2', value: sets.map(name).join(' + ') })
    } else if (sets?.length) {
      const alternatives = sets.length === 2 ? [sets[1]] : (secondarySetIds ?? [])
      rows.push({ label: en ? '4-piece' : '四件套', value: name(sets[0]) })
      rows.push({
        label: en ? '2-piece' : '两件套',
        value: alternatives.length
          ? either(alternatives.map(name))
          : en
            ? 'Any other set'
            : '其余套装任选',
      })
    }
    for (const n of ['4', '5', '6'] as const) {
      const stats = mainStats?.[n]
      if (stats?.length)
        rows.push({ label: en ? 'Slot ' + n : n + ' 号位', value: either(stats.map(stat)) })
    }
    return rows
  }
  return { name, stat, conditions }
}
