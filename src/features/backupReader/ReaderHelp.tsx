import { useState } from 'react'
import { ArrowUpRight, Copy, FileJson2, Monitor } from 'lucide-react'
import { SodaFoam } from '../../components/SodaFoam'
import { JourneyGuide } from '../../components/JourneyGuide'
import canArt from '../../assets/generated/soda-guide-can.webp'

export function ReaderHelp({ empty, en }: { empty: boolean; en: boolean }) {
  const target = (selector: string) => () =>
    document.querySelector<HTMLElement>('#reader-files ' + selector)
  return (
    <>
      {empty && (
        <div className="br-file-art" aria-hidden="true">
          <img src={canArt} width="192" height="108" alt="" />
          <SodaFoam />
          <div>
            <FileJson2 size={22} />
            <b>{en ? 'Local preview' : '本机预览'}</b>
            <small>{en ? 'Read only' : '不会覆盖账户'}</small>
          </div>
        </div>
      )}
      <div className="br-help-heading">
        <h2>{en ? 'Account & backup' : '账户与备份'}</h2>
        <JourneyGuide
          label={en ? 'Quick tour' : '新手导览'}
          steps={[
            {
              target: target('.br-file-button'),
              label: en ? 'Bring a backup from your PC' : '把电脑上的备份带过来',
              description: en
                ? 'On your PC, export a backup under My Assets → Account & backup. Save that JSON on this device and open it here. A scan result alone won’t work.'
                : '在电脑版「我的资产 → 账户与备份」导出备份文件，传到手机后在这里选择。扫描结果和快读文件需要先在电脑导入。',
            },
            {
              target: target('.br-file-button'),
              label: en ? 'Preview first' : '先查看，再决定是否保存',
              description: en
                ? 'Browse Agents, equipment and plans without changing any accounts. To keep the preview, open Account & backup and save a local copy.'
                : '预览里可以查代理人、装备和方案。想留在手机上，再从「账户与备份」保存为本机副本。原账户会保留。',
              action: en ? 'Go to file picker' : '去选文件',
            },
          ]}
        />
      </div>
    </>
  )
}

export function ReaderTransfer({ en }: { en: boolean }) {
  const [result, setResult] = useState<'copied' | 'manual'>()
  const url = 'https://sodaterminal.com/system/scanner' + (en ? '?lang=en' : '')
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setResult('copied')
    } catch {
      setResult('manual')
    }
  }
  return (
    <details className="br-transfer">
      <summary>
        <Monitor size={18} aria-hidden="true" />
        {en ? 'Get the Windows tools' : '去电脑下载扫描和快读工具'}
        <ArrowUpRight size={16} aria-hidden="true" />
      </summary>
      <p>
        {en
          ? 'Open this page on the Windows PC running your game. Use Quick Read or Screen Scan there, then export a backup.'
          : '在装有游戏的 Windows 电脑上打开这个地址。完成资产快读或画面扫描后，从「我的资产 → 账户与备份」导出备份。'}
      </p>
      <button type="button" onClick={() => void copy()}>
        <Copy size={16} aria-hidden="true" />
        {en ? 'Copy PC link' : '复制电脑端网址'}
      </button>
      <span role="status">
        {result === 'copied'
          ? en
            ? 'Copied'
            : '已复制'
          : result === 'manual'
            ? en
              ? 'Select the link below to copy it.'
              : '长按下方网址复制。'
            : ''}
      </span>
      <code>{url}</code>
    </details>
  )
}
