import { createRef, useState, type ComponentProps } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { resetAppLocaleForTest, setAppLocale } from '../i18n'
import { choosePlayerSelect } from '../testing/choosePlayerSelect'
import { TeamPlanBuildSelector, TeamPlanHeader } from './TeamPlanHeader'
import { PlanEditorSavedTeamHeader } from './PlanEditorSavedTeamHeader'

it('uses the same accepted identity layout for current and saved team pages', () => {
  const backButton = createRef<HTMLButtonElement>()
  const heading = createRef<HTMLHeadingElement>()
  const onBack = vi.fn()
  const navigate = vi.fn()
  const name = '测试队伍'
  const teamRatingLabel = '参考评级 A'
  const view = render(
    <TeamPlanHeader
      team={{
        id: 'isolated-team',
        templateId: 'isolated-template',
        agentIds: [],
        title: name,
        coreAgentId: '',
        familyId: '',
        familyKey: '',
        bangbooId: null,
        scenario: null,
        members: [],
        strengthStatus: 'candidate',
        availability: 'direct',
        execution: null,
      }}
      displayOrder={[]}
      executionPresentation={null}
      headingRef={heading}
      backButtonRef={backButton}
      readOnly={false}
      teamRatingLabel={teamRatingLabel}
      onBack={onBack}
      onReanalyze={vi.fn()}
      onSave={vi.fn()}
    />,
  )
  const acceptedIdentity = view.container.querySelector('.optimizer-plan__team-identity')!.innerHTML
  fireEvent.click(screen.getByRole('button', { name: '返回选择队伍' }))
  expect(onBack).toHaveBeenCalledOnce()
  view.rerender(
    <PlanEditorSavedTeamHeader
      backButton={backButton}
      heading={heading}
      navigate={navigate}
      back="/loadouts/team"
      name={name}
      teamRatingLabel={teamRatingLabel}
      deleteAction={<button type="button">删除方案</button>}
    />,
  )
  expect(view.container.querySelector('.optimizer-plan__team-identity')!.innerHTML).toBe(
    acceptedIdentity,
  )
  expect(backButton.current).toBe(screen.getByRole('button', { name: '返回选择队伍' }))
  expect(heading.current).toBe(screen.getByRole('heading', { level: 1, name }))
  expect(screen.getByText('已保存配装')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '删除方案' })).toBeInTheDocument()
  expect(screen.queryByText('已保存队伍方案 · 原成员、邦布与驱动盘')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '重新搭配' })).not.toBeInTheDocument()
  fireEvent.click(backButton.current!)
  expect(navigate).toHaveBeenCalledWith('/loadouts/team')
})

type SelectorProps = ComponentProps<typeof TeamPlanBuildSelector>
type Trial = SelectorProps['trials'][number]

function buildTrial(label: string, comparison: Trial['comparison']): Trial {
  return {
    option: {
      agentId: 'agent-sunbringer',
      directionId: label,
      label,
      note: undefined,
      preferredForTeam: false,
      canTrial: true,
    },
    fit: {} as Trial['fit'],
    failure: null,
    comparison,
  }
}

afterEach(() => resetAppLocaleForTest())

it('names the compared build and keeps the signed roll difference when changing selection', async () => {
  const better = buildTrial('穿透配装', { winner: 'candidate', difference: null })
  const fewerRolls = buildTrial('攻略配装', { winner: 'base', difference: -2 })
  function Selector() {
    const [selection, setSelection] = useState<SelectorProps['selection']>()
    return (
      <TeamPlanBuildSelector
        buildDirections={[better.option, fewerRolls.option]}
        trials={[better, fewerRolls]}
        best={better}
        selection={selection}
        disabled={false}
        onSelect={setSelection}
      />
    )
  }

  render(<Selector />)
  expect(screen.getByRole('status')).toHaveTextContent('穿透配装 · 同场景参考高于推荐配装')
  const select = screen.getByRole('combobox', { name: '队伍配装方案' })
  await choosePlayerSelect(select, '1')
  expect(screen.getByRole('status')).toHaveTextContent('攻略配装 · 较推荐配装有效词条 -2')
  await choosePlayerSelect(select, '')
  expect(screen.getByRole('status')).toHaveTextContent('穿透配装 · 同场景参考高于推荐配装')
})

it.each([
  [{ winner: 'base', difference: null }, 'Lower scenario benchmark vs. recommended build'],
  [{ winner: 'tie', difference: null }, 'Same scenario benchmark as recommended build'],
  [{ winner: 'tie', difference: 0 }, 'Equal effective rolls vs. recommended build'],
  [{ winner: 'candidate', difference: 3 }, '+3 effective rolls vs. recommended build'],
  [{ winner: 'unknown', difference: null }, null],
] as const)('shows only the supported English comparison for %o', (comparison, text) => {
  setAppLocale('en', { persist: false })
  const trial = buildTrial('穿透配装', comparison)
  render(
    <TeamPlanBuildSelector
      buildDirections={[trial.option]}
      trials={[trial]}
      selection={trial.option}
      disabled={false}
      onSelect={vi.fn()}
    />,
  )
  if (text) {
    expect(screen.getByRole('status')).toHaveTextContent(`Penetration Build · ${text}`)
  } else {
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  }
})
