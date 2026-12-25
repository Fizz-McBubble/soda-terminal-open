import type { AccountAndHelpMessageKey } from './messages.accountAndHelp'

export const accountAndHelpMessagesEn: Record<AccountAndHelpMessageKey, string> = {
  'account.error.fileTooLarge': 'Choose a JSON file up to 32 MiB.',
  'account.error.inspectBackup': 'Unable to inspect this backup file.',
  'account.error.invalidBackupJson':
    'This file is not valid JSON. Export a new complete backup and choose it again.',
  'account.restore.refreshFailed':
    'Backup restored. Current account data could not be refreshed. Try loading it again.',
  'account.restore.refreshComplete': 'Backup restored and current account data refreshed.',
  'account.restore.refreshAccountChanged':
    'Backup restored. The active account changed. Re-run the analysis in that account.',
  'account.restore.refreshPending': 'Backup restored. Loading current account data…',
  'account.restore.refreshIdentityChanged':
    'The account identity changed. Choose the backup again and check the restore target. Local account data has not changed.',
  'account.restore.roster': 'Agents, W-Engines and Bangboo',
  'account.restore.noRoster': 'No roster data',
  'account.restore.replaceTargetNotice': 'Confirming will replace all data for this local account.',
  'account.restore.scopeDetails':
    '{roster} · Drive Discs: {driveDiscs} · Appraisals: {discEvaluations} · Scan batches: {scanBatches} · Scan entries: {scanItems} · Build results: {optimizationResults} · Saved plans: {planningDrafts} · Preferences: {preferences}',
  'account.error.renameEmpty': 'Account name cannot be empty.',
  'account.error.renameFailed': 'Unable to rename the account. Please try again.',
  'account.error.switchFailed': 'Unable to switch the active account.',
  'account.error.exportFailed': 'Unable to export a backup for the current account.',
  'account.error.restoreStale': 'This restore session expired. Please choose the backup again.',
  'account.error.restoreFailed': 'Unable to restore this backup.',
  'account.error.deleteRetry': 'Delete failed. Please try again.',
  'account.error.deleteUnchanged': 'Delete failed. Your account data remains unchanged.',

  'account.header.kicker': 'Active Account',
  'account.header.sourceLabel': 'Data Source',
  'account.header.sourceLocal': 'Local Account',
  'account.header.noAccountHint':
    'Create a local account first to record Agents. You can still browse W-Engine and Bangboo catalogs.',

  'account.sidebar.aria': 'Local accounts',
  'account.switcher.title': 'Switch Active Account',
  'account.switcher.label': 'Active account',
  'account.management.title': 'Account Management',
  'account.management.create': 'New Account',
  'account.management.listAria': 'Local account list',
  'account.management.currentBadge': 'Active',
  'account.management.localBadge': 'Local Account',
  'account.management.rename': 'Rename',
  'account.management.delete': 'Delete',
  'account.management.empty': 'No local accounts yet.',

  'account.range.title': 'Account Summary',
  'account.range.ownedAgents': 'Owned Agents',
  'account.range.ownedAgentsCount': '{count}',
  'account.range.recordedDiscs': 'Recorded Drive Discs',
  'account.range.recordedDiscsCount': '{count}',

  'account.backup.kicker': 'Create Backup',
  'account.backup.title': 'Export Current Data',
  'account.backup.desc':
    'Export your Agents, Drive Discs, appraisals, and saved plans in one file. You will review the account before restoring.',
  'account.backup.exporting': 'Preparing backup…',
  'account.backup.export': 'Export Backup File',
  'account.backup.success': 'Backup exported. Check your browser downloads.',

  'account.restore.dropAria': 'Choose or drop a JSON file',
  'account.restore.kicker': 'Restore Data',
  'account.restore.title': 'Import JSON or restore a backup',
  'account.restore.dialogKicker': 'Confirm Restore',
  'account.restore.dialogTitle': 'Restore account from this backup?',
  'account.restore.restoring': 'Restoring…',
  'account.restore.confirmIndependent': 'Restore as Separate Account',
  'account.restore.confirmReplace': 'Restore This Backup',
  'account.restore.sameNameNotice':
    'This backup shares a name with an existing account but has a different ID. It will be restored as a separate account without merging or overwriting.',
  'account.restore.newSummary':
    'Create a local account named “{accountName}” from the backup made on {exportedAt}. Existing accounts stay unchanged.',
  'account.restore.existingSummary':
    'The backup of “{accountName}” from {exportedAt} will replace all data in the account below. A recovery copy will be saved under Account & Backup first. Other accounts stay unchanged.',
  'account.restore.replaceSummary':
    'This will restore data for "{accountName}" exported on {exportedAt}. If this account already exists locally, its data will be replaced while other accounts stay untouched. A full pre-restore recovery copy is saved automatically.',
  'account.restore.archivedNotice':
    'This account stays archived and will not become the active account.',
  'account.restore.displayNameLabel': 'Local display name after restore',
  'account.restore.targetAccount': 'Target Account',
  'account.restore.file': 'File',
  'account.restore.scope': 'Backup Scope',

  'account.acceptance.kicker': 'Acceptance',
  'account.acceptance.title': 'Restore Isolated Acceptance Account',
  'account.acceptance.desc':
    'Rebuilds an isolated test account with 57 Agents, current W-Engines, 41 Bangboos, and 400 test Drive Discs without touching other accounts or saved plans.',
  'account.acceptance.button': 'Restore N2 Acceptance Account',

  'account.rename.title': 'Rename Account',
  'account.rename.guidance':
    'Changes only the local display name; account ID and saved data stay unchanged.',
  'account.rename.nameLabel': 'Account Name',
  'account.rename.saving': 'Saving…',

  'account.delete.kicker': 'Permanent Delete',
  'account.delete.title': 'Delete "{name}"?',
  'account.delete.consequence':
    'All Agents, W-Engines, Bangboos, Drive Discs, scan history, preferences, and saved plans in this account will be permanently deleted.',
  'account.delete.recovery':
    'This cannot be undone in-app; only a previously exported backup file can restore it.',
  'account.delete.deleting': 'Deleting…',
  'account.delete.confirm': 'Permanently Delete Account',

  'help.title': 'Help & Privacy',
  'help.subtitle':
    'Your data stays in this browser; scanning carries account risk; feedback and diagnostics are sent only when you choose.',
  'help.topicsAria': 'Help topics',
  'help.topic.data': 'Data & Backups',
  'help.topic.methodology': 'Scoring & Methodology',
  'help.topic.scanner': 'Scanning & Risk',
  'help.topic.contact': 'Issues & Feedback',
  'help.backHome': 'Back to Home',

  'help.data.heading': 'Data Storage & Backups',
  'help.data.eyebrow': 'Recommended First',
  'help.data.cardTitle': 'Export a backup before switching browsers or URLs',
  'help.data.cardDesc':
    'Before clearing site data or changing browsers, export and keep a backup file. Restoring always asks for file selection and confirmation.',
  'help.data.openAccount': 'My Assets · Account',
  'help.data.restoreBackup': 'Restore Backup',
  'help.data.storageLabel': 'Storage',
  'help.data.onlineCalcLabel': 'Online Calculation',
  'help.data.localCalcLabel': 'Local Calculation',
  'help.data.retentionLabel': 'Server Retention',
  'help.data.entryUrlLabel': 'Site Origin',
  'help.data.entryUrlPrefix': 'Current origin: ',
  'help.data.entryUrlSuffix':
    '. Browsers isolate local storage by origin, so switching URLs does not auto-migrate data; if your old URL still opens, export a backup there first.',
  'help.data.inlineWarning':
    'If an old URL can no longer be reached, keep the original browser site data intact so recovery stays possible.',

  'help.usage.desc':
    'Anonymous usage metrics are sent to Cloudflare (page category, operation outcome, and duration only — never account data, inventory, or plans).',
  'help.usage.allow': 'Allow anonymous usage statistics',
  'help.usage.privacyBlocked': 'Respecting your browser Do Not Track / privacy setting.',
  'help.shellRefresh.title': 'Refresh Cached App Files',
  'help.shellRefresh.desc':
    'If the app stays on an older build or cached assets fail to load, clear the offline cache and reload (never deletes local accounts, Drive Discs, or saved plans).',
  'help.shellRefresh.action': 'Clear Cache & Reload',
  'help.shellRefresh.working': 'Refreshing…',
  'help.shellRefresh.failed': 'Could not clear the offline cache. Please reload the page manually.',

  'help.methodology.heading': 'Scoring & Methodology',
  'help.methodology.cardsAria': 'Three evaluation scopes',
  'help.methodology.teamTierTitle': 'Team Reference Tier (S+ – C)',
  'help.methodology.teamTierDesc':
    'Compares team archetypes under a standardized endgame baseline and verified mechanic rules. It guides roster direction rather than predicting your current unbuilt damage.',
  'help.methodology.loadoutScoreTitle': 'Personal Loadout Score & Diff',
  'help.methodology.loadoutScoreDesc':
    'Locks the same Agent, W-Engine, and build route to compare relative gains across 6-disc or 18-disc combinations from your real local inventory.',
  'help.methodology.discRetentionTitle': 'Disc Retention & Cleanup Candidates',
  'help.methodology.discRetentionDesc':
    'Evaluates each S-Rank disc against all Agents, set synergies, substat expectations, and active/saved-plan locks. Cleanup items stay advisory candidates only and are never deleted automatically.',
  'help.methodology.noSingleScoreLabel': 'Why no single combined score',
  'help.methodology.noSingleScoreDesc':
    'Mechanic validity, theoretical ceiling, current-account fit, and future disc potential answer different questions—keeping them separate prevents misleading build or salvage calls.',
  'help.methodology.boundaryLabel': 'Exact vs. directional scope',
  'help.methodology.boundaryDesc':
    'Same-condition comparisons are shown only when prerequisites are complete; incomplete rotations or assumptions are clearly marked directional. All account calculations run offline in your browser.',

  'help.scanner.heading': 'Scanning & Risk',
  'help.scanner.riskEyebrow': 'Account Risk',
  'help.scanner.riskTitle': 'Both capture methods use unofficial tools',
  'help.scanner.riskDesc':
    'Using unofficial tools carries account penalty risk and has no official written authorization.',
  'help.scanner.methodsAria': 'Capture methods',
  'help.scanner.screenScanTitle': 'Screen Scan',
  'help.scanner.screenScanDesc':
    'Scan S-Rank Discs without signing in again. Works with the local Windows game or the official Windows cloud client. Browser cloud gaming is unsupported.',
  'help.scanner.quickReadTitle': 'Asset Quick Read',
  'help.scanner.quickReadDesc':
    'Read Agent builds, equipped gear and Disc inventory when signing in to a local CN or Global Windows client.',
  'help.scanner.importTitle': 'Review results before confirming import',
  'help.scanner.importDesc':
    'Select the target Soda account and verify counts before confirming. To roll back, open Import History to undo the last import.',
  'help.scanner.recentAria': 'Recent diagnostics',
  'help.scanner.recentTitle': 'Recent Records',
  'help.scanner.recentNote': 'Destination: Cloudflare; sanitized diagnostics retained for 30 days.',

  'help.toolBlock.officialDownload': 'Current official download for {tool} {version}',
  'help.toolBlock.downloadUnavailable': '{tool} {version} is not available to download yet',
  'help.toolBlock.browserWarningTitle':
    'Chrome uncommon download or SmartScreen unrecognized app warning.',
  'help.toolBlock.browserWarningBody':
    'Check the download source, filename, and version. Browser and SmartScreen warnings differ from a security software detection. A warning alone cannot establish that a file is safe. If you are unsure, keep a screenshot and ask for a review through issue feedback.',
  'help.toolBlock.securityDetectionTitle': 'Security software detection or quarantine.',
  'help.toolBlock.securityDetectionBody':
    'Check Protection History in Windows Security or your security software logs for the detection name and blocked file. Report the security software, detection name, and tool version. Leave the file in quarantine and keep protection enabled. Avoid excluding the entire folder.',
  'help.toolBlock.installOrLaunchTitle': 'Installation or launch failed.',
  'help.toolBlock.installOrLaunchBody':
    'Check the failing stage in the installer details. If file verification or extraction failed, download the official installer again. For access denied errors, check folder permissions and whether another program is using the folder or file. Copy or download diagnostics from the installer feedback page. A launch failure alone does not identify an antivirus block.',
  'help.toolBlock.connectionTitle': 'The tool is running but the website cannot connect.',
  'help.toolBlock.connectionBody':
    'Return to Prepare, confirm the tool is still running, and check the connection status and diagnostics. If you use a proxy, check whether local addresses are routed through it. A connection failure alone does not indicate quarantine. Report the diagnostics before reinstalling again or removing saved results.',

  'help.contact.heading': 'Issues & Feedback',
  'help.contact.eyebrow': 'Public Feedback',
  'help.contact.title': 'Describe what happened, what you did, and what you expected',
  'help.contact.desc':
    'GitHub Issues are public — review before posting and never upload account backups, game UIDs, or scan screenshots.',
  'help.contact.button': 'Report Issue / Feedback',

  'help.diag.summary': 'Brief Diagnostics',
  'help.diag.guidance':
    'Includes version, selected stage, and retry tips only. Never reads account data or sends automatically.',
  'help.diag.stageLabel': 'Issue Stage',
  'help.diag.copying': 'Copying…',
  'help.diag.copy': 'Copy Diagnostics',
  'help.diag.copied': 'Copied. Please review before pasting into your feedback report.',
  'help.diag.copyFailed': 'Copy failed. Please select and copy the text below manually.',
  'help.diag.contentAria': 'Brief diagnostic text',
  'help.diag.stage.startup': 'Page Startup',
  'help.diag.stage.localCalc': 'Local Calculation',
  'help.diag.stage.onlineCalc': 'Online Calculation',
  'help.diag.stage.image': 'Image Loading',
  'help.diag.stage.scanner': 'Local Scanner Connection',
  'help.diag.stage.backup': 'Backup Import / Export',
  'help.diag.hint.startup':
    'Reload the page while keeping browser site data intact so your local accounts are preserved.',
  'help.diag.hint.localCalc':
    'Use the retry or rematch button in the results panel; keep any unsaved edits first.',
  'help.diag.hint.onlineCalc':
    'Check your network connection and click Retry; your account and saved plans stay saved locally.',
  'help.diag.hint.image':
    'Open "Manage" under Catalog Images on Home to inspect cache status and fetch missing images.',
  'help.diag.hint.scanner':
    'Start Screen Scan first, allow local connection permission, then click Reconnect.',
  'help.diag.hint.backup':
    'Check your browser downloads for exports; if restore fails, keep the original file and select it again.',
  'help.diag.line.version': 'Soda Terminal Version: {releaseId}',
  'help.diag.line.gameVersion': 'Game Data Version: {version}{errorSuffix}',
  'help.diag.line.gameVersionError': ' (load failed)',
  'help.diag.line.scanToolVersion': 'Last Screen Scan {label} Version: {version}',
  'help.diag.line.assetBridge': 'Last Asset Quick Read Bridge Version: {version}',
  'help.diag.line.assetProtocol': 'Last Asset Quick Read Protocol Version: {version}',
  'help.diag.line.stage': 'Issue Stage: {stage}',
  'help.diag.line.retryHint': 'Retry Tip: {hint}',
  'help.diag.tool.installer': 'Installer',
  'help.diag.tool.helper': 'Helper',
  'help.diag.tool.scanner': 'Scanner Core',
  'help.diag.tool.protocol': 'Protocol',

  'help.footer.fanProject':
    'Fan-made project, unaffiliated with Zenless Zone Zero or HoYoverse. Maintained by Fizz-McBubble · ',
  'help.footer.thirdParty': 'Third-Party Notices',
  'help.footer.free': 'All features are free; voluntary support is available on Home.',

  'consent.dialogAria': 'Online calculation notice',
  'consent.title': 'First-Time Online Calculation',
  'consent.privacyLink': 'View Data & Privacy Details',
  'consent.decline': 'Not Now, Back to Home',
  'consent.allow': 'Understand & Start Online Calculation',

  'ui.jsonPicker.inputLabel': 'Choose local file (JSON)',
  'ui.jsonPicker.titleChecking': 'Checking file — you can select another JSON file',
  'ui.jsonPicker.zod': 'ZOD supported',
  'ui.jsonPicker.titleIdle':
    'Choose a Soda backup, Screen Scan, Quick Read or Zenless Optimizer (ZOD) JSON export. Files are checked locally before you confirm.',
  'ui.jsonPicker.checking': 'Checking…',
  'ui.jsonPicker.choose': 'Choose or Drop JSON',
  'ui.jsonDrop.singleFileOnly': 'Please drop one JSON file at a time.',
  'ui.jsonDrop.jsonOnly':
    'Please choose a JSON file; dropped files are inspected before writing to your account.',

  'ui.back.default': 'Back',
  'ui.popover.closeDefault': 'Close details',
  'ui.notFound.title': 'Page Not Found',
  'ui.notFound.desc':
    'This link is invalid. Check the URL, return to Home, or jump directly to Scan & Import.',
  'ui.notFound.backHome': 'Back to Home',
  'ui.notFound.openScanner': 'Scan & Import',
  'ui.entry.reload': 'Reload',
  'ui.entry.backHome': 'Back to Home',
  'ui.entry.repairError':
    'Recovery did not finish. Please retry — this never clears your accounts, Drive Discs, or saved plans.',
  'ui.entry.dbErrorTitle': 'Unable to open local archive safely',
  'ui.entry.dbErrorDesc':
    'Reload the page. If the issue persists, keep your browser site data intact (do not clear or reset) and retry or contact support.',
  'ui.entry.retryDb': 'Retry Opening Archive',
  'ui.entry.dataErrorTitle': 'Unable to load game data safely',
  'ui.entry.dataErrorDesc': 'Please reload the page and try again.',
  'ui.entry.repairingData': 'Restoring bundled data…',
  'ui.entry.repairData': 'Restore Bundled v{version} Data',
  'ui.entry.readingLocal': 'Reading local data',
  'ui.entry.openingPage': 'Opening page',
  'ui.entry.routeErrorTitle': 'Unable to open this page right now',
  'ui.entry.routeErrorDesc': 'Please reload the page or return to Home and try again.',
  'ui.visual.loading': 'Loading image',
  'ui.visual.error': 'Image failed',
  'ui.visual.cacheMissing': 'Not cached',
  'ui.visual.sourceMissing': 'No image',
  'ui.visual.ariaLabel': '{name}, {status}',
  'ui.visual.alt': '{name} catalog image',
  'ui.invalidPlan.savedTitle': 'Saved plan unavailable',
  'ui.invalidPlan.targetTitle': 'Select a loadout target first',
  'ui.invalidPlan.savedDesc':
    'Return to Loadouts and choose an available saved plan in the current account.',
  'ui.invalidPlan.targetDesc':
    'This link is missing a valid owned {label}. Your current account scope is preserved.',
  'ui.invalidPlan.backSaved': 'Back to Loadouts',
  'ui.invalidPlan.backTarget': 'Back to {label} Selection',
}
