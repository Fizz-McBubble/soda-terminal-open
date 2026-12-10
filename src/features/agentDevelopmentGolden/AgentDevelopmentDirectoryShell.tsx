import type { ComponentProps } from 'react'
import { AgentDevelopmentOverview } from './AgentDevelopmentOverview'
import './styles.css'

/** Directory route entry; loading it does not load the workbench or comparison views. */
export function AgentDevelopmentDirectoryShell(
  props: ComponentProps<typeof AgentDevelopmentOverview>,
) {
  return (
    <div className="ad-golden" data-development-view="overview">
      <AgentDevelopmentOverview {...props} />
    </div>
  )
}
