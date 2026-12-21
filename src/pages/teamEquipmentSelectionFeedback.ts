import { getAppLocale } from '../i18n/locale'
export function discFitUnavailableMessage() {
  return getAppLocale() === 'en'
    ? 'Cannot fill all 18 slots. Previous loadout kept.'
    : '按当前条件配不齐 18 张盘，已保留原方案。'
}
/** Preserve the existing private workspace confirmation feedback. */
export function teamEquipmentSelectionErrorMessage(error: unknown) {
  if (error instanceof Error && error.message === 'disc_fit_unavailable')
    return discFitUnavailableMessage()
  return error instanceof Error && error.message === '这只邦布暂不能用于当前队伍，请重新选择。'
    ? '所选邦布或星级不满足队伍条件，已保留原方案。'
    : '方案参数未应用，请重试。'
}
