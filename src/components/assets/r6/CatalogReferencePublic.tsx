import type { CatalogItem } from './types'
import { useI18n } from '../../../i18n'

export function CatalogReferencePublic({ item }: { item: CatalogItem }) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  if (
    item.entityType !== 'wengine' &&
    item.entityType !== 'bangboo' &&
    item.entityType !== 'drive_disc_set'
  )
    return null

  return (
    <section
      className="editor-section catalog-reference"
      aria-label={isEn ? 'Catalog details' : '图鉴详情'}
    >
      <h3>{isEn ? 'Catalog details' : '图鉴详情'}</h3>
      <p>
        {isEn
          ? 'See the in-game catalog for detailed stats and effects.'
          : '详细属性与效果请在游戏内图鉴查看。'}
      </p>
    </section>
  )
}
