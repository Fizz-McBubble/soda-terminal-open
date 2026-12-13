import { englishWEngineEffect } from '../../../i18n/wengineEffectText'
import { useState } from 'react'
import { getCurrentWEngineStaticData } from '../../../gameDataPacks/currentWEngineStaticCatalog'
import { getReviewedWEngineDisplay } from '../../../gameDataPacks/reviewedWEngineDisplay32'
import {
  resolveDisplayStatLabel,
  resolveSpecialtyLabel,
  resolveWEngineName,
  useI18n,
} from '../../../i18n'
import { EffectDescription } from '../../EffectDescription'
import { SelectMenu } from './SelectMenu'
import { CatalogStats } from './CatalogReferenceShared'

const statNames = {
  hp_: '生命值',
  atk_: '攻击力',
  pen_: '穿透率',
  def_: '防御力',
  crit_: '暴击率',
  crit_dmg_: '暴击伤害',
  anomProf: '异常精通',
  impact_: '冲击力',
  enerRegen_: '能量自动回复',
  anomMas_: '异常掌控',
}

export function WEngineReferencePanel({ stableId }: { stableId: string }) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const [refinement, setRefinement] = useState('1')
  const item = getCurrentWEngineStaticData(stableId)
  const display = getReviewedWEngineDisplay(stableId)
  if (!item) return null
  const stats = item.staticStats
  const percent = stats.secondaryStatKey.endsWith('_')
  const secondary = Number((stats.level60SecondaryValue * (percent ? 100 : 1)).toFixed(2))
  const effect = display?.refinements.find((entry) => String(entry.refinement) === refinement)
  const secondaryZh = statNames[stats.secondaryStatKey]
  const phase = item.passiveParameterTable.find((row) => row.refinement === Number(refinement))
  const description = isEn
    ? ((phase && englishWEngineEffect(stableId, phase.params)) ??
      'See the in-game W-Engine for this phase.')
    : effect?.description
  return (
    <>
      <CatalogStats
        title={isEn ? 'Base Stats · Lv.60' : '基础属性 · 60级'}
        label={isEn ? 'W-Engine base stats' : '音擎图鉴属性'}
        stats={[
          {
            label:
              stats.level60BaseStat.key === 'def'
                ? isEn
                  ? 'Base DEF'
                  : '基础防御力'
                : isEn
                  ? 'Base ATK'
                  : '基础攻击力',
            value: String(stats.level60BaseStat.value),
          },
          {
            label: isEn ? resolveDisplayStatLabel(secondaryZh, { locale }) : secondaryZh,
            value: `${secondary}${percent ? '%' : ''}`,
          },
        ]}
      />
      {display && effect ? (
        <section
          className="editor-section wengine-reference"
          aria-label={isEn ? 'W-Engine Effect' : '音擎装备效果'}
        >
          <div className="wengine-reference__heading">
            <h3>{isEn ? 'W-Engine Effect' : '装备效果'}</h3>
            <SelectMenu
              label={isEn ? 'View W-Engine phase' : '查看音擎精炼效果'}
              value={refinement}
              options={[1, 2, 3, 4, 5].map((value) => ({
                value: String(value),
                label: isEn ? `Phase ${value}` : `精炼 ${value}`,
              }))}
              onChange={setRefinement}
            />
          </div>
          <p className="wengine-reference__requirement">
            <EffectDescription
              text={
                isEn
                  ? 'Specialty · ' + resolveSpecialtyLabel(item.specialty, locale)
                  : display.specialtyRequirement
              }
            />
          </p>
          <strong className="wengine-reference__name">
            {isEn ? resolveWEngineName(stableId, 'Passive Effect', locale) : effect.name}
          </strong>
          <p className="wengine-reference__effect">
            <EffectDescription text={description ?? ''} />
          </p>
        </section>
      ) : null}
    </>
  )
}
