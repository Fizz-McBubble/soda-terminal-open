import { ExplanationPopover } from '../components/ExplanationPopover'
import { ToolBlockGuidance } from '../components/ToolBlockGuidance'
import { useI18n } from '../i18n'
import './scanner-guide.css'

export { ToolBlockGuidance }

export function AssetQuickReadGuide() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  return (
    <ExplanationPopover
      label={isEn ? 'Guide' : '资产快读指南'}
      closeLabel={isEn ? 'Close Quick Read Guide' : '关闭资产快读指南'}
      className="scanner-guide asset-quick-read__guide-entry"
      align="end"
      variant="button"
    >
      <dl>
        <div>
          <dt>首次使用</dt>
          <dd>支持 Windows 本机游戏：安装后返回本页连接并填写游戏目录（不确定可点“如何查找”）。</dd>
        </div>
        <div>
          <dt>读取顺序</dt>
          <dd>退出游戏后点“一键读取”并允许权限；看到“已就绪”再启动并登录游戏，等待完成即可。</dd>
        </div>
        <div>
          <dt>读到数据以后</dt>
          <dd>
            核对账户、驱动盘与装备变更后导入；可点“继续上次读取”查看保留结果，导入后可在“导入记录”查看是否仍可恢复。
          </dd>
        </div>
        <div>
          <dt>等待或重试</dt>
          <dd>最长等待 3 分钟，失败按提示重试；云·绝区零请使用画面扫描。</dd>
        </div>
        <div>
          <dt>下载或启动受阻</dt>
          <dd>
            <ToolBlockGuidance tool="asset_quick_read" title="下载、拦截或连接失败怎么处理" />
          </dd>
        </div>
      </dl>
    </ExplanationPopover>
  )
}

export function AssetQuickReadBlockGuide() {
  return (
    <ExplanationPopover
      label="下载或启动受阻"
      title="资产快读下载与启动故障排查"
      closeLabel="关闭排查指南"
      className="scanner-guide asset-quick-read__guide-entry"
      align="end"
    >
      <ToolBlockGuidance tool="asset_quick_read" as="section" />
    </ExplanationPopover>
  )
}

export function AssetQuickReadDirectoryGuide() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  return (
    <ExplanationPopover
      label={isEn ? 'How to find' : '如何查找'}
      title={isEn ? 'Find Game Install Directory' : '查找游戏安装目录'}
      closeLabel={isEn ? 'Close directory guide' : '关闭目录指引'}
      className="scanner-guide asset-quick-read__directory-guide"
      align="end"
    >
      <ol>
        <li>在米哈游启动器的《绝区零》页面，点击“开始游戏”右侧菜单，选择“游戏设置”。</li>
        <li>找到“游戏目录”，点击“打开所在目录”。</li>
        <li>在打开的资源管理器中点击地址栏，复制完整路径。</li>
        <li>回到本页，把路径粘贴进“游戏安装目录”。</li>
      </ol>
      <p>
        目录通常依次为 <code>miHoYo Launcher → games → ZenlessZoneZero Game</code>
        ；以启动器显示的实际位置为准。
      </p>
      <p>
        应选包含 <code>ZenlessZoneZero.exe</code> 和 <code>ZenlessZoneZero_Data</code>{' '}
        的游戏根目录，不要选择 Data 子文件夹或启动器目录。
      </p>
    </ExplanationPopover>
  )
}
