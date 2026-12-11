import { getAppLocale, type AppLocale } from '../i18n/locale'
import contract from '../scanner/scanFeedback.contract.json'

const compatibilityProblems = (isEn: boolean): Record<string, string> => ({
  client_dispatch_version_rejected: isEn
    ? 'The game client configuration version failed validation.'
    : '客户端配置版本未通过检查。',
  client_dispatch_seed_shape_rejected: isEn
    ? 'The client request parameters use an unsupported format.'
    : '客户端请求参数格式未通过检查。',
  client_dispatch_version_and_seed_shape_rejected: isEn
    ? 'Both the client configuration version and the request format failed validation.'
    : '客户端配置版本与请求参数格式均未通过检查。',
  client_dispatch_version_or_seed_shape_rejected: isEn
    ? 'The game client version or configuration failed validation.'
    : '客户端版本或配置未通过检查。',
})

type AssetFailureEvidence = {
  nativeErrorCode?: number
}

/** Choose recovery text only from reviewed codes; never display child output. */
export function assetFailureGuidance(
  code?: string | null,
  evidence?: AssetFailureEvidence | null,
  locale: AppLocale = getAppLocale(),
) {
  const isEn = locale === 'en'
  if (code === 'candidate_validation_issues')
    return {
      problem: isEn ? 'The Quick Read result failed validation.' : '本次读取结果未通过校验。',
      nextAction: isEn
        ? 'Keep the diagnostics and your current inventory. Import requires a verified result.'
        : '请保留诊断和当前库存；不要据此导入未校验结果。',
    }
  if (!code || !contract.assetQuickRead.codes.includes(code)) return undefined
  if (code.startsWith('public_'))
    return {
      problem: isEn
        ? 'Quick Read could not load the public game configuration.'
        : '游戏公共配置未能准备完成。',
      nextAction: isEn
        ? 'Check that the game resource service is reachable, then retry. If it still fails, send the diagnostics.'
        : '确认游戏资源服务可访问后重试；仍失败时请发送诊断。',
    }
  if (code === 'client_directory_rejected')
    return {
      problem: isEn ? 'The game installation path is invalid.' : '游戏安装目录格式不可用。',
      nextAction: isEn
        ? "soda-source-ref:512322785d256916ad276bc028e8ee67"
        : "soda-source-ref:f8fa681d92b02f93232cbf5ec8df1838",
    }
  if (code === 'client_directory_missing')
    return {
      problem: isEn
        ? 'The game installation directory could not be found.'
        : '游戏安装目录不存在。',
      nextAction: isEn
        ? 'Open the game directory from the launcher settings and copy the full path from the address bar.'
        : '请从启动器的游戏设置打开实际目录，再复制地址栏中的完整路径。',
    }
  if (code === 'client_resource_missing')
    return {
      problem: isEn
        ? 'The selected directory is missing game files.'
        : '所选目录不是完整的游戏安装目录。',
      nextAction: isEn
        ? 'Select the directory containing both ZenlessZoneZero.exe and ZenlessZoneZero_Data.'
        : '请选择同时包含 ZenlessZoneZero.exe 和 ZenlessZoneZero_Data 的目录。',
    }
  if (code === 'linked_path_rejected')
    return {
      problem: isEn ? 'The game path contains a directory link.' : '游戏目录包含目录链接。',
      nextAction: isEn
        ? 'Select the physical game directory. Shortcuts, junctions and directory links are unsupported.'
        : '请选择游戏实际所在目录，不要使用快捷方式、junction 或目录链接。',
    }
  const compatibility = compatibilityProblems(isEn)[code]
  if (compatibility)
    return {
      problem: compatibility,
      nextAction: isEn
        ? 'Send the diagnostics to identify the failed check. Game files and account details stay on your device.'
        : '发送诊断可保留本次具体校验分支，无需上传游戏文件或账户。',
    }
  if (code.startsWith('client_resource_') || code.startsWith('client_dispatch_'))
    return {
      problem: isEn
        ? 'A game resource could not be read or failed a compatibility check.'
        : '游戏资源未通过读取或兼容检查。',
      nextAction: isEn
        ? 'Confirm the directory belongs to your current game installation. If the check still fails, send the diagnostics.'
        : '确认所选目录是当前游戏的实际安装目录；仍失败时请发送诊断以便核对兼容性。',
    }
  if (code === 'import_account_changed' || code === 'import_scope_changed')
    return {
      problem: isEn
        ? 'The target account or its data changed after review. The import stopped.'
        : '目标账户或数据在检查后发生变化，本次导入已停止。',
      nextAction: isEn
        ? 'Review the import changes again before confirming.'
        : '请重新检查导入影响，再确认导入。',
    }
  if (code === 'import_identity_conflict')
    return {
      problem: isEn
        ? 'Quick Read could not match the read result to individual Drive Discs in your inventory.'
        : '读取结果与现有驱动盘的实例对应关系无法确认。',
      nextAction: isEn
        ? 'Keep your existing discs and the read result, then send the diagnostics for review.'
        : '请保留当前库存与读取结果并发送诊断，不要通过删除旧盘消除冲突。',
    }
  if (code === 'import_snapshot_stale')
    return {
      problem: isEn
        ? 'The read result predates your saved data. The import stopped.'
        : '读取结果早于已保存的数据，导入已停止。',
      nextAction: isEn
        ? 'Run a new read. Your existing inventory is unchanged.'
        : '请使用新的读取结果，现有库存保持不变。',
    }
  if (code === 'import_conservation_failed')
    return {
      problem: isEn
        ? 'The account consistency check failed, so the import was rolled back.'
        : '导入后的账户守恒检查未通过，事务已回滚。',
      nextAction: isEn
        ? 'Keep the read result and send the diagnostics so the import can be checked.'
        : '请保留读取结果并发送诊断，以便核对导入事务。',
    }
  if (code === 'import_snapshot_update_required')
    return {
      problem: isEn
        ? 'Quick Read needs an update to support this result.'
        : '读取结果需要资产快读适配更新。',
      nextAction: isEn
        ? 'Export the result and review it again after the update. Your account is unchanged.'
        : '可先导出待适配结果，更新后重新检查；账户未修改。',
    }
  if (code === 'import_restore_unavailable' || code === 'import_restore_conflict')
    return {
      problem: isEn
        ? 'The recovery copy is unavailable or the account changed after import. Recovery stopped.'
        : '恢复副本不可用，或导入后已有其他修改，本次恢复已停止。',
      nextAction: isEn
        ? 'Keep your inventory and recovery copy. Review the details on this page before retrying.'
        : '请保留当前库存与恢复副本，按页面具体提示核对后再操作。',
    }
  if (code === 'import_restore_conservation_failed')
    return {
      problem: isEn
        ? 'The account consistency check failed during recovery, so the changes were rolled back.'
        : '恢复后的账户守恒检查未通过，事务已回滚。',
      nextAction: isEn
        ? 'Keep your inventory and recovery copy, then send the diagnostics.'
        : '请保留当前库存与恢复副本并发送诊断。',
    }
  if (code.startsWith('protocol_') || code.startsWith('driver_'))
    return {
      problem: isEn
        ? 'The Quick Read runtime files failed verification.'
        : '资产快读运行文件未通过检查。',
      nextAction: isEn
        ? 'Keep the diagnostics and report the runtime file issue. You can keep previous results.'
        : '请保留诊断并反馈工具运行文件问题，已有读取结果无需删除。',
    }
  if (code === 'capture_dll_unavailable' || code === 'dll_search_restriction_failed')
    return {
      problem: isEn
        ? 'Quick Read could not load a required component.'
        : '资产快读采集依赖未能加载。',
      nextAction: isEn
        ? 'Keep the diagnostics and report the runtime file issue.'
        : '请保留诊断并反馈工具运行文件问题。',
    }
  if (code === 'capture_open_failed' && evidence?.nativeErrorCode === 1450)
    return {
      problem: isEn
        ? 'Windows could not open the capture channel. System resources are unavailable (1450).'
        : 'Windows 未能打开采集通道，系统返回资源不可用（1450）。',
      nextAction: isEn
        ? 'Confirm the Windows permission prompt and close other tools using the network driver. Restart Quick Read and retry. If it fails again, send the diagnostics.'
        : '确认本次管理员授权已完成，关闭其他抓包或网络驱动工具，重启资产快读后重试；仍失败时发送诊断。',
    }
  if (code === 'capture_open_failed' || code === 'capture_receive_failed')
    return {
      problem:
        code === 'capture_open_failed'
          ? isEn
            ? 'The local capture channel could not be opened.'
            : '未能打开本机采集通道。'
          : isEn
            ? 'The local capture channel was interrupted.'
            : '本机采集通道中断。',
      nextAction: isEn
        ? 'Retry and check for a Windows permission prompt. If the problem persists, send the diagnostics.'
        : '可重试并留意本次 Windows 授权提示；仍失败时请发送诊断。',
    }
  if (code === 'capture_child_start_failed' || code === 'worker_launch_failed')
    return {
      problem: isEn ? 'The Quick Read process could not start.' : '资产快读采集进程未能启动。',
      nextAction: isEn
        ? 'If it fails again, send the diagnostics. They include the available system error code.'
        : '重试仍失败时请发送诊断，已取得的系统错误码会一并保留。',
    }
  if (code.startsWith('output_') || code === 'report_serialization_failed')
    return {
      problem: isEn ? 'Quick Read could not save this result.' : '本次读取结果未能写入。',
      nextAction: isEn
        ? 'Keep the diagnostics and report the issue. You can keep previous results.'
        : '请保留诊断并反馈，已有读取结果无需删除。',
    }
  return undefined
}
