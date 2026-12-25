import contract from '../scanner/scanFeedback.contract.json'

const categories = {
  item_identity: [
    '部分装备的编号缺失或重复，未导入。',
    'Some equipment IDs were missing or repeated. Nothing was imported.',
  ],
  agent_identity: [
    '部分代理人的编号缺失或重复，未导入。',
    'Some agent IDs were missing or repeated. Nothing was imported.',
  ],
  engine_reference: [
    '音擎与代理人的穿戴记录对不上，未导入。',
    'Equipped W-Engines could not be matched to agents. Nothing was imported.',
  ],
  disc_reference: [
    '驱动盘与代理人的穿戴记录对不上，未导入。',
    'Equipped Drive Discs could not be matched to agents. Nothing was imported.',
  ],
  equipped_slot: [
    '驱动盘的穿戴号位有冲突，未导入。',
    'Equipped Drive Disc slots conflicted. Nothing was imported.',
  ],
  repeated_load: [
    '本次读到了多批同类资料，无法确定采用哪一批，未导入。',
    'Quick Read received overlapping inventory lists. Nothing was imported.',
  ],
  session: [
    '无法确认读取结果对应哪次登录，未导入。',
    'Quick Read could not confirm the login session. Nothing was imported.',
  ],
  incomplete: [
    '读取的数据不完整，未导入。',
    'Quick Read received incomplete data. Nothing was imported.',
  ],
  multiple: [
    '读取结果有多类校验问题，未导入。',
    'Several types of checks failed. Nothing was imported.',
  ],
}

export function candidateIssueCountLabel(count: number) {
  return count === contract.assetQuickRead.evidenceLimits.candidateIssueCount
    ? `${count}+`
    : String(count)
}

function groupGuidance(group: keyof typeof categories, isEn: boolean) {
  const problem = categories[group][isEn ? 1 : 0]
  if (group === 'session' || group === 'repeated_load' || group === 'incomplete')
    return {
      problem,
      nextAction: isEn
        ? 'Exit the game and start Quick Read again. Wait for Ready, then sign in once on the intended server.'
        : '退出游戏并重新开始快读。看到“已就绪”后，只登录目标区服一次。',
    }
  if (group === 'disc_reference' || group === 'equipped_slot')
    return {
      problem,
      nextAction: isEn
        ? 'Keep your inventory. Use Screen Scan for Drive Discs and check their positions before marking.'
        : '保留当前仓库。只需驱动盘时可用画面扫描，补标前先核对盘位。',
    }
  return {
    problem,
    nextAction: isEn
      ? 'Keep your existing account and inventory. You can send the diagnostic report from this page.'
      : '保留现有账户和仓库，可从本页发送诊断。',
  }
}

export function candidateIssueGuidance(count: unknown, isEn: boolean, group?: string) {
  if (
    typeof count === 'number' &&
    Number.isSafeInteger(count) &&
    count > 0 &&
    count <= contract.assetQuickRead.evidenceLimits.candidateIssueCount
  ) {
    if (group && Object.hasOwn(categories, group) && (group !== 'multiple' || count > 1))
      return groupGuidance(group as keyof typeof categories, isEn)
    const label = candidateIssueCountLabel(count)
    return isEn
      ? {
          problem: `Quick Read found ${label} validation ${count === 1 ? 'issue' : 'issues'}. Nothing was imported.`,
          nextAction:
            'Send diagnostics from this page. For Drive Discs, use Screen Scan or import a ZOD file.',
        }
      : {
          problem: `快读有 ${label} 项校验未通过，未导入账户。`,
          nextAction: '请从本页发送诊断。只需驱动盘时，可用画面扫描或导入 ZOD 文件。',
        }
  }
  return {
    problem: isEn ? 'The Quick Read result failed validation.' : '本次读取结果未通过校验。',
    nextAction: isEn
      ? 'Keep the diagnostics and your current inventory. Import requires a verified result.'
      : '请保留诊断和当前库存；不要据此导入未校验结果。',
  }
}
