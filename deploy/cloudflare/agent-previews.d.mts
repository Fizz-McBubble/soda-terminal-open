export function previewGroup(
  cards: string[],
  fetcher: typeof fetch,
  signal: AbortSignal,
): Promise<Response>
export function validPreviewGroup(cards: string[]): boolean
