import type { AgentRule } from './contracts'
import { currentGameDataSelection } from '../gameDataPacks/currentGameDataSelection'
import { resolveFieldTimeDemand } from './fieldTimeDemandOperator'

export const current33D1AgentRules: AgentRule[] =
  currentGameDataSelection.gameVersion === '3.3' || currentGameDataSelection.gameVersion === '3.4'
    ? [
        {
          agentId: 'agent-phoenix',
          name: '菲欧妮',
          releaseState: 'released',
          specialty: 'anomaly',
          faction: '坎卜斯黑枝',
          attribute: 'fire',
          fieldTimeDemand: resolveFieldTimeDemand('primary_field'),
          produces: ['fire_anomaly', 'anomaly_driver'],
          consumes: [],
          effects: [],
          additionalAbility: {
            status: 'modeled',
            predicate: {
              kind: 'category_sum_minimum',
              agentId: 'agent-phoenix',
              terms: [
                { kind: 'specialty', value: 'anomaly' },
                { kind: 'faction', value: '坎卜斯黑枝' },
              ],
              minimum: 1,
              dynamicTerms: [],
            },
            description: '需要另一名异常或同阵营代理人激活黑枝王牌。',
          },
          evidence: [
            {
              sourceId: 'nanoka-phoenix-3.3-event-overlay',
              gameVersion: '3.3',
              status: 'limited',
              locator:
                'https://static.nanoka.cc/zzz/3.3/zh/character/1641.json; rawSha256=237c5b060657db1fd8ababe6cd26fb275c325d74a67eda481bde6732c7d93dfe; passive.level.1641501.desc[1]; reviewed action aggregates do not establish complete rotation or exact DPS',
            },
          ],
        } satisfies AgentRule,
        {
          agentId: 'agent-severian',
          name: '赛维里安',
          releaseState: 'released',
          specialty: 'damage',
          faction: '新艾利都治安局',
          attribute: 'wind',
          fieldTimeDemand: resolveFieldTimeDemand('primary_field'),
          produces: ['wind_damage'],
          consumes: ['stun_window'],
          effects: [],
          additionalAbility: {
            status: 'modeled',
            predicate: {
              kind: 'category_sum_minimum',
              agentId: 'agent-severian',
              terms: [
                { kind: 'specialty', value: 'support' },
                { kind: 'specialty', value: 'stun' },
                { kind: 'faction', value: '新艾利都治安局' },
              ],
              minimum: 1,
              dynamicTerms: [],
            },
            description: '需要另一名支援、击破或同阵营代理人激活治安铁腕。',
          },
          evidence: [
            {
              sourceId: 'nanoka-severian-3.3-event-overlay',
              gameVersion: '3.3',
              status: 'limited',
              locator:
                'https://static.nanoka.cc/zzz/3.3/zh/character/1631.json; rawSha256=89f3a03b90fca880851352d6d686e6bbe658411d7b4cdf6b78d2a14a97ff5974; passive.level.1631501.desc[1]; reviewed action aggregates do not establish complete rotation or exact DPS',
            },
          ],
        } satisfies AgentRule,
        ...(currentGameDataSelection.gameVersion === '3.4'
          ? [
              {
                agentId: 'agent-sunbringer',
                name: '挽昼',
                releaseState: 'released',
                specialty: 'armorer',
                faction: '罗斯凯利法',
                attribute: 'blazeforge',
                fieldTimeDemand: resolveFieldTimeDemand('primary_field'),
                produces: ['sharp_damage', 'fire_damage'],
                consumes: ['stun_window'],
                effects: [],
                additionalAbility: {
                  status: 'modeled',
                  predicate: {
                    kind: 'category_sum_minimum',
                    agentId: 'agent-sunbringer',
                    terms: [
                      { kind: 'specialty', value: 'stun' },
                      { kind: 'specialty', value: 'defense' },
                      { kind: 'specialty', value: 'armorer' },
                    ],
                    minimum: 1,
                    dynamicTerms: [],
                  },
                  description: '需要另一名击破、防护或锋御代理人激活领袖之证。',
                },
                evidence: [
                  {
                    sourceId: 'nanoka-sunbringer-3.4-live',
                    gameVersion: '3.4',
                    status: 'limited',
                    locator:
                      'https://static.nanoka.cc/zzz/3.4/zh/character/1601.json; rawSha256=59cb879dab01a3d143d08f8106186d845000c158cf34aa7e242ac9a4b978f0d1; passive.level.1601501.desc[1]; catalog identity & additional ability only, combat simulation pending upstream 3.4 engine',
                  },
                ],
              } satisfies AgentRule,
              {
                agentId: 'agent-kafka',
                name: '卡芙卡',
                releaseState: 'released',
                specialty: 'anomaly',
                faction: '未明界域',
                attribute: 'electric',
                fieldTimeDemand: resolveFieldTimeDemand('primary_field'),
                produces: ['electric_anomaly', 'anomaly_driver'],
                consumes: [],
                effects: [],
                additionalAbility: {
                  status: 'modeled',
                  predicate: {
                    kind: 'category_sum_minimum',
                    agentId: 'agent-kafka',
                    terms: [
                      { kind: 'specialty', value: 'support' },
                      { kind: 'specialty', value: 'anomaly' },
                    ],
                    minimum: 1,
                    dynamicTerms: [],
                  },
                  description: '队里有支援或另一位异常代理人时激活。',
                },
                evidence: [
                  {
                    sourceId: 'nanoka-kafka-3.4-live',
                    gameVersion: '3.4',
                    status: 'limited',
                    locator:
                      'https://static.nanoka.cc/zzz/3.4/zh/character/1651.json#passive.level.1651501.desc[1] rawSha256=5eae42d3593583cdfa31a41a94c7beb1784cd4a9de344bfe7cc839b36e9827b9',
                  },
                ],
              } satisfies AgentRule,
              {
                agentId: 'agent-robin',
                name: '知更鸟',
                releaseState: 'released',
                specialty: 'defense',
                faction: '未明界域',
                attribute: 'ether',
                fieldTimeDemand: resolveFieldTimeDemand('burst_swap'),
                produces: ['team_buff', 'shield'],
                consumes: [],
                effects: [],
                additionalAbility: {
                  status: 'modeled',
                  predicate: {
                    kind: 'category_sum_minimum',
                    agentId: 'agent-robin',
                    terms: [
                      { kind: 'specialty', value: 'armorer' },
                      { kind: 'specialty', value: 'stun' },
                    ],
                    minimum: 1,
                    dynamicTerms: [],
                  },
                  description: '需要另一名锋御或击破代理人激活重音共振。',
                },
                evidence: [
                  {
                    sourceId: 'nanoka-robin-3.4-live',
                    gameVersion: '3.4',
                    status: 'limited',
                    locator:
                      'https://static.nanoka.cc/zzz/3.4/zh/character/1661.json; rawSha256=55c8abc0f77b2d65ea02d250db4d3b274379179cdec629f8bd675db6e9f44065; passive.level.1661501.desc[1]; catalog identity & additional ability only, combat simulation pending upstream 3.4 engine',
                  },
                ],
              } satisfies AgentRule,
            ]
          : []),
      ]
    : []
