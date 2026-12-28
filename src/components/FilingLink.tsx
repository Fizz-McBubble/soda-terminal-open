import filingBadge from '../assets/mps-filing.png'
import './FilingLink.css'

export function FilingLink() {
  return (
    <span className="site-filings" lang="zh-CN" translate="no">
      <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">
        粤ICP备2026216204号
      </a>
      <a
        href="https://beian.mps.gov.cn/#/query/webSearch?code=44011802001800"
        target="_blank"
        rel="noopener noreferrer"
      >
        <img src={filingBadge} width="16" height="17" alt="" />
        粤公网安备44011802001800号
      </a>
    </span>
  )
}
