import { useCallback, useRef, useState, type KeyboardEvent } from 'react'
import type { DiscStatMatch } from '../features/agentDevelopmentGolden/types'
import type {
  TeamExecutionDiscPresentation,
  TeamExecutionPresentation,
} from './teamExecutionPresentation'
import {
  getMatchedAttributeKeysForDisc,
  getStatKeysForAttributeKeyOrLabel,
  matchDiscStats,
} from './teamLoadoutAttributeLinkage'

type Selection = { scope: string; memberId: string; kind: 'disc' | 'attribute'; key: string }

export function useTeamDiscAttributeLinkage(
  view: TeamExecutionPresentation,
  selectedMemberId: string,
  selectMember: (id: string) => void,
) {
  const [selection, setSelection] = useState<Selection | null>(null)
  const scope = view.members
    .map((member) => [member.agentId, ...member.discFacts.map((disc) => disc.id)].join('|'))
    .join(';')
  const member = view.members.find((item) => item.agentId === selectedMemberId) ?? view.members[0]
  const current =
    selection?.scope === scope && selection.memberId === member?.agentId ? selection : null
  const selectedDiscId = current?.kind === 'disc' ? current.key : null
  const selectedAttributeKey = current?.kind === 'attribute' ? current.key : null
  const disc = selectedDiscId && member?.discFacts.find((item) => item.id === selectedDiscId)
  const statKeys = selectedAttributeKey
    ? getStatKeysForAttributeKeyOrLabel(selectedAttributeKey)
    : []

  function handleDiscSelect(disc: TeamExecutionDiscPresentation, owner: string) {
    selectMember(owner)
    setSelection(
      selectedDiscId === disc.id ? null : { scope, memberId: owner, kind: 'disc', key: disc.id },
    )
  }
  function handleAttributeSelect(key: string) {
    if (member)
      setSelection(
        selectedAttributeKey === key
          ? null
          : { scope, memberId: member.agentId, kind: 'attribute', key },
      )
  }
  // Scope matches to the selected member's displayed discs, including the full-team view.
  const discStatMatches = new Map<TeamExecutionDiscPresentation, DiscStatMatch>()
  if (member && statKeys.length) {
    for (const item of member.discFacts) {
      const match = matchDiscStats(item, statKeys)
      if (match) discStatMatches.set(item, match)
    }
  }
  const memberTabRefs = useRef(new Map<string, HTMLButtonElement>())
  const pendingMemberFocus = useRef<string | null>(null)

  const focusPendingMember = useCallback((agentId?: string) => {
    if (!agentId || pendingMemberFocus.current !== agentId) return false
    pendingMemberFocus.current = null
    memberTabRefs.current.get(agentId)?.focus()
    return true
  }, [])

  function memberTabProps(headingId: string, agentId: string) {
    return {
      id: headingId + '-' + agentId,
      type: 'button' as const,
      role: 'tab',
      ref(element: HTMLButtonElement | null) {
        if (element) memberTabRefs.current.set(agentId, element)
        else memberTabRefs.current.delete(agentId)
      },
    }
  }

  function handleMemberTabKey(
    event: KeyboardEvent<HTMLButtonElement>,
    members: readonly { agentId: string }[],
    index: number,
  ) {
    const count = members.length
    if (index < 0 || index >= count) return false
    let next: number
    switch (event.key) {
      case 'Home':
        next = 0
        break
      case 'End':
        next = count - 1
        break
      case 'ArrowRight':
        next = (index + 1) % count
        break
      case 'ArrowLeft':
        next = (index + count - 1) % count
        break
      default:
        return false
    }
    event.preventDefault()
    const target = members[next].agentId
    pendingMemberFocus.current = target
    memberTabRefs.current.get(target)?.focus()
    setSelection(null)
    selectMember(target)
    return true
  }
  return {
    memberTabProps,
    focusPendingMember,
    handleMemberTabKey,
    selectedDiscId,
    selectedAttributeKey,
    matchedAttributeKeys: disc ? getMatchedAttributeKeysForDisc(disc) : undefined,
    handleDiscSelect,
    handleAttributeSelect,
    discStatMatches,
    matchedSlots: Array.from(discStatMatches.keys(), (item) => item.slot).sort((a, b) => a - b),
    handleDeselect: () => setSelection(null),
  }
}
