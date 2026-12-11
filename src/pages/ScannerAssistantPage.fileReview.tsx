export function ScannerFileReview({
  isEn,
  filePending,
  canHandOff,
  fileName,
  messageRole,
  message,
  targetReady,
  scannerBusy,
  onReview,
  onClose,
}: {
  isEn: boolean
  filePending: boolean
  canHandOff: boolean
  fileName: string | undefined
  messageRole: 'alert' | 'status'
  message: string
  targetReady: boolean
  scannerBusy: boolean
  onReview: () => void
  onClose: () => void
}) {
  return (
    <section
      className="scanner-workbench__file-check"
      aria-label={isEn ? 'Scan result file review' : '扫描结果文件检查'}
    >
      <h2>
        {filePending
          ? isEn
            ? 'Checking local file'
            : '正在识别本机文件'
          : canHandOff
            ? isEn
              ? 'Scan result file is ready'
              : '扫描结果文件已就绪'
            : isEn
              ? 'Review local file'
              : '检查本机文件'}
      </h2>
      {fileName !== undefined && <p>{fileName}</p>}
      <p role={messageRole}>{message}</p>
      {fileName !== undefined && (
        <button
          className="button button--primary"
          type="button"
          disabled={!targetReady || scannerBusy}
          onClick={onReview}
        >
          {isEn ? 'Review and import' : '继续检查并导入'}
        </button>
      )}
      <button
        className="button button--quiet"
        type="button"
        disabled={scannerBusy}
        onClick={onClose}
      >
        {isEn ? 'Close file review' : '关闭文件检查'}
      </button>
    </section>
  )
}
