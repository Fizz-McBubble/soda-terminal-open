/** Remove collection coordinates from player copy while retaining the observed facts. */
export function retentionPlayerText(value: string) {
  if (value === 'Puffer Electro 4 件（需琉音前提）') return '与琉音同队时可用河豚电音四件套'
  if (value === '队内已有 King of the Summit 时使用 Swing Jazz 4 件')
    return '队友已带山大王四件套时，可改用摇摆爵士四件套'
  return value
    .replace(/\b\d{5,}:text:\d+(?:-\d+)?\s*[；;]?\s*/giu, '')
    .replace(/\btext:\d+\s*/giu, '')
    .replace(/\bUTF-?16\s*\[\d+\s*:\s*\d+[)\]]\s*/giu, '')
    .replace(/\b(?:spanSha256|bodyHash|contentHash|sha256)\s*[:=]\s*[a-f0-9]{16,}\s*/giu, '')
    .replace(/(^|[；;])\s*0\d{3}(?=[\u3400-\u9fff])/gu, '$1')
    .replace(/(?:^|[；;])\s*(?=[；;])/gu, '')
    .replace(/^[；;\s]+/u, '')
    .trim()
}
