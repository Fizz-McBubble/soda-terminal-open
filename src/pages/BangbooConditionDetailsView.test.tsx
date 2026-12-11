import { afterEach, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { BangbooConditionDetailsView } from './BangbooConditionDetailsView'
import { describeBangbooConditions } from '../decision/bangbooConditionPresentation'
import { resetAppLocaleForTest, setAppLocale } from '../i18n'

afterEach(() => resetAppLocaleForTest())

it('shows both version 3.4 skill effects and exact star values in English', () => {
  const condition = describeBangbooConditions({
    memberIds: ['agent-robin', 'agent-roxy', 'agent-sunbringer'],
    bangbooId: 'bangboo-sleepwalkerboo',
    stars: 2,
  })
  setAppLocale('en', { persist: false })
  const { container } = render(<BangbooConditionDetailsView condition={condition} />)
  expect(
    screen.getByRole('button', { name: 'Skills and activation requirements' }),
  ).toBeInTheDocument()
  expect(container.textContent).toContain('Requires Sunbringer.')
  expect(container.textContent).toContain('Additional Ability · Eternal Banner')
  expect(container.textContent).toContain('Boo-sted Power damage bonus 3%')
  expect(container.textContent).toContain('Bangboo Active Skill damage bonus 37.5%')
  expect(container.textContent).toContain('Active Skill · Lv.7 · Battlefront Vanguard')
  expect(container.textContent).not.toMatch(/\p{Script=Han}/u)

  act(() => setAppLocale('zh-CN', { persist: false }))
  expect(container.textContent).toContain('额外能力 · 不坠旌旗')
  expect(container.textContent).toMatch(/(?:状态伤害提升|指定代理人独立伤害加成) 3%/u)
})

it('preserves the two-star effect values with the restricted public encyclopedia source', () => {
  const full = describeBangbooConditions({
    memberIds: ['agent-robin', 'agent-roxy', 'agent-sunbringer'],
    bangbooId: 'bangboo-sleepwalkerboo',
    stars: 2,
  })
  setAppLocale('en', { persist: false })
  const { container } = render(
    <BangbooConditionDetailsView
      condition={{
        ...full,
        additionalAbility: {
          name: '不坠旌旗',
          description: '挽昼在队时，独立提高挽昼的伤害，并提高梦游布的主动技伤害。',
          effectDescription: '指定代理人独立伤害加成 3%，邦布主动伤害加成 37.5%',
        },
      }}
    />,
  )
  expect(container.textContent).toContain('Additional Ability · Eternal Banner')
  expect(container.textContent).toContain('Boo-sted Power damage bonus 3%')
  expect(container.textContent).toContain('Bangboo Active Skill damage bonus 37.5%')
  expect(container.textContent).not.toMatch(/\p{Script=Han}/u)
})

it('keeps the entire purpose inside the existing disclosure so selecting a longer purpose cannot grow the card', () => {
  const purpose = '1星可激活额外能力；提高邦布自身伤害。部分效果按概率触发。'
  render(
    <BangbooConditionDetailsView
      condition={{
        ...describeBangbooConditions({
          memberIds: ['agent-billy', 'agent-anby', 'agent-nicole'],
          bangbooId: 'bangboo-avocaboo',
          stars: 1,
        }),
        purposeSummary: purpose,
      }}
    />,
  )
  const description = screen.getByText(
    (_, element) =>
      element?.tagName === 'P' && element.textContent === purpose.replace('能力；', '能力：'),
  )
  expect(description.closest('[popover="auto"]')).not.toBeNull()
  expect(screen.getByRole('button', { name: '技能与触发条件' })).toBeInTheDocument()
  expect(
    description.closest('.team-execution__bangboo-conditions')?.querySelector(':scope > p'),
  ).toBeNull()
})

it('shows the team purpose without internal comparison caveats', () => {
  const condition = describeBangbooConditions({
    memberIds: ['agent-lycaon', 'agent-miyabi', 'agent-soukaku'],
    bangbooId: 'bangboo-sharkboo',
    stars: 1,
  })
  render(<BangbooConditionDetailsView condition={condition} />)
  expect(
    screen.queryByText(/同用途按一次主动|未声明的战斗触发|不代表实战总收益/),
  ).not.toBeInTheDocument()
  expect(screen.getByText('触发条件', { selector: 'h4' })).toBeInTheDocument()
})
