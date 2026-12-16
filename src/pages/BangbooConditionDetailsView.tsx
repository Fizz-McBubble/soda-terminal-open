import { ExplanationPopover } from '../components/ExplanationPopover'
import { EffectDescription } from '../components/EffectDescription'
import type { BangbooConditionPresentation } from '../application/publicBangbooConditionPresentation'
import { formatBangbooCardDisplay } from './teamBangbooCardFormat'
import { localizedBangbooDetails } from './teamBangbooEnglishPresentation'
import { useI18n } from '../i18n'

const conditionCopy = {
  'zh-CN': {
    active: '额外能力已激活',
    inactive: '额外能力未激活',
    unknown: '额外能力待确认',
    details: '技能与触发条件',
    purpose: '队伍用途',
    requirements: '触发条件',
    ability: '额外能力',
  },
  en: {
    active: 'Additional Ability active',
    inactive: 'Additional Ability inactive',
    unknown: 'Additional Ability unverified',
    details: 'Skills and activation requirements',
    purpose: 'Team role',
    requirements: 'Activation requirements',
    ability: 'Additional Ability',
  },
}

export function BangbooConditionDetailsView({
  condition,
}: {
  condition: BangbooConditionPresentation
}) {
  const { locale } = useI18n()
  const copy = conditionCopy[locale]
  const purpose = formatBangbooCardDisplay(
    { recommendationReason: condition.purposeSummary },
    locale,
  ).fullReason
  const display = localizedBangbooDetails(condition, locale)
  return (
    <div className="team-execution__bangboo-conditions" aria-live="polite">
      <div className="team-execution__bangboo-status-row">
        <p>
          <strong>{copy[condition.activationStatus]}</strong>
        </p>
        <ExplanationPopover
          label={copy.details}
          align="start"
          className="team-execution__bangboo-details"
        >
          {purpose ? (
            <section>
              <h4>{copy.purpose}</h4>
              <p>
                <EffectDescription text={purpose} />
              </p>
            </section>
          ) : null}
          <section>
            <h4>{copy.requirements}</h4>
            <p>
              <EffectDescription text={display.requirementSummary} />
            </p>
            <p>
              <EffectDescription text={display.progressSummary} />
            </p>
          </section>
          {display.additionalAbility ? (
            <section>
              <h4>
                {copy.ability} · {display.additionalAbility.name}
              </h4>
              {locale === 'en' &&
              display.additionalAbility.description !==
                display.additionalAbility.effectDescription ? (
                <p>
                  <EffectDescription text={display.additionalAbility.description} />
                </p>
              ) : null}
              <p>
                <EffectDescription
                  text={
                    display.additionalAbility.effectDescription ||
                    display.additionalAbility.description
                  }
                />
              </p>
            </section>
          ) : null}
          {display.baseSkills.map((skill) => (
            <section key={skill.kind}>
              <h4>
                {skill.label} · {skill.name}
              </h4>
              <p>
                <EffectDescription text={skill.description} />
              </p>
            </section>
          ))}
        </ExplanationPopover>
      </div>
    </div>
  )
}
