import { expect, it } from 'vitest'
import { sanitizeScanDiagnostic, type ScanDiagnosticReport } from '../scanner/diagnostics'
import contract from '../scanner/scanFeedback.contract.json'
import { scannerDiagnosticGuidance } from './scannerDiagnosticGuidance'

export function registerScannerDiagnosticGuidanceCases(makeReport: () => ScanDiagnosticReport) {
  it('explains a timed out tool launch separately from capture failures', () => {
    const report = makeReport()
    report.code = 'helper_unavailable'
    report.evidence = {
      diagnosticSource: 'browser_connection',
      connectionStep: 'identity',
      connectionFailure: 'timeout',
    }
    expect(scannerDiagnosticGuidance(report).nextAction).toContain('开始菜单')
    expect(scannerDiagnosticGuidance(report, 'en').nextAction).toContain('Start menu')
  })
  it('uses selection evidence instead of treating stable panel frames as a stable target', () => {
    const report = makeReport()
    report.code = 'panel_capture_timeout'
    report.evidence = {
      diagnosticSource: 'terminal_details',
      acceptGateReason: 'waiting_for_target_selection_stability',
      stableFrames: 22,
      requiredStableFrames: 2,
      selectionChanged: true,
      selectionStableFrames: 1,
      requiredSelectionStableFrames: 2,
    }
    expect(scannerDiagnosticGuidance(report).problem).toBe(
      '已检测到选中区域变化，但未能确认目标盘稳定选中。',
    )
  })
  it.each([
    ['capture_unavailable', '未取得可用于检查的游戏画面', '恢复游戏窗口'],
    ['inventory_screen_unreadable', '只识别到部分画面', '标题和完整列表'],
    ['unsupported_display_layout', '游戏画面尺寸不适合扫描', '16:9'],
    ['inventory_screen_not_detected', '未能识别驱动仓库的标题和列表', '简体中文'],
  ])(
    'explains preflight observation %s with a specific recovery',
    (preflightState, problem, action) => {
      const report = sanitizeScanDiagnostic({
        ...makeReport(),
        code: 'visual_preflight_failed',
        evidence: { preflightState, diagnosticSource: 'terminal_details' },
      })!
      const result = scannerDiagnosticGuidance(report)
      expect(result.problem).toContain(problem)
      expect(result.nextAction).toContain(action)
      expect(result.problem).not.toMatch(/遮挡|没有打开|晃动|锚点|联合确认|支持布局检查/)
      expect(result.nextAction).not.toContain('更新画面扫描')
    },
  )

  it.each([
    ['visual_preflight_failed', { preflightState: 'unsupported_display_layout' }],
    ['ppocrv6_detail_geometry_incompatible', { geometryFailure: 'client_size_unsupported' }],
  ] as const)(
    'only gives client-specific display fixes for verified size failures (%s)',
    (code, details) => {
      for (const locale of ['zh-CN', 'en'] as const) {
        const getAction = (clientKind: 'local' | 'cloud') =>
          scannerDiagnosticGuidance(
            { ...makeReport(), code, evidence: { ...details, clientKind } },
            locale,
          ).nextAction
        const local = getAction('local')
        const cloud = getAction('cloud')
        expect(local).toMatch(/16:9.*1920×1080.*1280×720/)
        expect(local).toMatch(/游戏显示设置|game’s display settings/)
        expect(local).not.toMatch(/云绝|Cloud ZZZ|Windows|缩放|scaling/)
        expect(cloud).toMatch(
          /收起云端面板.*大尺寸窗口.*「窗口」|hide the cloud panel.*Large Window or Windowed/,
        )
        expect(cloud).not.toMatch(
          /16:9|分辨率|显示设置|1920|resolution|display settings|Windows|缩放|scaling/,
        )
      }
    },
  )

  it.each(['profile_mismatch', 'detail_bounds_invalid', 'roi_mapping_incompatible'])(
    'keeps the current display mode when only panel alignment fails (%s)',
    (geometryFailure) => {
      const report = {
        ...makeReport(),
        code: 'ppocrv6_detail_geometry_incompatible',
        evidence: { clientKind: 'local', geometryFailure },
      }
      expect(scannerDiagnosticGuidance(report).nextAction).toContain('保留当前显示模式')
      expect(scannerDiagnosticGuidance(report, 'en').nextAction).toContain(
        'Keep your current display mode',
      )
    },
  )

  it('distinguishes multiple windows, focus loss and an unavailable image', () => {
    const messages = (code: string, evidence = {}) => {
      const report = { ...makeReport(), code, evidence }
      return [scannerDiagnosticGuidance(report), scannerDiagnosticGuidance(report, 'en')]
    }
    const ambiguous = messages('game_window_ambiguous')
    const lost = messages('game_window_not_foreground')
    const capture = messages('visual_preflight_failed', { preflightState: 'capture_unavailable' })
    expect(ambiguous[0].problem).toContain('多个游戏窗口')
    expect(ambiguous[1].problem).toContain('several possible game windows')
    expect(lost[0].nextAction).toContain('不要切换窗口')
    expect(lost[1].nextAction).toContain('foreground')
    expect(capture[0].nextAction).toMatch(/仍黑屏或有遮挡.*窗口模式/)
    expect(capture[1].nextAction).toMatch(/still black or obstructed.*windowed mode/)
    for (const { nextAction } of [...ambiguous, ...lost, ...capture])
      expect(nextAction).not.toMatch(/16:9|1920|分辨率|resolution/)
  })

  it('describes a missing title confirmation without diagnosing why it failed', () => {
    const result = scannerDiagnosticGuidance({
      ...makeReport(),
      code: 'visual_preflight_failed',
      evidence: {
        preflightState: 'inventory_screen_unreadable',
        warehouseHeaderDetected: false,
        headerScore: 35,
        gridStructureScore: 100,
        layoutScore: 100,
        inventoryCountDetected: true,
        anchorScore: 0,
        stableFrames: 0,
      },
    })
    expect(result.problem).toBe('只识别到部分画面，未能读出驱动仓库标题。')
    expect(result.problem).not.toMatch(/遮挡|没有打开|晃动|锚点/)
    expect(result.nextAction).not.toMatch(/16:9|分辨率|1920|窗口模式/)
  })

  it('distinguishes a failed count from an absent game in both languages', () => {
    const report = sanitizeScanDiagnostic({
      ...makeReport(),
      code: 'inventory_count_ocr_failed',
      stage: 'preflight',
      counts: { processed: 0, total: null },
      evidence: { diagnosticSource: 'terminal_details', warehouseHeaderDetected: true },
    })!
    const zh = scannerDiagnosticGuidance(report)
    expect(zh.problem).toContain('未能识别仓库数量')
    expect(zh.nextAction).toMatch(/数字已清晰可见.*下载诊断/)
    expect(zh.problem + zh.nextAction).not.toMatch(/启动游戏|未打开|重装|删除账户|OCR/)
    const en = scannerDiagnosticGuidance(report, 'en')
    expect(en.problem).toMatch(/found Drive Disc Storage.*could not read the disc count/)
    expect(en.nextAction).toMatch(/already clear.*download the diagnostics/)
    expect(en.problem + en.nextAction).not.toMatch(/launch|reinstall|OCR|\p{Script=Han}/iu)
  })

  it.each([undefined, 'unknown_private_reason'])(
    'keeps old or unknown preflight details inconclusive (%s)',
    (preflightState) => {
      const report = sanitizeScanDiagnostic({
        ...makeReport(),
        code: 'visual_preflight_failed',
        evidence: { preflightState, anchorScore: 0, stableFrames: 0, headerScore: 35 },
      })!
      const result = scannerDiagnosticGuidance(report)
      expect(result.problem).toBe('开始扫描前，游戏画面检查没有通过。')
      expect(result.problem).not.toMatch(/遮挡|没有打开|晃动|锚点/)
    },
  )

  it.each(contract.codes.filter((code) => !['none', 'unknown'].includes(code)))(
    'gives a concrete problem and next action for safe code %s',
    (code) => {
      const result = scannerDiagnosticGuidance({ ...makeReport(), code })
      expect(result.problem).toBeTruthy()
      expect(result.nextAction).toBeTruthy()
      expect(result.problem).not.toContain('没有取得足够信息')
      expect(result.problem).not.toContain(code)
    },
  )

  it.each([
    [
      'panel_capture_timeout',
      'acceptGateReason',
      'waiting_for_target_selection_stability',
      '没有确认目标盘已稳定选中',
    ],
    ['panel_capture_timeout', 'acceptGateReason', 'required_core_missing', '必要文字不完整'],
    ['scan_navigation_failed', 'reason', 'scrollbar_position_missing', '未能确认仓库滚动条'],
    ['scan_navigation_failed', 'reason', 'unexpected_scroll_during_row', '非预期的仓库滚动'],
    [
      'scan_navigation_failed',
      'reason',
      'scroll_top_position_unconfirmed',
      '未能确认已回到仓库顶部',
    ],
  ])(
    'explains observed diagnostic detail without claiming the underlying cause: %s/%s',
    (code, key, value, problem) => {
      const report = sanitizeScanDiagnostic({ ...makeReport(), code, evidence: { [key]: value } })!
      const result = scannerDiagnosticGuidance(report)
      expect(result.problem).toContain(problem)
      expect(result.problem).not.toMatch(/截图|权限|用户|遮挡/)
      expect(result.nextAction).toContain('更新画面扫描后重试')
    },
  )

  it('preserves the final release history separately from the wheel samples', () => {
    const evidence = {
      phase: 'row_scroll',
      diagnosticSource: 'terminal_details',
      clientKind: 'cloud',
      reason: 'cursor_release_unconfirmed',
      releaseCause: 'outline_displaced',
      releaseFrame1: 2,
      releaseFrame12: 4,
      releaseSamples: 12,
      releaseElapsedMs: 684,
      releaseBaselineColumn: 9,
      releaseObservedColumn: 8,
      releaseHadConflict: true,
      baselineConfirmed: true,
      releaseBestStreak: 1,
      releaseBandDistance: 2,
    }
    const report = sanitizeScanDiagnostic({
      ...makeReport(),
      code: 'scan_navigation_failed',
      evidence,
    })!
    expect(report.evidence).toMatchObject(evidence)
    expect(scannerDiagnosticGuidance(report).problem).toContain('预期行列')
    expect(scannerDiagnosticGuidance(report, 'en').problem).toContain('expected cell')
  })

  it.each([
    ['scrollbar_position_between_rows', '两行之间', 'between rows'],
    ['scrollbar_grid_movement_conflict', '盘面', 'visible discs'],
    ['cursor_release_unconfirmed', '移开指针', 'pointer'],
    ['scroll_no_movement_after_max_ticks', '仍停在原行', 'same row'],
    ['scrollbar_moved_opposite_direction', '方向', 'opposite direction'],
    ['scrollbar_overshot_above_single_row_limit', '预期行', 'expected row'],
    ['insufficient_stable_confirmation', '列表位置', 'verify the row'],
  ])('explains measured row transitions in both locales: %s', (reason, zh, en) => {
    const report = sanitizeScanDiagnostic({
      ...makeReport(),
      code: 'scan_navigation_failed',
      counts: { processed: 27, visited: 28 },
      evidence: { phase: 'row_scroll', diagnosticSource: 'terminal_details', reason },
    })!
    const cn = scannerDiagnosticGuidance(report)
    const english = scannerDiagnosticGuidance(report, 'en')
    expect(cn.problem).toContain(zh)
    expect(english.problem).toContain(en)
    if (reason === 'scroll_no_movement_after_max_ticks') {
      expect(cn.nextAction).toContain('滚轮')
      expect(english.nextAction).toContain('wheel')
    }
    if (reason === 'scrollbar_grid_movement_conflict') {
      expect(cn.nextAction).toContain('右侧滚动条')
      expect(english.nextAction).toContain('right scrollbar')
    }
    expect(cn.nextAction).toContain('仓库顶部')
    expect(english.nextAction).toContain('top')
    expect(scannerDiagnosticGuidance({ ...report, evidence: {} }).problem).not.toContain(zh)
  })
  it.each(['terminal_details', 'legacy_log', 'unavailable'])(
    'chooses a supported next action for the same concrete reason from %s',
    (diagnosticSource) => {
      const report = sanitizeScanDiagnostic({
        ...makeReport(),
        code: 'scan_navigation_failed',
        evidence: { diagnosticSource, reason: 'scroll_top_position_unconfirmed' },
      })!
      const result = scannerDiagnosticGuidance(report)
      expect(result.problem).toBe('未能确认已回到仓库顶部。')
      if (diagnosticSource === 'terminal_details') {
        expect(result.nextAction).toBe('请反馈此问题；准备好后可重新扫描。')
        expect(result.nextAction).not.toContain('更新')
      } else expect(result.nextAction).toContain('更新画面扫描后重试')
    },
  )
  it.each([
    ['native_edge_position_unverified', '翻行后仓库位置未能确认。'],
    ['native_edge_position_release_unverified', '翻行后仓库稳定位置未能确认。'],
  ])('describes the observed row-transition confirmation %s accurately', (reason, problem) => {
    const result = scannerDiagnosticGuidance({
      ...makeReport(),
      code: 'scan_navigation_failed',
      evidence: { reason, diagnosticSource: 'terminal_details' },
    })
    expect(result.problem).toBe(problem)
    expect(result.nextAction).toBe('请反馈此问题；准备好后可重新扫描。')
  })
  it.each([
    'panel_capture_timeout',
    'scan_navigation_failed',
    'warehouse_context_lost',
    'visual_preflight_failed',
  ])('does not prescribe a helper update for structured current failure %s', (code) => {
    expect(
      scannerDiagnosticGuidance({
        ...makeReport(),
        code,
        evidence: { diagnosticSource: 'terminal_details' },
      }).nextAction,
    ).toBe('请反馈此问题；准备好后可重新扫描。')
  })

  it('does not blame the player for a missing scrollbar at the top', () => {
    const report = sanitizeScanDiagnostic({
      ...makeReport(),
      code: 'scan_navigation_failed',
      stage: 'scroll',
      counts: { processed: 0, total: null },
      evidence: {
        diagnosticSource: 'terminal_details',
        phase: 'reset_to_top',
        positionFound: false,
        reason: 'scroll_top_position_unconfirmed',
        resetThumbReferenceKnown: false,
      },
    })!
    expect(scannerDiagnosticGuidance(report).nextAction).toContain('无需反复上滑')
    expect(scannerDiagnosticGuidance(report, 'en').problem).toContain('scrollbar')
  })
  it('explains reset_to_top phase with manual scroll guidance for terminal_details', () => {
    const report = sanitizeScanDiagnostic({
      ...makeReport(),
      code: 'scan_navigation_failed',
      stage: 'scroll',
      counts: { processed: 0, total: null },
      evidence: {
        phase: 'reset_to_top',
        reason: 'scroll_top_position_unconfirmed',
        acceptGateReason: 'scroll_top_position_unconfirmed',
        diagnosticSource: 'terminal_details',
      },
    })!
    const result = scannerDiagnosticGuidance(report)
    expect(result.problem).toBe('未能确认已回到仓库顶部。')
    expect(result.nextAction).toBe('手动将驱动仓库列表滑至最顶部后重试；若仍停止，请反馈此问题。')
  })

  it('explains unobserved panel change when acceptGateReason is unknown or stale', () => {
    const report = sanitizeScanDiagnostic({
      ...makeReport(),
      code: 'panel_capture_timeout',
      stage: 'capture',
      counts: { processed: 65, total: 1531 },
      evidence: {
        diagnosticSource: 'terminal_details',
        sawPanelChange: false,
        selectionChanged: false,
        acceptGateReason: 'unknown',
      },
    })!
    const result = scannerDiagnosticGuidance(report)
    expect(result.problem).toBe('等待期间没有确认到目标盘面的变化。')
    expect(result.nextAction).toBe(
      '确认游戏窗口在前台且可正常点击，重新开始扫描；若仍中断，请反馈此问题。',
    )
  })

  it('provides actionable window verification for waiting_for_panel_change', () => {
    const report = sanitizeScanDiagnostic({
      ...makeReport(),
      code: 'panel_capture_timeout',
      evidence: {
        diagnosticSource: 'terminal_details',
        acceptGateReason: 'waiting_for_panel_change',
      },
    })!
    const result = scannerDiagnosticGuidance(report)
    expect(result.problem).toBe('等待期间没有确认到目标盘面的变化。')
    expect(result.nextAction).toBe(
      '确认游戏窗口在前台且可正常点击，重新开始扫描；若仍中断，请反馈此问题。',
    )
  })
}
