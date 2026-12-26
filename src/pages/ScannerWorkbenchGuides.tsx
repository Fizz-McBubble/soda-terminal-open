import { useEffect, useMemo } from 'react'
import { JourneyGuide } from '../components/JourneyGuide'
import { useI18n } from '../i18n'
import { focusScannerWorkspaceTarget } from './scannerWorkbenchNavigation'

export function ScannerWorkbenchNavigation() {
  const { t } = useI18n()
  useEffect(() => {
    const target = document.getElementById(window.location.hash.slice(1))
    if (target?.closest('.scanner-workbench')) focusScannerWorkspaceTarget(target)
  }, [])
  return (
    <>
      <h1 id="scanner-page-heading" className="scanner-workbench__page-heading">
        {t('scanner.pageHeading')}
      </h1>
    </>
  )
}

export function ScannerMethodGuide({
  hasAccount,
  quickAvailable,
}: {
  hasAccount: boolean
  quickAvailable: boolean
}) {
  const en = useI18n().locale === 'en'
  const steps = useMemo(() => {
    const target = (selector: string) => () => document.querySelector<HTMLElement>(selector)
    const action = en ? 'Show me' : '去这里'
    const quick = {
      target: target('#scanner-quick-read .asset-quick-read__heading'),
      destination: () =>
        document.querySelector<HTMLElement>(
          '#scanner-quick-read button[data-quick-read-action]:enabled',
        ) ??
        document.querySelector<HTMLElement>(
          hasAccount
            ? '#scanner-quick-read .asset-quick-read__input:enabled:not([readonly])'
            : '#scanner-target .scanner-workbench__new-account input:enabled',
        ),
      label: en ? 'Agents and gear' : '一起读代理人和装备',
      description: en
        ? 'Use Asset Quick Read for a local Windows installation. Select your game folder, check the region, then review the result before importing.'
        : 'Windows 本地安装的游戏可用资产快读。选择安装目录，核对区服，读完先看预览再导入。',
      action,
    }
    return [
      ...(!hasAccount
        ? [
            {
              target: target('#scanner-target .scanner-workbench__new-account input'),
              label: en ? 'Name your local account' : '给本地账户起个名字',
              description: en
                ? 'Enter a nickname to keep your imports together in this browser. No game login is needed here.'
                : '填个自己认得的名字，方便以后把数据导进同一份仓库。这一步不用输入游戏账号或密码。',
              action: en ? 'Go to name' : '去填写',
            },
          ]
        : []),
      ...(quickAvailable ? [quick] : []),
      {
        target: target('#scanner-ocr .scanner-workbench__method-heading'),
        destination: target('#scanner-ocr .scanner-web__primary-action:enabled'),
        label: en ? 'S-Rank Discs only' : '只读 S 级驱动盘',
        description: en
          ? 'Use Screen Scan on Windows. Open the in-game Disc inventory and follow the checklist. Add your Agent under Assets afterwards.'
          : '在 Windows 上打开游戏的驱动盘仓库，按画面扫描的准备清单操作。扫完可到「我的资产」补录代理人。',
        action,
      },
      {
        target: target('#scanner-target .soda-json-file-picker'),
        label: en ? 'Already have a file?' : '手上已有文件',
        description: en
          ? 'Select a supported JSON file here. Check the receiving account and counts in the preview before confirming. No Windows tool needed.'
          : '选取支持的 JSON 文件，不用下载工具。在预览里核对接收账户和数量，再决定是否导入。',
        action,
      },
    ]
  }, [en, hasAccount, quickAvailable])
  return <JourneyGuide steps={steps} label={en ? 'Which method?' : '怎么选？'} />
}
