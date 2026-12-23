import { getAppLocale, type AppLocale } from "../i18n/locale";
import contract from "../scanner/scanFeedback.contract.json";

const compatibilityProblems = (isEn: boolean): Record<string, string> => ({
  client_dispatch_version_rejected: isEn
    ? "The game client configuration version failed validation."
    : "客户端配置版本未通过检查。",
  client_dispatch_seed_shape_rejected: isEn
    ? "The client request parameters use an unsupported format."
    : "客户端请求参数格式未通过检查。",
  client_dispatch_version_and_seed_shape_rejected: isEn
    ? "Both the client configuration version and the request format failed validation."
    : "客户端配置版本与请求参数格式均未通过检查。",
  client_dispatch_version_or_seed_shape_rejected: isEn
    ? "The game client version or configuration failed validation."
    : "客户端版本或配置未通过检查。",
});

type AssetFailureEvidence = {
  nativeErrorCode?: number;
  candidateIssueCount?: number;
  identityReason?: string;
  reviewReason?: string;
};

/** Choose recovery text only from reviewed codes; never display child output. */
export function assetFailureGuidance(
  code?: string | null,
  evidence?: AssetFailureEvidence | null,
  locale: AppLocale = getAppLocale(),
) {
  const isEn = locale === "en";
  if (code === "candidate_validation_issues") {
    const count = evidence?.candidateIssueCount;
    if (
      typeof count === "number" &&
      Number.isSafeInteger(count) &&
      count > 0 &&
      count <= contract.assetQuickRead.evidenceLimits.candidateIssueCount
    )
      return isEn
        ? {
            problem: `Quick Read found ${count} validation ${count === 1 ? "issue" : "issues"}. Nothing was imported.`,
            nextAction:
              "Send diagnostics from this page. For Drive Discs, use Screen Scan or import a ZOD file.",
          }
        : {
            problem: `快读有 ${count} 项校验未通过，未导入账户。`,
            nextAction:
              "请从本页发送诊断。只需驱动盘时，可用画面扫描或导入 ZOD 文件。",
          };
    return {
      problem: isEn
        ? "The Quick Read result failed validation."
        : "本次读取结果未通过校验。",
      nextAction: isEn
        ? "Keep the diagnostics and your current inventory. Import requires a verified result."
        : "请保留诊断和当前库存；不要据此导入未校验结果。",
    };
  }
  if (!code || !contract.assetQuickRead.codes.includes(code)) return undefined;
  const explain = (
    zhProblem: string,
    zhAction: string,
    problem: string,
    nextAction: string,
  ) =>
    isEn
      ? { problem, nextAction }
      : { problem: zhProblem, nextAction: zhAction };
  if (
    ["game_running", "game_process_running", "game_must_be_closed"].includes(
      code,
    )
  )
    return explain(
      "游戏仍在运行。停在登录界面也需退出。",
      "退出游戏，开始读取。看到“已就绪”后再启动游戏并登录。",
      "The game is still running, even at the sign-in screen.",
      "Exit the game and start a read. Launch the game and sign in once Quick Read is ready.",
    );
  if (code === "uac_declined" || code === "elevation_denied")
    return explain(
      "未完成 Windows 权限确认。",
      "重新开始读取，留意 Windows 权限提示。也可以改用文件导入。",
      "Windows permission was not confirmed.",
      "Start a new read and check for the Windows prompt. You can also import a file.",
    );
  if (code === "job_active" || code === "capture_already_active")
    return explain(
      "已有读取任务在运行。",
      "回到当前任务查看进度。需要重读时先停止原任务。",
      "A read is already in progress.",
      "Check the current read. Stop it before starting a new one.",
    );
  if (code === "wait_timeout")
    return explain(
      "等待期间未收到完整的登录数据。",
      "退出游戏后重新读取，等工具就绪再启动游戏并登录，保持本页打开。",
      "Quick Read did not receive the full sign-in data in time.",
      "Exit the game and start a new read. Keep this page open and sign in once the tool is ready.",
    );
  if (code === "worker_start_timeout")
    return explain(
      "等待读取进程启动超时。",
      "检查 Windows 权限提示并确认工具已启动，再重试。",
      "Quick Read took too long to start.",
      "Check for a Windows permission prompt and confirm the tool has started before retrying.",
    );
  if (
    code === "worker_completion_timeout" ||
    code === "capture_watchdog_timeout"
  )
    return explain(
      "读取进程未能按时结束。",
      "先检查是否已有保留结果。任务结束后仍无结果，请发送诊断。",
      "The read process did not finish in time.",
      "Check for a saved result. Send diagnostics if the task ends without a result.",
    );
  if (code === "cancel_handler_unavailable")
    return explain(
      "工具未能处理停止请求。",
      "先检查原任务的状态，等任务结束后再开始下一次读取。",
      "The tool could not process the stop request.",
      "Check the current read and wait for it to finish before starting another.",
    );
  if (code === "token_invalid")
    return explain(
      "本次连接凭据已失效。",
      "从当前页面重新连接资产快读。",
      "The Quick Read connection is no longer valid.",
      "Reconnect Quick Read from this page.",
    );
  if (code === "bridge_request_failed" || code === "body_timeout")
    return explain(
      code === "body_timeout"
        ? "等待工具返回完整响应超时。"
        : "本机工具请求未完成。",
      "确认资产快读仍在运行，重新连接后先查看当前任务。",
      code === "body_timeout"
        ? "The tool did not finish responding in time."
        : "The request to the local tool did not complete.",
      "Make sure Quick Read is running. Reconnect and check the current task first.",
    );
  if (code === "live_capture_requires_windows")
    return explain(
      "本机快读需要 Windows。",
      "可在本页导入已有的 ZOD 文件。",
      "Live Quick Read requires Windows.",
      "You can import an existing ZOD file on this page.",
    );
  if (code === "public_cn_bootstrap_requires_cn_region")
    return explain(
      "当前工具版本或配置仅适用于国服客户端。",
      "国际服请更新至新版资产快读，或在「扫描与导入」导入 ZOD 文件。国服请检查游戏目录。",
      "This tool version or configuration requires the mainland China client.",
      "For the global client, update Quick Read to the latest version or import a ZOD file. For the mainland China client, check the game directory.",
    );
  if (
    code === "public_region_selection_ambiguous" ||
    code === "public_region_list_invalid"
  )
    return explain(
      "未能确定对应的游戏区服。",
      "核对所选游戏目录与区服。仍无法匹配时请发送诊断。",
      "Quick Read could not determine the game region.",
      "Check the game directory and region. Send diagnostics if they still cannot be matched.",
    );
  if (
    code === "invalid_pinned_seed_metadata" ||
    code === "seed_label_not_in_pinned_metadata" ||
    code.startsWith("public_metadata_") ||
    code === "public_http_seed_shape_rejected"
  )
    return explain(
      "游戏配置未通过兼容性检查。",
      "核对游戏与快读版本。使用最新版仍失败时请发送诊断。",
      "The game configuration failed a compatibility check.",
      "Check the game and Quick Read versions. Send diagnostics if both are current.",
    );
  if (code.startsWith("public_"))
    return {
      problem: isEn
        ? "Quick Read could not load the public game configuration."
        : "游戏公共配置未能准备完成。",
      nextAction: isEn
        ? "Check that the game resource service is reachable, then retry. If it still fails, send the diagnostics."
        : "确认游戏资源服务可访问后重试；仍失败时请发送诊断。",
    };
  if (
    code === "client_directory_rejected" ||
    code === "invalid_client_directory"
  )
    return {
      problem: isEn
        ? "The game installation path is invalid."
        : "游戏安装目录格式不可用。",
      nextAction: isEn
        ? "soda-source-ref:512322785d256916ad276bc028e8ee67"
        : "soda-source-ref:f8fa681d92b02f93232cbf5ec8df1838",
    };
  if (code === "client_directory_missing")
    return {
      problem: isEn
        ? "The game installation directory could not be found."
        : "游戏安装目录不存在。",
      nextAction: isEn
        ? "Open the game directory from the launcher settings and copy the full path from the address bar."
        : "请从启动器的游戏设置打开实际目录，再复制地址栏中的完整路径。",
    };
  if (code === "client_resource_missing" || code === "client_resources_missing")
    return {
      problem: isEn
        ? "The selected directory is missing game files."
        : "所选目录不是完整的游戏安装目录。",
      nextAction: isEn
        ? "Select the directory containing both ZenlessZoneZero.exe and ZenlessZoneZero_Data."
        : "请选择同时包含 ZenlessZoneZero.exe 和 ZenlessZoneZero_Data 的目录。",
    };
  if (code === "linked_path_rejected")
    return {
      problem: isEn
        ? "The game path contains a directory link."
        : "游戏目录包含目录链接。",
      nextAction: isEn
        ? "Select the physical game directory. Shortcuts, junctions and directory links are unsupported."
        : "请选择游戏实际所在目录，不要使用快捷方式、junction 或目录链接。",
    };
  const compatibility = compatibilityProblems(isEn)[code];
  if (compatibility)
    return {
      problem: compatibility,
      nextAction: isEn
        ? "Send the diagnostics to identify the failed check. Game files and account details stay on your device."
        : "发送诊断可保留本次具体校验分支，无需上传游戏文件或账户。",
    };
  if (
    code.startsWith("client_resource_") ||
    code.startsWith("client_dispatch_")
  )
    return {
      problem: isEn
        ? "A game resource could not be read or failed a compatibility check."
        : "游戏资源未通过读取或兼容检查。",
      nextAction: isEn
        ? "Confirm the directory belongs to your current game installation. If the check still fails, send the diagnostics."
        : "确认所选目录是当前游戏的实际安装目录；仍失败时请发送诊断以便核对兼容性。",
    };
  if (code === "import_review_required") {
    switch (evidence?.reviewReason) {
      case "public_disc_catalog_unavailable":
        return explain(
          "驱动盘资料暂时不可用。",
          "保留读取结果，刷新页面后继续上次读取。",
          "The Drive Disc catalog is unavailable.",
          "Keep the result, reload the page and resume your last read.",
        );
      case "unknown_disc_catalog":
      case "unsupported_disc_catalog":
        return explain(
          "有驱动盘的套装、品级或号位暂未识别。",
          "请保留这份结果并发送诊断，不用反复读取。",
          "A Drive Disc set, rank or slot was not recognized.",
          "Keep the result and send diagnostics. You do not need to read again.",
        );
      case "unknown_main_stat":
      case "invalid_main_stat_value":
      case "invalid_substat":
      case "invalid_substat_progression":
      case "invalid_standard_disc_import":
        return explain(
          "有驱动盘未通过词条或强化校验。",
          "请查看预览中的问题并发送诊断，原有驱动盘已保留。",
          "A Drive Disc failed a stat or upgrade check.",
          "Check the preview and send diagnostics. Your existing discs are unchanged.",
        );
      case "native_decode_issues":
      case "invalid_response_observation":
      case "duplicate_uid":
      case "count_mismatch":
      case "rarity_count_mismatch":
      case "empty_observation":
      case "invalid_asset_field":
        return explain(
          "读取结果有缺失、重复或不一致的记录。",
          "请重新读取。如果仍然失败，请发送诊断。",
          "The result contains missing, duplicate or inconsistent records.",
          "Read again. If the problem persists, send diagnostics.",
        );
      case "invalid_snapshot_hash":
      case "invalid_capture_time":
      case "invalid_snapshot":
        return explain(
          "这份读取结果的格式、时间或完整性未通过检查。",
          "请使用原始快读文件，或用最新版快读重新读取。",
          "The file format, timestamp or integrity check failed.",
          "Use the original result file or run the latest Quick Read again.",
        );
      default:
        return explain(
          "读取结果未通过检查，暂时无法导入。",
          "请核对目标账户和预览中的问题，原有资料已保留。",
          "This result failed validation and cannot be imported yet.",
          "Check the target account and the issues in the preview. Your data is unchanged.",
        );
    }
  }
  if (code === "import_data_unavailable" || code === "result_read_failed")
    return explain(
      "未能取得这次读取结果。",
      "先尝试继续上次读取。没有可用结果时再重新读取。",
      "The read result is unavailable.",
      "Try resuming the last read. Start a new one only if no result is available.",
    );
  if (
    code === "candidate_coverage_incomplete" ||
    code === "candidate_counts_invalid"
  )
    return explain(
      "读取结果不完整或数量不一致。",
      "保留现有库存，重新读取并核对数量。若仍不一致，请发送诊断。",
      "The result is incomplete or the item counts do not match.",
      "Keep your inventory. Read again and check the counts. Send diagnostics if they still differ.",
    );
  if (
    code.startsWith("candidate_") ||
    code === "result_invalid" ||
    code === "import_snapshot_invalid"
  )
    return explain(
      "本次读取结果未通过校验。",
      "请使用完整的原始结果文件或重新读取。保留现有库存，仍失败时请发送诊断。",
      "The Quick Read result failed validation.",
      "Use the complete original result file or run a new read. Keep your inventory and send diagnostics if it fails again.",
    );
  if (code === "progress_invalid")
    return explain(
      "未能识别工具返回的任务进度。",
      "重新连接后检查原任务状态。若仍失败，请核对快读版本。",
      "Quick Read returned unreadable progress data.",
      "Reconnect and check the current task. Verify the tool version if this persists.",
    );
  if (code === "import_preflight_failed" || code === "import_failed")
    return explain(
      code === "import_preflight_failed"
        ? "未通过导入前检查。"
        : "本次导入未完成。",
      "保留原始结果，核对目标账户和导入记录。若仍无法导入，请发送诊断。",
      code === "import_preflight_failed"
        ? "The pre-import check failed."
        : "The import did not finish.",
      "Keep the original result and check the target account and import history. Send diagnostics if the issue persists.",
    );
  if (code === "import_account_changed" || code === "import_scope_changed")
    return {
      problem: isEn
        ? "The target account or its data changed after review. The import stopped."
        : "目标账户或数据在检查后发生变化，本次导入已停止。",
      nextAction: isEn
        ? "Review the import changes again before confirming."
        : "请重新检查导入影响，再确认导入。",
    };
  if (code === "import_identity_conflict" && evidence?.identityReason) {
    const reason = evidence.identityReason;
    if (reason === "retained_equipment_conflict")
      return {
        problem: isEn
          ? "One disc has two different owners. Nothing was imported."
          : "同一张盘在新旧记录里装备给了不同代理人，未导入。",
        nextAction: isEn
          ? "Check saved equipment and locked fields in My Assets before retrying."
          : "请到「我的资产」核对当前装备和手动保留的记录，再重试。",
      };
    if (reason === "ambiguous_legacy_match")
      return {
        problem: isEn
          ? "Several discs share the same stats. Quick Read cannot tell which copy to update."
          : "有多张盘的属性相同，无法确认该更新哪一张。",
        nextAction: isEn
          ? "Keep the original inventory. You can review this result in a new account."
          : "请保留原仓库。想先查看这次结果，可新建账户单独导入。",
      };
    if (reason === "snapshot_agent_alias" || reason === "roster_agent_alias")
      return {
        problem: isEn
          ? "Two Agent records point to the same Agent. Nothing was imported."
          : "同一位代理人有两条记录，未导入。",
        nextAction:
          reason === "snapshot_agent_alias"
            ? isEn
              ? "Check your game version and run Quick Read again."
              : "请核对游戏版本，重新快读。"
            : isEn
              ? "Back up your account and send diagnostics. Keep both Agent records."
              : "请保留两条记录，备份账户后发送诊断。",
      };
    if (
      reason === "snapshot_instance_invalid" ||
      reason === "unresolved_equipped_disc"
    )
      return {
        problem: isEn
          ? "Disc identifiers or equipment links are incomplete. Nothing was imported."
          : "读取结果里的盘编号或装备对应关系不完整，未导入。",
        nextAction: isEn
          ? "Run Quick Read again and check the disc count before importing."
          : "请重新快读，核对盘数后再导入。",
      };
    if (
      reason === "existing_instance_conflict" ||
      reason === "new_instance_collision"
    )
      return {
        problem: isEn
          ? "A disc ID conflicts with your existing inventory. Nothing was imported."
          : "盘编号与本地仓库记录冲突，未导入。",
        nextAction: isEn
          ? "Check the target account. Keep the original discs and send diagnostics if the account is correct."
          : "请先确认目标账户。账户无误时保留原盘，发送诊断。",
      };
  }
  if (code === "import_identity_conflict")
    return {
      problem: isEn
        ? "Quick Read could not match the read result to individual Drive Discs in your inventory."
        : "读取结果与现有驱动盘的实例对应关系无法确认。",
      nextAction: isEn
        ? "Keep your existing discs and the read result, then send the diagnostics for review."
        : "请保留当前库存与读取结果并发送诊断，不要通过删除旧盘消除冲突。",
    };
  if (code === "import_snapshot_stale")
    return {
      problem: isEn
        ? "The read result predates your saved data. The import stopped."
        : "读取结果早于已保存的数据，导入已停止。",
      nextAction: isEn
        ? "Run a new read. Your existing inventory is unchanged."
        : "请使用新的读取结果，现有库存保持不变。",
    };
  if (code === "import_conservation_failed")
    return {
      problem: isEn
        ? "The account consistency check failed, so the import was rolled back."
        : "导入后的账户守恒检查未通过，事务已回滚。",
      nextAction: isEn
        ? "Keep the read result and send the diagnostics so the import can be checked."
        : "请保留读取结果并发送诊断，以便核对导入事务。",
    };
  if (code === "import_snapshot_update_required")
    return {
      problem: isEn
        ? "Quick Read needs an update to support this result."
        : "读取结果需要资产快读适配更新。",
      nextAction: isEn
        ? "Export the result and review it again after the update. Your account is unchanged."
        : "可先导出待适配结果，更新后重新检查；账户未修改。",
    };
  if (
    code === "import_restore_unavailable" ||
    code === "import_restore_conflict"
  )
    return {
      problem: isEn
        ? "The recovery copy is unavailable or the account changed after import. Recovery stopped."
        : "恢复副本不可用，或导入后已有其他修改，本次恢复已停止。",
      nextAction: isEn
        ? "Keep your inventory and recovery copy. Review the details on this page before retrying."
        : "请保留当前库存与恢复副本，按页面具体提示核对后再操作。",
    };
  if (code === "import_restore_conservation_failed")
    return {
      problem: isEn
        ? "The account consistency check failed during recovery, so the changes were rolled back."
        : "恢复后的账户守恒检查未通过，事务已回滚。",
      nextAction: isEn
        ? "Keep your inventory and recovery copy, then send the diagnostics."
        : "请保留当前库存与恢复副本并发送诊断。",
    };
  if (
    code === "bridge_apphost_missing" ||
    code === "executable_path_unknown" ||
    code === "executable_directory_unknown"
  )
    return explain(
      "未能定位资产快读的启动文件。",
      "使用安装器修复资产快读，随后从本页重新连接。",
      "The Quick Read launcher could not be located.",
      "Repair Quick Read with its installer and reconnect from this page.",
    );
  if (
    code === "capture_failed" ||
    code === "capture_child_failed" ||
    code === "worker_failed"
  )
    return explain(
      "资产快读未完成采集。",
      "先检查工具状态和已有结果。若再次中断，请发送诊断以便定位原因。",
      "Quick Read did not finish collecting game data.",
      "Check the tool status and saved results. Send diagnostics if the read stops again.",
    );
  if (
    code.startsWith("protocol_") ||
    code.startsWith("driver_") ||
    code === "runtime_hash_mismatch" ||
    code === "runtime_identity_mismatch"
  )
    return {
      problem: isEn
        ? "The Quick Read runtime files failed verification."
        : "资产快读运行文件未通过检查。",
      nextAction: isEn
        ? "Keep the diagnostics and report the runtime file issue. You can keep previous results."
        : "请保留诊断并反馈工具运行文件问题，已有读取结果无需删除。",
    };
  if (
    code === "capture_dll_unavailable" ||
    code === "dll_search_restriction_failed"
  )
    return {
      problem: isEn
        ? "Quick Read could not load a required component."
        : "资产快读采集依赖未能加载。",
      nextAction: isEn
        ? "Keep the diagnostics and report the runtime file issue."
        : "请保留诊断并反馈工具运行文件问题。",
    };
  if (code === "capture_open_failed" && evidence?.nativeErrorCode === 2)
    return explain(
      "打开采集通道时，Windows 找不到所需文件或设备（2）。",
      "查看 Windows 保护历史中是否拦截了快读文件，用官网安装包修复资产快读后重试。",
      "Windows could not find a file or device needed to open the capture channel (2).",
      "Check Windows protection history for blocked Quick Read files. Repair Quick Read with the official installer and retry.",
    );
  if (code === "capture_open_failed" && evidence?.nativeErrorCode === 1450)
    return explain(
      "Windows 未能打开采集通道，系统返回资源不可用（1450）。",
      "请关闭闲置程序和其他采集工具后重启快读。若仍失败，可重启电脑或用画面扫描导入驱动盘。",
      "Windows could not open the capture channel. System resources are unavailable (1450).",
      "Close unused apps and other capture tools, then restart Quick Read. If the error persists, restart Windows or use Screen Scan for discs.",
    );
  if (code === "capture_open_failed" || code === "capture_receive_failed")
    return {
      problem:
        code === "capture_open_failed"
          ? isEn
            ? "The local capture channel could not be opened."
            : "未能打开本机采集通道。"
          : isEn
            ? "The local capture channel was interrupted."
            : "本机采集通道中断。",
      nextAction: isEn
        ? "Retry and check for a Windows permission prompt. If the problem persists, send the diagnostics."
        : "可重试并留意本次 Windows 授权提示；仍失败时请发送诊断。",
    };
  if (code === "capture_child_start_failed" || code === "worker_launch_failed")
    return {
      problem: isEn
        ? "The Quick Read process could not start."
        : "资产快读采集进程未能启动。",
      nextAction: isEn
        ? "If it fails again, send the diagnostics. They include the available system error code."
        : "重试仍失败时请发送诊断，已取得的系统错误码会一并保留。",
    };
  if (code.startsWith("output_") || code === "report_serialization_failed")
    return {
      problem: isEn
        ? "Quick Read could not save this result."
        : "本次读取结果未能写入。",
      nextAction: isEn
        ? "Keep the diagnostics and report the issue. You can keep previous results."
        : "请保留诊断并反馈，已有读取结果无需删除。",
    };
  return undefined;
}
