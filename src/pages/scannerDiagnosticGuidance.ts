import { loopbackAccessBlocked, loopbackGuidance } from '../scanner/loopbackAccess'
import { discPositionProblem } from './discPositionIssue'
import type { AppLocale } from '../i18n'
import type { ScanDiagnosticReport } from '../scanner/diagnostics'
import { englishScannerDiagnosticGuidance } from './scannerDiagnosticEnglishCopy'

type Guidance = { problem: string; nextAction: string }
const guidance: Record<string, Guidance> = {
  scanner_workspace_failed: {
    problem: '账户或文件准备操作未完成。',
    nextAction: '按当前具体提示检查账户或文件后重试；仍失败时可反馈此问题。',
  },
  scanner_start_failed: {
    problem: '画面扫描未能启动。',
    nextAction: '运行安装包修复后重试；仍失败时请反馈此问题。',
  },
  scan_start_timeout: {
    problem: '扫描未能开始，已停止等待。',
    nextAction: '确认游戏停留在驱动仓库后重试；若仍无反应，请反馈此问题。',
  },
  scan_progress_timeout: {
    problem: '扫描长时间没有推进，已停止等待。',
    nextAction: '检查游戏画面后重试；若再次中断，请反馈此问题。',
  },
  game_window_ambiguous: {
    problem: '找到了多个游戏窗口，无法确定要扫描哪一个。',
    nextAction: '把要扫描的驱动仓库切到前台后重试。若仍无法区分，只保留要扫描的游戏窗口。',
  },
  game_window_not_foreground: {
    problem: '游戏窗口未保持在前台。',
    nextAction: '切回绝区零的驱动仓库后重试，扫描期间不要切换窗口。',
  },
  window_geometry_changed: {
    problem: '扫描期间游戏窗口的位置或尺寸发生了变化。',
    nextAction: '保持窗口位置和尺寸固定，重新开始扫描。',
  },
  input_position_failed: {
    problem: '鼠标未能移动到目标位置，扫描已停止。',
    nextAction: '保持游戏可见且位于前台，然后重新扫描；若再次中断，请反馈此问题。',
  },
  game_window_not_visible: {
    problem: '游戏画面未完整显示在屏幕内。',
    nextAction: '将整个游戏窗口移回屏幕内，移开遮挡后重试。',
  },
  ppocrv6_detail_geometry_incompatible: {
    problem: '未能确认驱动盘详情的位置。',
    nextAction: '保留当前显示模式，等驱动仓库列表和详情完整显示后重试。若仍失败，可下载诊断。',
  },
  helper_unavailable: {
    problem: '网页暂时没有连接到画面扫描。',
    nextAction: '确认画面扫描已启动，再点击重新连接。',
  },
  helper_incompatible: {
    problem: '画面扫描与当前网页版本不匹配。',
    nextAction: '刷新页面并重新连接；仍提示版本不匹配时，按页面提示更新画面扫描。',
  },
  runtime_repair_required: {
    problem: '画面扫描组件不完整，暂时无法扫描。',
    nextAction: '下载并运行安装包，完成修复后重新连接。',
  },
  helper_pairing_denied: {
    problem: '画面扫描拒绝了此网站的连接。',
    nextAction: '重新连接；若仍被拒绝，请反馈此问题。',
  },
  permission_denied: {
    problem: '画面扫描未获得本次操作所需的权限。',
    nextAction: '重新开始，留意 Windows 对本次扫描的权限提示；仍失败时可反馈。',
  },
  elevation_cancelled: {
    problem: '本次 Windows 权限确认没有完成。',
    nextAction: '准备继续扫描时重新开始，并确认本次权限提示。',
  },
  game_process_not_found: {
    problem: '没有找到可扫描的游戏窗口。',
    nextAction: '请在本地版或 Windows 云绝中进入驱动仓库后重试。只打开启动器还不能扫描。',
  },
  inventory_count_ocr_failed: {
    problem: '已找到驱动仓库，但扫描前未能识别仓库数量。',
    nextAction: '请在简体中文或英文界面等数量完整显示后重试。若数字已清晰可见，可先下载诊断。',
  },
  scan_no_importable_s_discs: {
    problem: '本次结果没有可导入的 S 级驱动盘。',
    nextAction: '检查扫描结果提示；若仓库有 S 级盘却未读到，请反馈此问题。',
  },
  panel_capture_timeout: {
    problem: '未能及时读取到可识别的驱动盘画面。',
    nextAction: '更新画面扫描后重试；仍失败时请反馈此问题。',
  },
  duplicate_guard: {
    problem: '画面扫描将相同属性判断为重复，停止了扫描。',
    nextAction: '更新画面扫描后重试；若仍中断，请反馈此问题。',
  },
  warehouse_context_lost: {
    problem: '暂时无法确认驱动仓库画面，扫描已停止。',
    nextAction: '更新画面扫描后重试；若仍停止，请反馈此问题。',
  },
  scan_navigation_failed: {
    problem: '扫描时未能按预期翻动仓库。',
    nextAction: '更新画面扫描后重试；若仍中断，请反馈此问题。',
  },
  visual_preflight_failed: {
    problem: '开始扫描前，游戏画面检查没有通过。',
    nextAction: '查看页面的具体检查提示后重试；没有具体提示时，可更新画面扫描再试。',
  },
  ocr_worker_failed: {
    problem: '扫描中的文字识别没有正常完成。',
    nextAction: '重试扫描；若再次失败，请反馈此问题以便排查识别组件。',
  },
  direct_fork_result_missing: {
    problem: '扫描结束后，没有取得可用的结果。',
    nextAction: '重新扫描；若再次失败，请反馈此问题。',
  },
  direct_fork_partial: {
    problem: '本次扫描只取得了部分结果。',
    nextAction: '本次结果不完整，暂不能更新仓库；可反馈问题，再重新完整扫描。',
  },
  previous_scan_recovery_failed: {
    problem: '上一次扫描结果未能恢复。',
    nextAction: '可重新扫描；若有保留的结果文件，也可通过页面的导入入口检查。',
  },
  scan_result_timeout: {
    problem: '等待扫描结果的时间过长，本次未取得结果。',
    nextAction: '确认画面扫描状态后重试读取结果；若持续发生，可反馈此问题。',
  },
  scan_result_read_failed: {
    problem: '扫描结果未能正常读取。',
    nextAction: '重试读取或重新扫描；若持续失败，请反馈此问题。',
  },
  scan_import_handoff_failed: {
    problem: '扫描结果未能进入检查。',
    nextAction: '在当前页重新检查结果；若已保存结果文件，可使用结果文件入口继续。',
  },
  scan_import_failed: {
    problem: '扫描结果未能完成导入。',
    nextAction: '重新核对接收账户和导入检查，再确认更新；仍失败时可反馈问题。',
  },
  scan_import_review_required: {
    problem: '导入检查已保护性暂停，部分驱动盘信息需要复核，账户仓库尚未更新。',
    nextAction:
      '对照盘面手动校准，再确认导入；无需先发送反馈。无法完成校准或认为检查有误时，可反馈此问题；无法确认盘面时可重新扫描。',
  },
  scan_file_invalid: {
    problem: '所选文件未通过格式检查。',
    nextAction: '选择完整、未损坏的原始文件后重试；若仍无法读取，可反馈此问题。',
  },
  scanner_exit: {
    problem: '扫描程序在完成前退出，现有诊断信息不足以确定原因。',
    nextAction: '更新画面扫描后重试；若再次退出，请反馈此问题。',
  },
  scanner_failure: {
    problem: '扫描程序未能完成本次任务，现有诊断信息不足以确定原因。',
    nextAction: '更新画面扫描后重试；若仍失败，请反馈此问题。',
  },
}

const retry = '请反馈此问题；准备好后可重新扫描。'
const legacyRetry = '更新画面扫描后重试；若仍中断，请反馈此问题。'
const detailGuidance: Record<string, Guidance> = {
  waiting_for_panel_change: { problem: '等待期间没有确认到目标盘面的变化。', nextAction: retry },
  waiting_for_target_selection_stability: {
    problem: '等待期间没有确认目标盘已稳定选中。',
    nextAction: retry,
  },
  waiting_for_preselected_selection_stability: {
    problem: '当前选中盘面未达到稳定确认条件。',
    nextAction: retry,
  },
  waiting_for_variable_roi_stability: {
    problem: '盘面文字区域未达到稳定确认条件。',
    nextAction: retry,
  },
  waiting_for_stable_frame: { problem: '等待期间未取得稳定盘面。', nextAction: retry },
  before_min_accept: { problem: '本次盘面未达到读取确认条件。', nextAction: retry },
  invalid_roi_layout: { problem: '本次盘面文字区域布局未通过检查。', nextAction: retry },
  required_core_missing: { problem: '读取到的驱动盘必要文字不完整。', nextAction: retry },
  incomplete_substat_pair: { problem: '读取到的副属性名称或数值不完整。', nextAction: retry },
  substat_gap: { problem: '读取到的副属性文字存在缺项。', nextAction: retry },
  scrollbar_position_missing: { problem: '扫描期间未能确认仓库滚动条的位置。', nextAction: retry },
  unexpected_scroll_during_row: {
    problem: '读取当前行时检测到非预期的仓库滚动。',
    nextAction: retry,
  },
  scrollbar_thumb_geometry_changed: {
    problem: '仓库滚动条的尺寸发生变化，位置未能确认。',
    nextAction: retry,
  },
  native_edge_position_unverified: { problem: '翻行后仓库位置未能确认。', nextAction: retry },
  native_edge_position_release_unverified: {
    problem: '翻行后仓库稳定位置未能确认。',
    nextAction: retry,
  },
  native_scrollbar_position_evidence_missing: {
    problem: '未取得确认仓库滚动位置所需的信息。',
    nextAction: retry,
  },
  preselected_binding_insufficient: {
    problem: '当前选中盘与目标位置的对应关系未能确认。',
    nextAction: retry,
  },
  preselected_position_mismatch: {
    problem: '当前选中盘的位置与目标位置不一致。',
    nextAction: retry,
  },
  unscanned_rows_at_bottom: { problem: '已到仓库底部，但仍有行未完成读取。', nextAction: retry },
  traversal_iteration_limit: { problem: '仓库遍历达到次数上限，扫描未完成。', nextAction: retry },
  scroll_top_position_unconfirmed: {
    problem: '未能确认已回到仓库顶部。',
    nextAction: retry,
  },
}
const preflightGuidance: Record<string, Guidance> = {
  capture_unavailable: {
    problem: '开始扫描前，未取得可用于检查的游戏画面。',
    nextAction: '恢复游戏窗口，移开遮挡后重试。若全屏时仍黑屏或有遮挡，可试窗口模式。',
  },
  inventory_screen_unreadable: {
    problem: '只识别到部分画面，暂时无法确认是驱动仓库。',
    nextAction: '请将游戏文字设为简体中文或英文，等驱动仓库标题和完整列表显示后重试。',
  },
  inventory_screen_not_detected: {
    problem: '扫描前未能识别驱动仓库的标题和列表。',
    nextAction: '请将游戏文字设为简体中文或英文，等驱动仓库完整列表显示后重试。',
  },
}
// Use the scanner's actual stop reason. The number of processed discs alone
// cannot distinguish a failed scroll from a capture or recognition problem.
function rowScrollProblem(reason: ScanDiagnosticReport['evidence'][string], en: boolean) {
  switch (reason) {
    case 'scrollbar_position_between_rows':
      return en
        ? 'The scrollbar stopped between rows. The next row could not be confirmed.'
        : '滚动条停在两行之间，未能确认下一行。'
    case 'scrollbar_grid_movement_conflict':
    case 'scrollbar_row_structure_conflict':
      return en
        ? 'The scrollbar and the visible discs indicated different rows.'
        : '滚动条位置与盘面显示的行数不一致。'
    case 'scroll_no_movement_after_max_ticks':
      return en
        ? 'The disc list stayed on the same row after scrolling.'
        : '滚动后驱动盘列表仍停在原行。'
    case 'scrollbar_moved_opposite_direction':
      return en ? 'The scrollbar moved in the opposite direction.' : '滚动条的移动方向与预期相反。'
    case 'cursor_release_unconfirmed':
      return en
        ? 'The row position could not be verified after the pointer moved away.'
        : '移开指针后，未能确认列表停在哪一行。'
    case 'scrollbar_advanced_more_than_two_rows':
    case 'scrollbar_overshot_above_single_row_limit':
      return en ? 'The list scrolled past the expected row.' : '列表滚过了预期行，扫描已停止。'
    default:
      return en
        ? 'Screen Scan could not verify the row after scrolling.'
        : '翻行后未能确认列表位置，扫描已停止。'
  }
}

function rowScrollAction(reason: ScanDiagnosticReport['evidence'][string], en: boolean) {
  const top = en ? 'Return to the top of Drive Disc Storage. ' : '回到驱动仓库顶部。'
  switch (reason) {
    case 'scroll_no_movement_after_max_ticks':
      return en
        ? 'Check that the wheel scrolls the disc list, then return to the top of Drive Disc Storage and retry.'
        : '确认滚轮能滚动盘列表，再回到驱动仓库顶部重试。'
    case 'scrollbar_grid_movement_conflict':
    case 'scrollbar_row_structure_conflict':
      return (
        top +
        (en
          ? 'Keep the full grid and its right scrollbar visible. Close overlays before retrying.'
          : '让整张盘列表和右侧滚动条完整露出，关闭遮挡的浮窗后重试。')
      )
    case 'scrollbar_moved_opposite_direction':
    case 'scrollbar_advanced_more_than_two_rows':
    case 'scrollbar_overshot_above_single_row_limit':
      return (
        top +
        (en
          ? 'Let the list settle and leave the mouse and wheel untouched while scanning.'
          : '等列表完全停稳后重试，扫描时请勿移动鼠标或滚动滚轮。')
      )
    default:
      return top + (en ? 'Let the list settle before retrying.' : '等列表停稳后重试。')
  }
}

export function scannerDiagnosticGuidance(
  report: Pick<ScanDiagnosticReport, 'code' | 'outcome' | 'evidence'>,
  locale: AppLocale = 'zh-CN',
  reported = false,
): Guidance {
  const result = guidanceForScan(report, locale, reported)
  return reported && result.nextAction === retry
    ? { ...result, nextAction: '准备好后可重新扫描。' }
    : result
}

function guidanceForScan(
  report: Pick<ScanDiagnosticReport, 'code' | 'outcome' | 'evidence'>,
  locale: AppLocale,
  reported: boolean,
): Guidance {
  // A failed panel or title check alone does not establish a size mismatch.
  if (
    (report.code === 'visual_preflight_failed' &&
      report.evidence.preflightState === 'unsupported_display_layout') ||
    (report.code === 'ppocrv6_detail_geometry_incompatible' &&
      report.evidence.geometryFailure === 'client_size_unsupported')
  ) {
    const en = locale === 'en'
    const client = report.evidence.clientKind
    const local = en
      ? 'On local PC, choose a 16:9 resolution such as 1920×1080 or 1280×720 in the game’s display settings.'
      : '本地版请在游戏显示设置中选 16:9 分辨率，如 1920×1080 或 1280×720。'
    const cloud = en
      ? 'For Cloud ZZZ, hide the cloud panel and try Large Window or Windowed mode.'
      : '云绝请收起云端面板，试「大尺寸窗口」或「窗口」。'
    return {
      problem: en
        ? 'Screen Scan does not support this game view size.'
        : '当前游戏画面尺寸不适合扫描。',
      nextAction:
        client === 'local'
          ? local
          : client === 'cloud'
            ? cloud
            : [local, cloud].join(en ? ' ' : ''),
    }
  }
  if (report.code === 'helper_unavailable' && loopbackAccessBlocked())
    return loopbackGuidance(locale === 'en')
  if (
    report.code === 'helper_unavailable' &&
    report.evidence.connectionStep === 'identity' &&
    report.evidence.connectionFailure === 'timeout'
  )
    return locale === 'en'
      ? {
          problem: 'Screen Scan did not respond in time.',
          nextAction:
            'If the browser asks to open Screen Scan, choose Open. If you just installed it, open it from the Start menu, then reconnect here.',
        }
      : {
          problem: '等待画面扫描响应超时。',
          nextAction:
            '浏览器询问是否打开工具时，请选「打开」。已安装但没有弹窗时，可从开始菜单打开画面扫描，再回到这里重新连接。',
        }
  if (
    report.evidence.diagnosticSource === 'terminal_details' &&
    report.evidence.phase === 'row_scroll' &&
    ['scan_navigation_failed', 'scanner_failure', 'unknown'].includes(report.code)
  ) {
    const en = locale === 'en'
    const cause = report.evidence.releaseCause
    const problem = discPositionProblem(cause, en)
    if (problem) {
      const outline = typeof cause === 'string' && cause.startsWith('outline_')
      const nextAction = outline
        ? en
          ? 'Keep the selected disc fully visible. Move overlays off the grid and retry from the first disc.'
          : '让选中框完整可见，移开遮挡盘面的悬浮窗，回到首张盘重试。'
        : en
          ? 'Return to the first disc, let the list settle and retry without scrolling.'
          : '回到首张盘，等列表停稳后重试，期间不要滚动。'
      return { problem, nextAction }
    }
    return {
      problem: rowScrollProblem(report.evidence.reason, locale === 'en'),
      nextAction: rowScrollAction(report.evidence.reason, locale === 'en'),
    }
  }
  if (
    report.code === 'scan_navigation_failed' &&
    report.evidence.diagnosticSource === 'terminal_details' &&
    report.evidence.phase === 'reset_to_top' &&
    report.evidence.positionFound === false &&
    report.evidence.resetThumbReferenceKnown === false
  ) {
    return locale === 'en'
      ? {
          problem:
            'Screen Scan could not detect the scrollbar, even if you were already at the top.',
          nextAction:
            'Keep the right edge of Drive Disc Storage visible and close any overlays. If the scrollbar is visible, there is no need to scroll again.',
        }
      : {
          problem: '扫描器没有识别到滚动条，即使仓库已在顶部也可能出现。',
          nextAction: '请确认驱动盘列表右侧没有被浮窗遮挡。滚动条清晰可见时，无需反复上滑。',
        }
  }
  if (locale === 'en') return englishScannerDiagnosticGuidance(report, reported)
  if (report.code === 'visual_preflight_failed') {
    const state = report.evidence.preflightState
    if (typeof state === 'string' && preflightGuidance[state]) {
      const result = preflightGuidance[state]
      if (
        state === 'inventory_screen_unreadable' &&
        report.evidence.warehouseHeaderDetected === false
      )
        return { ...result, problem: '只识别到部分画面，未能读出驱动仓库标题。' }
      return result
    }
  }
  if (
    ['panel_capture_timeout', 'scan_navigation_failed', 'scanner_failure', 'unknown'].includes(
      report.code,
    )
  ) {
    if (report.evidence.phase === 'reset_to_top') {
      return {
        problem: '未能确认已回到仓库顶部。',
        nextAction:
          report.evidence.diagnosticSource === 'terminal_details'
            ? '手动将驱动仓库列表滑至最顶部后重试；若仍停止，请反馈此问题。'
            : legacyRetry,
      }
    }
    for (const key of ['reason', 'acceptGateReason']) {
      const detail = report.evidence[key]
      if (typeof detail === 'string' && detailGuidance[detail]) {
        if (
          detail === 'waiting_for_target_selection_stability' &&
          report.evidence.selectionChanged === true &&
          typeof report.evidence.selectionStableFrames === 'number'
        ) {
          return {
            problem: '已检测到选中区域变化，但未能确认目标盘稳定选中。',
            nextAction: '请保持游戏窗口在前台，扫描时不要操作鼠标；持续发生时请发送诊断。',
          }
        }
        if (
          detail === 'waiting_for_panel_change' &&
          report.evidence.diagnosticSource === 'terminal_details'
        ) {
          return {
            ...detailGuidance[detail],
            nextAction: '确认游戏窗口在前台且可正常点击，重新开始扫描；若仍中断，请反馈此问题。',
          }
        }
        return {
          ...detailGuidance[detail],
          nextAction: report.evidence.diagnosticSource === 'terminal_details' ? retry : legacyRetry,
        }
      }
    }
    if (report.evidence.sawPanelChange === false) {
      return {
        ...detailGuidance.waiting_for_panel_change,
        nextAction:
          report.evidence.diagnosticSource === 'terminal_details'
            ? '确认游戏窗口在前台且可正常点击，重新开始扫描；若仍中断，请反馈此问题。'
            : legacyRetry,
      }
    }
  }
  if (guidance[report.code]) {
    const result = guidance[report.code]
    if (
      report.evidence.diagnosticSource === 'terminal_details' &&
      !['helper_incompatible', 'duplicate_guard'].includes(report.code) &&
      result.nextAction.includes('更新画面扫描')
    )
      return { ...result, nextAction: retry }
    return result
  }
  if (report.code === 'none' && report.outcome === 'completed')
    return { problem: '本次扫描已完成，未记录到具体错误。', nextAction: '可继续检查扫描结果。' }
  if (report.code === 'none' && report.outcome === 'cancelled')
    return {
      problem: '本次扫描已停止，未记录到具体错误。',
      nextAction: '准备继续时可重新开始扫描。',
    }
  return {
    problem: '本次没有取得足够信息，暂时无法确定原因。',
    nextAction: '可反馈问题，或按当前页面提示重试；页面提示版本不匹配时，再更新画面扫描。',
  }
}
