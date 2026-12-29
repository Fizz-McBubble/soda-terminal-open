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

export function clientCompatibilityGuidance(code: string, isEn: boolean) {
  const compatibility = compatibilityProblems(isEn)[code]
  if (compatibility)
    return {
      problem: compatibility,
      nextAction: isEn
        ? 'Keep your game files and account details on your device.'
        : '无需上传游戏文件或账户。',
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
