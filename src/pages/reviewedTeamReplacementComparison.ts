const sunbringerReplacementComparison = {
  gameVersion: '3.4',
  community: {
    scenario: '第一期危局绝境 · 异构·库萨里库',
    characterBuild: '0 影 1 阶专武挽昼',
    baselineAgentId: 'agent-roxy',
    clearScoreRatios: [
      { agentId: 'agent-norma', percent: 106.5 },
      { agentId: 'agent-roxy', percent: 100 },
      { agentId: 'agent-trigger', percent: 92.7 },
      { agentId: 'agent-ju-fufu', percent: 87 },
    ],
    source: { label: '老胖次的实战记录', url: 'https://www.miyoushe.com/zzz/article/79944400' },
    encounterSource: {
      label: '3.4 敌情',
      url: 'https://zzz.gachabase.net/enemies/notorious-boss/40018/40018/release/3.4.0/20542020?lang=chs',
    },
    advice:
      '打这个绝境时，已有洛克茜可优先试她。看到裂界闪袭就招架削减侵蚀壁垒，留资源给破盾后的失衡爆发。',
  },
  fixedAxis: {
    durationSeconds: 180,
    resistPercent: 20,
    // Total damage difference. Matches roxy-trigger-matched.json and
    // roxy-trigger-sleepwalker-pair.json in the 2026-12-05 release evidence.
    fields: [
      { defense: 700, noBangbooPercent: 17.45, sleepwalkerRankOnePercent: 28.15 },
      { defense: 1000, noBangbooPercent: 22.2, sleepwalkerRankOnePercent: 33.13 },
    ],
    triggerStuns: 3,
    roxyStuns: 2,
  },
} as const

export function getSunbringerReplacementComparison(memberIds: readonly string[], version: string) {
  const comparison = sunbringerReplacementComparison
  if (version !== comparison.gameVersion || memberIds.length !== 3) return undefined
  if (!memberIds.includes('agent-robin') || !memberIds.includes('agent-sunbringer'))
    return undefined
  return comparison.community.clearScoreRatios.some(({ agentId }) => memberIds.includes(agentId))
    ? comparison
    : undefined
}
