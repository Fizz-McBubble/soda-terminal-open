import { Activity } from 'lucide-react'
import { useId, useState } from 'react'
import { useI18n } from '../i18n'
import {
  feedbackAvailable,
  setAutomaticFeedback,
  useAutomaticFeedback,
} from '../scanner/automaticFeedback'
import './automatic-feedback.css'

export function AutomaticFeedbackPreference({
  placement = 'privacy',
}: {
  placement?: 'prepare' | 'task' | 'privacy'
}) {
  const { locale } = useI18n()
  const en = locale === 'en'
  const checked = useAutomaticFeedback()
  const details = useId()
  const [error, setError] = useState(false)
  if (!feedbackAvailable()) return null
  const privacy = placement === 'privacy'
  const title = en ? 'Share import failures and marking results' : '自动反馈导入故障和补标结果'
  const hint = checked
    ? privacy
      ? en
        ? 'On for new tasks in this browser. Uncheck to stop automatic reports.'
        : '已为本浏览器开启。取消勾选即可停止自动反馈。'
      : en
        ? 'New scan and read failures and marking results are shared. Turn off here or in Help & Privacy.'
        : '新任务的扫描和快读故障、补标结果会自动反馈，可在这里或「帮助与隐私」关闭。'
    : placement === 'prepare'
      ? en
        ? 'Help us find where scans or reads stall and check marking results. Both tools work without this.'
        : '帮助定位扫描和快读故障，核对补标是否成功。本浏览器只需勾选一次，不勾选也能正常使用。'
      : en
        ? 'Optional in this browser. Applies only to new tasks. Earlier failures stay on this device.'
        : '只对本浏览器之后发起的任务生效，不会补发以前的故障。'
  return (
    <div className="import-feedback-choice" data-placement={placement} data-enabled={checked}>
      <Activity className="import-feedback-choice__symbol" aria-hidden="true" strokeWidth={1.9} />
      <div className="import-feedback-choice__copy" id={details}>
        <strong>{hint}</strong>
        <span>
          {privacy
            ? en
              ? 'Adults only. '
              : '限成年人自愿参与。'
            : en
              ? 'Participation is voluntary. '
              : '自愿参与。'}
          {en
            ? 'Soda uses version, window size, failure step, grid position and marking counts, including successes, to improve imports. No screenshots or account data.'
            : '版本、窗口尺寸、故障步骤、格位及补标结果（含成功）仅供汽水终端改进导入。不含截图和账户资料。'}
          {privacy &&
            (en
              ? ' Cloudflare may process this abroad and retains it for 30 days.'
              : 'Cloudflare 可能在境外处理，保留 30 天。')}
        </span>
      </div>
      <label>
        <input
          type="checkbox"
          checked={checked}
          aria-describedby={details}
          onChange={(event) => setError(!setAutomaticFeedback(event.currentTarget.checked))}
        />
        <span>{title}</span>
      </label>
      {error && (
        <span role="alert">
          {en
            ? 'Setting could not be saved. Auto-reporting is off for this page.'
            : '设置未能保存，本页已暂停自动反馈。'}
        </span>
      )}
    </div>
  )
}
