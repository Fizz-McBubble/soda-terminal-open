import type { GoldenWorkbenchData } from '../features/agentDevelopmentGolden'
import {
  sunbringerSetCrit,
  sunbringerSharpWindow,
} from '../gameDataPacks/active/sunbringerSharpWindow'
import { currentVersionProjection } from '../gameDataPacks/currentVersionProjection'

type GraduationGuide = GoldenWorkbenchData['graduation']

const gearSource = 'https://zzz.gachabase.net/agents/1601/sunbringer/release?lang=chs'

const panel: GraduationGuide['panel'] = [
  {
    name: '暴击率',
    key: 'critRate',
    value: '128%',
    semantic: {
      requirement: 'required',
      observation: 'reference',
      boundary: 'minimum',
    },
  },
  {
    name: '防御力',
    key: 'def',
    value: '~2,605',
    placement: 'reference',
    semantic: {
      requirement: 'required',
      observation: 'reference',
      boundary: 'minimum',
    },
  },
  {
    name: '战斗内暴击率',
    key: 'combatCritRate',
    value: '200%',
    placement: 'reference',
    semantic: {
      requirement: 'required',
      observation: 'in_combat',
      boundary: 'cap',
    },
  },
]

const conditions = [
  '满核心「极昼」提供40%暴击率，精1蜃炎梦火提供20%，星之碑4件提供12%。按 Soda 当前面板的局外口径，128%加上这三项正好到200%。',
  '无暴击率战斗增益的音擎，满核心和星之碑4件都生效时，局外参考为148%。其他精炼或套装按各自的增益折算。',
  '防御力示例来自零影60级、精1蜃炎梦火、星之碑4件＋啄木鸟电音2件，4／5／6号位为暴击率／火伤／防御力。示例局外暴击率127.22%，满额还差0.78个百分点。',
  '每1%初始暴击伤害折算0.35%暴击率，已经计入 Soda 局外暴击率。暴击率词条的折算效率更高，战斗内达到200%后优先补防御。',
]

const mainStatAlternatives: NonNullable<GraduationGuide['discs']['mainStatAlternatives']> = [
  {
    sourceId: 'sunbringer-3.4-released-gear-slot4',
    slot: '4',
    stats: ['防御力百分比', '暴击伤害'],
    purpose: 'secondary',
    label: '备选',
    condition: '暴击率足够时可换防御力。暴击伤害盘词条更好时，按折算后的暴击率与暴击率主词条比较。',
    sourceUrl: gearSource,
    sourceVersion: '3.4',
  },
  {
    sourceId: 'sunbringer-3.4-released-gear-slot5',
    slot: '5',
    stats: ['防御力百分比'],
    purpose: 'secondary',
    label: '备选',
    condition: '火属性伤害为默认主词条。防御盘的有效副词条更好时，可按现有配装比较。',
    sourceUrl: gearSource,
    sourceVersion: '3.4',
  },
]

const engineAlternatives: GraduationGuide['engines'] = [
  {
    tier: '替代',
    name: '血髓秘匣',
    bonus: '60级副属性提供20%暴击率。战斗内暴击率超过100%时，超出的部分可提高伤害。',
    visual: { entityId: 'wengine-13021', name: '血髓秘匣' },
  },
  {
    tier: '备选',
    name: '喵运当头',
    bonus: '60级副属性提供40%防御力。强化特殊技还能补防御，暴击率主要靠驱动盘补足。',
    visual: { entityId: 'wengine-13017', name: '喵运当头' },
  },
]

export function reviewedSunbringerGraduationGuide(
  agentId: string,
  currentEngineId?: string | null,
  refinement?: number | null,
) {
  if (agentId !== 'agent-sunbringer' || currentVersionProjection.gameVersion !== '3.4')
    return undefined
  const window = sunbringerSharpWindow(currentEngineId ?? '', refinement ?? 0)
  // This is the standard four-piece guide. The PEN tab has its own conditional target.
  const rate = window
    ? Math.round(200 - window.critRate - sunbringerSetCrit('set-34300', 0)!)
    : undefined
  const dynamicPanel: GraduationGuide['panel'] = !currentEngineId
    ? panel
    : panel.flatMap((item) =>
        item.key !== 'critRate'
          ? [item]
          : rate !== undefined
            ? [{ ...item, value: String(rate) + '%' }]
            : [],
      )
  return { panel: dynamicPanel, conditions, mainStatAlternatives, engineAlternatives }
}
