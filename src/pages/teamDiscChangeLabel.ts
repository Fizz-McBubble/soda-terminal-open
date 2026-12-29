import type { useI18n } from '../i18n'

export function teamDiscChangeLabel(
  slots: readonly number[],
  { t, locale }: Pick<ReturnType<typeof useI18n>, 't' | 'locale'>,
) {
  if (slots.length === 6 && slots.every((slot, i) => slot === i + 1))
    return t('teamExec.changeAllDiscs')
  return t(slots.length === 1 ? 'teamExec.changedSlot' : 'teamExec.changedSlots', {
    slots: slots.join(locale === 'en' ? ', ' : '、'),
  })
}
