import { render, screen } from '@testing-library/react'
import { expect } from 'vitest'
import { targetAccountId, bridge } from './assetQuickReadControllerTestFixture'
import { AssetQuickReadController } from './AssetQuickReadController'
export function mount(client = bridge()) {
  render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      targetAccountName="合成账户"
    />,
  )
  return client
}
export function expectVisibleMainError(problem: string) {
  const mainStatus = document.querySelector('.asset-quick-read__status')
  expect(mainStatus).not.toBeNull()
  expect(mainStatus).toBeVisible()
  expect(mainStatus).toHaveAttribute('role', 'status')
  expect(mainStatus).toHaveAttribute('aria-live', 'polite')
  expect(mainStatus).toHaveTextContent(problem)
}
export function diagnosticRegion() {
  return screen.getByRole('region', { name: '资产快读诊断' })
}
