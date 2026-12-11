import { useI18n, type MessageKey } from '../i18n'
import { ExplanationPopover } from './ExplanationPopover'
import './TestingBadge.css'

const testingScopes: Record<
  'box' | 'discs' | 'quickRead',
  {
    labelKey: MessageKey
    ariaKey: MessageKey
    titleKey: MessageKey
    tone: 'help' | 'test'
    scopeKey: MessageKey
    usageKey: MessageKey
  }
> = {
  box: {
    labelKey: 'testingBadge.box.label',
    ariaKey: 'testingBadge.box.aria',
    titleKey: 'testingBadge.box.title',
    tone: 'help',
    scopeKey: 'testingBadge.box.scope',
    usageKey: 'testingBadge.box.usage',
  },
  discs: {
    labelKey: 'testingBadge.discs.label',
    ariaKey: 'testingBadge.discs.aria',
    titleKey: 'testingBadge.discs.title',
    tone: 'help',
    scopeKey: 'testingBadge.discs.scope',
    usageKey: 'testingBadge.discs.usage',
  },
  quickRead: {
    labelKey: 'testingBadge.quickRead.label',
    ariaKey: 'testingBadge.quickRead.aria',
    titleKey: 'testingBadge.quickRead.title',
    tone: 'test',
    scopeKey: 'testingBadge.quickRead.scope',
    usageKey: 'testingBadge.quickRead.usage',
  },
}

export function TestingBadge({ scope }: { scope: keyof typeof testingScopes }) {
  const { t } = useI18n()
  const content = testingScopes[scope]
  return (
    <ExplanationPopover
      label={t(content.labelKey)}
      triggerAriaLabel={t(content.ariaKey)}
      title={t(content.titleKey)}
      className={`testing-badge testing-badge--${content.tone}`}
      showIndicator={false}
    >
      <p>{t(content.scopeKey)}</p>
      <p>{t(content.usageKey)}</p>
    </ExplanationPopover>
  )
}
