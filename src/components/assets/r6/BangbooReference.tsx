import { englishBangbooGroup } from '../../../i18n/bangbooSkillText'
import { useState } from 'react'
import {
  getBangbooCatalogBaseStats,
  getBangbooCatalogSkills,
} from '../../../gameDataPacks/currentEncyclopedia'
import { resolveDisplayStatLabel, useI18n } from '../../../i18n'
import { CatalogEffects, CatalogStats } from './CatalogReferenceShared'
import { SelectMenu } from './SelectMenu'

export function BangbooReferencePanel({
  stableId,
  initialStar,
}: {
  stableId: string
  initialStar: number
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const [star, setStar] = useState(String(initialStar))
  const [slot, setSlot] = useState('a')
  const skills = getBangbooCatalogSkills(stableId, Number(star), isEn)
  const groups = isEn ? skills.map((group) => englishBangbooGroup(group, stableId)) : skills
  const stats = getBangbooCatalogBaseStats(stableId).map((stat) => ({
    ...stat,
    label: isEn ? resolveDisplayStatLabel(stat.label, { locale }) : stat.label,
  }))
  if (!groups.length && !stats.length) return null
  const selectedSlot = groups.some((group) => group.slot === slot) ? slot : 'overview'
  const group = groups.find((entry) => entry.slot === selectedSlot)
  const hasOwnLevelCondition = group?.effects.some((effect) =>
    [effect.description, ...effect.properties.map((property) => property.value)].some(
      (text) => text.includes('自身等级') || /\b(?:own|Bangboo(?:'s|’s)?)\s+level\b/iu.test(text),
    ),
  )
  return (
    <section
      className="editor-section bangboo-reference catalog-detail-reader"
      aria-label={isEn ? 'Bangboo Reference' : '邦布资料'}
    >
      <h3>{isEn ? 'Details' : '资料详情'}</h3>
      <div className="catalog-detail-reader__selectors">
        <label className="field">
          <span>{isEn ? 'Section' : '查看内容'}</span>
          <SelectMenu
            label={isEn ? 'Select Bangboo section' : '查看邦布资料'}
            value={selectedSlot}
            options={[
              ...groups.map((entry) => ({ value: entry.slot, label: entry.title })),
              ...(stats.length
                ? [{ value: 'overview', label: isEn ? 'Base Stats · Lv.60' : '基础属性 · 60级' }]
                : []),
            ]}
            onChange={setSlot}
          />
        </label>
        {selectedSlot !== 'overview' && (
          <label className="field">
            <span>{isEn ? 'Stars' : '查看星级'}</span>
            <SelectMenu
              label={isEn ? 'View Bangboo star tier' : '查看邦布星级效果'}
              value={star}
              options={[1, 2, 3, 4, 5].map((value) => ({
                value: String(value),
                label: isEn ? `${value}★` : `${value}星`,
              }))}
              onChange={setStar}
            />
          </label>
        )}
      </div>
      {selectedSlot === 'overview' ? (
        <CatalogStats
          title={isEn ? 'Base Stats · Lv.60' : '基础属性 · 60级'}
          label={isEn ? 'Bangboo base stats' : '邦布基础属性'}
          stats={stats}
          note={isEn ? 'Excludes skill and squad buffs' : '未叠加技能或队伍增益'}
        />
      ) : (
        <>
          <p className="catalog-detail-reader__note">
            {selectedSlot === 'b'
              ? isEn
                ? 'Additional Ability scales by star tier.'
                : '额外能力随星级查看。'
              : isEn
                ? 'Shown at max enhancement level for this star tier.'
                : '按该星级可强化的满级查看。'}
            {hasOwnLevelCondition
              ? isEn
                ? ' Formulas referencing Bangboo level retain their level condition.'
                : '含“自身等级”的公式保留等级条件。'
              : null}
          </p>
          <CatalogEffects effects={group?.effects ?? []} />
        </>
      )}
    </section>
  )
}
