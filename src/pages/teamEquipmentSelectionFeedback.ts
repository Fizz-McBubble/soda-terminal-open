import { getAppLocale } from '../i18n/locale'
export function discFitUnavailableMessage() {
  return getAppLocale() === 'en'
    ? 'Cannot fill all 18 slots. Previous loadout kept.'
    : '按当前条件配不齐 18 张盘，已保留原方案。'
}
export function teamEquipmentSelectionErrorMessage(error: unknown) {
  if (error instanceof Error && error.message === 'disc_fit_unavailable')
    return discFitUnavailableMessage()
  const english = getAppLocale() === 'en'
  if (error instanceof Error && error.message === '这只邦布暂不能用于当前队伍，请重新选择。')
    return english
      ? 'This Bangboo or star level does not meet the team requirements. Your previous loadout is unchanged.'
      : '所选邦布或星级不满足队伍条件，已保留原方案。'
  return english
    ? 'Could not apply the changes. Your previous loadout is unchanged. Try again.'
    : '这次调整未生效，已保留原配装。请重试。'
}
