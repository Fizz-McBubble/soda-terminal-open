const compatibilityProblems = (isEn: boolean): Record<string, string> => ({
  client_dispatch_version_rejected: isEn
    ? 'The game client configuration version failed validation.'
    : '客户端配置版本未通过检查。',
  client_dispatch_seed_shape_rejected: isEn
    ? 'Quick Read cannot recognize the format of the game settings.'
    : '无法识别游戏客户端的配置格式。',
  client_dispatch_version_and_seed_shape_rejected: isEn
    ? 'Quick Read cannot recognize this version or format of the game settings.'
    : '客户端配置版本与格式均未通过检查。',
  client_dispatch_version_or_seed_shape_rejected: isEn
    ? 'The game client version or configuration failed validation.'
    : '客户端版本或配置未通过检查。',
})

export function clientCompatibilityGuidance(code: string, isEn: boolean) {
  const compatibility = compatibilityProblems(isEn)[code]
  if (compatibility)
    return {
      problem: compatibility,
      nextAction: isEn
        ? 'Check for a Quick Read update. You do not need to upload game files or account details.'
        : '请检查资产快读是否有更新，无需上传游戏文件或账户资料。',
    }
  if (code.startsWith('client_resource_') || code.startsWith('client_dispatch_'))
    return {
      problem: isEn
        ? 'A game resource could not be read or failed a compatibility check.'
        : '游戏资源未通过读取或兼容检查。',
      nextAction: isEn
        ? 'Confirm the directory belongs to your current game installation.'
        : '确认所选目录是当前游戏的实际安装目录。',
    }
}
