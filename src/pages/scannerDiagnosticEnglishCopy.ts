import type { ScanDiagnosticReport } from '../scanner/diagnostics'

type Guidance = { problem: string; nextAction: string }

const legacyRetry = 'Update Screen Scan and try again. Report the issue if the scan stops again.'
const panelRetry =
  'Make sure the game is in the foreground and clickable, then start again. Report the issue if the scan stops again.'

const guidance: Record<string, Guidance> = {
  scanner_workspace_failed: {
    problem: 'Account or file preparation did not finish.',
    nextAction:
      'Check the account or file using the on-screen message and try again. Report the issue if it persists.',
  },
  scanner_start_failed: {
    problem: 'Screen Scan could not start.',
    nextAction:
      'Run the installer to repair Screen Scan, then try again. Report the issue if it persists.',
  },
  scan_start_timeout: {
    problem: 'Screen Scan did not start before the timeout.',
    nextAction:
      'Open Drive Disc Storage in the game and try again. Report the issue if the scan still does not start.',
  },
  scan_progress_timeout: {
    problem: 'Screen Scan stopped waiting because it had not made progress.',
    nextAction: 'Check the game screen and try again. Report the issue if the scan stops again.',
  },
  game_window_ambiguous: {
    problem: 'Screen Scan found several possible game windows.',
    nextAction:
      'Keep only the game window you intend to scan, bring it to the foreground, and try again.',
  },
  game_window_not_foreground: {
    problem: 'The game window did not stay in the foreground.',
    nextAction:
      'Return to Drive Disc Storage and try again. Keep the game in the foreground throughout the scan.',
  },
  window_geometry_changed: {
    problem: 'The game window moved or changed size during the scan.',
    nextAction: 'Keep the position and size of the game window fixed and start a new scan.',
  },
  input_position_failed: {
    problem: 'Screen Scan stopped because it could not move the pointer to its target.',
    nextAction:
      'Keep the game visible and in the foreground and try again. Report the issue if the scan stops again.',
  },
  game_window_not_visible: {
    problem: 'The full game window was not visible.',
    nextAction: 'Restore the game window, clear anything covering it, and try again.',
  },
  ppocrv6_detail_geometry_incompatible: {
    problem: 'The game window size or Drive Disc detail layout is incompatible with Screen Scan.',
    nextAction:
      'Use a supported 16:9 layout from the Screen Scan guide and open the full Drive Disc Storage list. Keep the game fully visible and try again.',
  },
  helper_unavailable: {
    problem: 'The website could not connect to Screen Scan.',
    nextAction: 'Make sure Screen Scan is running, then select Reconnect.',
  },
  helper_incompatible: {
    problem: 'The installed version of Screen Scan is incompatible with this website.',
    nextAction:
      'Refresh the page and reconnect. If the versions are still incompatible, follow the update instructions.',
  },
  runtime_repair_required: {
    problem: 'Screen Scan is missing required components.',
    nextAction: 'Download and run the installer to repair Screen Scan, then reconnect.',
  },
  helper_pairing_denied: {
    problem: "Screen Scan refused this website's connection.",
    nextAction: 'Reconnect to Screen Scan. Report the issue if the connection is refused again.',
  },
  permission_denied: {
    problem: 'Screen Scan did not receive the permissions it needed.',
    nextAction:
      'Start again and look for the Windows permission prompt. Report the issue if it persists.',
  },
  elevation_cancelled: {
    problem: 'The Windows permission prompt was not completed.',
    nextAction: 'Start a new scan when you are ready and confirm the Windows prompt.',
  },
  game_process_not_found: {
    problem: 'Screen Scan could not find the running game.',
    nextAction: 'Open Zenless Zone Zero and enter the game, then try again.',
  },
  inventory_count_ocr_failed: {
    problem: 'Screen Scan could not read the inventory count before scanning.',
    nextAction:
      'Set in-game text to English or Simplified Chinese. Close any cloud overlay and wait for the full inventory count before retrying.',
  },
  scan_no_importable_s_discs: {
    problem: 'The scan found no S-Rank Drive Discs eligible for import.',
    nextAction:
      'Check the result. If the inventory contains S-Rank discs that the scan missed, report the issue.',
  },
  panel_capture_timeout: {
    problem: 'Screen Scan could not read a usable Drive Disc panel before the timeout.',
    nextAction: 'Update Screen Scan and try again. Report the issue if it persists.',
  },
  duplicate_guard: {
    problem: 'Screen Scan stopped after treating identical attributes as a duplicate.',
    nextAction: 'Update Screen Scan and try again. Report the issue if the scan stops again.',
  },
  warehouse_context_lost: {
    problem: 'Screen Scan stopped because it could no longer identify Drive Disc Storage.',
    nextAction: 'Update Screen Scan and try again. Report the issue if the scan stops again.',
  },
  scan_navigation_failed: {
    problem: 'Screen Scan could not navigate Drive Disc Storage as expected.',
    nextAction: 'Update Screen Scan and try again. Report the issue if the scan stops again.',
  },
  visual_preflight_failed: {
    problem: 'The game screen failed the check before scanning.',
    nextAction:
      'Follow the check details and try again. If no details are available, update Screen Scan and retry.',
  },
  ocr_worker_failed: {
    problem: 'Text recognition did not finish during the scan.',
    nextAction: 'Scan again. If recognition fails again, report the issue for investigation.',
  },
  direct_fork_result_missing: {
    problem: 'No usable result was available when the scan ended.',
    nextAction: 'Scan again. Report the issue if it persists.',
  },
  direct_fork_partial: {
    problem: 'The scan produced a partial result.',
    nextAction:
      'This result cannot update the inventory. You can report the issue and run a new full scan.',
  },
  previous_scan_recovery_failed: {
    problem: 'Screen Scan could not restore the previous result.',
    nextAction: 'Run a new scan or open an existing result file from the import page for review.',
  },
  scan_result_timeout: {
    problem: 'No result was available before the timeout.',
    nextAction:
      'Check Screen Scan and try reading the result again. Report the issue if it persists.',
  },
  scan_result_read_failed: {
    problem: 'The scan result could not be read.',
    nextAction: 'Try reading the result again, or scan again. Report the issue if it persists.',
  },
  scan_import_handoff_failed: {
    problem: 'The scan result could not be opened for review.',
    nextAction: 'Retry the review on this page or open the saved result file to continue.',
  },
  scan_import_failed: {
    problem: 'The scan result could not be imported.',
    nextAction:
      'Check the receiving account and review the result before confirming again. Report the issue if it persists.',
  },
  scan_import_review_required: {
    problem:
      'Import is paused because some Drive Disc details need review. The account inventory has not been updated.',
    nextAction:
      'Check the discs in the game, correct the details, and confirm the import. You can report a problem or scan again if the details cannot be verified.',
  },
  scan_file_invalid: {
    problem: 'The selected file did not pass the format checks.',
    nextAction: 'Choose an intact original file and try again. Report the issue if it persists.',
  },
  scanner_exit: {
    problem:
      'Screen Scan exited before finishing. The available diagnostics do not identify the cause.',
    nextAction: 'Update Screen Scan and try again. Report the issue if Screen Scan exits again.',
  },
  scanner_failure: {
    problem: 'Screen Scan could not finish. The available diagnostics do not identify the cause.',
    nextAction: 'Update Screen Scan and try again. Report the issue if it persists.',
  },
}

const detailProblems: Record<string, string> = {
  waiting_for_panel_change:
    'The expected Drive Disc panel change was not confirmed before the timeout.',
  waiting_for_target_selection_stability:
    'The target Drive Disc did not remain selected long enough to verify.',
  waiting_for_preselected_selection_stability:
    'The currently selected Drive Disc panel was not stable enough to verify.',
  waiting_for_variable_roi_stability:
    'The text region on the Drive Disc panel did not remain stable enough to verify.',
  waiting_for_stable_frame:
    'Screen Scan could not capture a stable Drive Disc panel before the timeout.',
  before_min_accept: 'The Drive Disc panel did not pass the capture checks.',
  invalid_roi_layout: 'The layout of the text region did not pass the checks.',
  required_core_missing: 'The captured Drive Disc was missing required text.',
  incomplete_substat_pair: 'A captured substat name or value was incomplete.',
  substat_gap: 'A captured substat row was missing.',
  scrollbar_position_missing: 'Screen Scan could not confirm the scrollbar position.',
  unexpected_scroll_during_row:
    'Drive Disc Storage scrolled unexpectedly while reading the current row.',
  scrollbar_thumb_geometry_changed:
    'The scrollbar changed size before the position could be confirmed.',
  native_edge_position_unverified:
    'Screen Scan could not verify the inventory position after advancing to the next row.',
  native_edge_position_release_unverified:
    'Screen Scan could not verify the final inventory position after advancing to the next row.',
  native_scrollbar_position_evidence_missing:
    'Screen Scan did not have enough information to verify the scrollbar position.',
  preselected_binding_insufficient:
    'Screen Scan could not confirm that the selected disc matched the intended position.',
  preselected_position_mismatch: 'The selected disc did not match the intended position.',
  unscanned_rows_at_bottom: 'Screen Scan reached the bottom before reading every row.',
  traversal_iteration_limit:
    'Screen Scan reached its navigation limit before finishing the inventory.',
  scroll_top_position_unconfirmed:
    'Screen Scan could not confirm that the list returned to the top.',
}

const preflightGuidance: Record<string, Guidance> = {
  capture_unavailable: {
    problem: 'Screen Scan could not capture the game for its pre-scan checks.',
    nextAction:
      'Restore the game window and make sure it stays visible and is not minimized. Report the issue if it persists.',
  },
  inventory_screen_unreadable: {
    problem:
      'Some inventory features were detected, but Screen Scan could not confirm Drive Disc Storage.',
    nextAction:
      'Make sure the Drive Disc Storage heading and full list are visible in English or Simplified Chinese. Wait for the page to load and try again.',
  },
  unsupported_display_layout: {
    problem: 'The game window did not pass the supported layout checks.',
    nextAction:
      'Use a supported 16:9 resolution for the local game. For Cloud ZZZ on Windows, try Windowed or Large Window mode and close the cloud overlay.',
  },
  inventory_screen_not_detected: {
    problem: 'Screen Scan could not confirm the Drive Disc Storage heading and list layout.',
    nextAction:
      'Check that the game is in English or Simplified Chinese. Wait until the full Drive Disc Storage list loads and try again.',
  },
}

export function englishScannerDiagnosticGuidance(
  report: Pick<ScanDiagnosticReport, 'code' | 'outcome' | 'evidence'>,
  reported = false,
): Guidance {
  const retry = reported
    ? 'You can scan again when ready.'
    : 'Report this issue. You can scan again when ready.'
  const fromTerminal = report.evidence.diagnosticSource === 'terminal_details'
  if (report.code === 'visual_preflight_failed') {
    const state = report.evidence.preflightState
    if (typeof state === 'string' && Object.hasOwn(preflightGuidance, state)) {
      const result = preflightGuidance[state]
      return state === 'inventory_screen_unreadable' &&
        report.evidence.warehouseHeaderDetected === false
        ? {
            ...result,
            problem:
              'Some inventory features were detected, but the Drive Disc Storage heading was not confirmed.',
          }
        : result
    }
  }

  if (
    ['panel_capture_timeout', 'scan_navigation_failed', 'scanner_failure', 'unknown'].includes(
      report.code,
    )
  ) {
    if (report.evidence.phase === 'reset_to_top') {
      return {
        problem: detailProblems.scroll_top_position_unconfirmed,
        nextAction: fromTerminal
          ? 'Scroll to the top of Drive Disc Storage in the game and try again. Report the issue if it persists.'
          : legacyRetry,
      }
    }
    for (const key of ['reason', 'acceptGateReason']) {
      const detail = report.evidence[key]
      if (typeof detail !== 'string' || !Object.hasOwn(detailProblems, detail)) continue
      if (
        detail === 'waiting_for_target_selection_stability' &&
        report.evidence.selectionChanged === true &&
        typeof report.evidence.selectionStableFrames === 'number'
      ) {
        return {
          problem:
            'The selected region changed, but the target Drive Disc did not remain selected long enough to verify.',
          nextAction:
            'Keep the game in the foreground and avoid mouse input during the scan. Send diagnostics if it keeps happening.',
        }
      }
      return {
        problem: detailProblems[detail],
        nextAction: fromTerminal
          ? detail === 'waiting_for_panel_change'
            ? panelRetry
            : retry
          : legacyRetry,
      }
    }
    if (report.evidence.sawPanelChange === false) {
      return {
        problem: detailProblems.waiting_for_panel_change,
        nextAction: fromTerminal ? panelRetry : legacyRetry,
      }
    }
  }

  if (Object.hasOwn(guidance, report.code)) {
    const result = guidance[report.code]
    const replaceUpdateInstruction =
      fromTerminal &&
      report.code !== 'duplicate_guard' &&
      result.nextAction.startsWith('Update Screen Scan')
    return replaceUpdateInstruction ? { ...result, nextAction: retry } : result
  }
  if (report.code === 'none' && report.outcome === 'completed') {
    return {
      problem: 'The scan finished without recording a specific error.',
      nextAction: 'Continue reviewing the scan result.',
    }
  }
  if (report.code === 'none' && report.outcome === 'cancelled') {
    return {
      problem: 'The scan stopped without recording a specific error.',
      nextAction: 'Start a new scan when ready.',
    }
  }
  return {
    problem: 'The available diagnostics do not identify the cause.',
    nextAction:
      'Report the issue or follow the current page instructions and try again. Update Screen Scan if the page reports a version mismatch.',
  }
}
