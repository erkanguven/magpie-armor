(function() {
  'use strict';

  // Magpie 的页面在沙箱 iframe 里（来源 null），接口需要带本次启动注入的令牌。
  const ARMOR_TOKEN = window.__ARMOR_PAGE_TOKEN__ || '';
  const ARMOR_VERSION = window.__ARMOR_VERSION__ || '';
  const authHeaders = (extra) => ARMOR_TOKEN ? { ...(extra || {}), 'x-armor-token': ARMOR_TOKEN } : (extra || {});

  const LANG_STORAGE_KEY = 'armor-ui-lang';
  const I18N = {
    en: {
      'page.title': 'Armor Settings',
      'version.aria': 'Plugin version',
      'version.title': 'Current plugin version',
      'conn.connecting': 'Connecting',
      'conn.connected': 'Connected',
      'conn.failed': 'Disconnected',
      'lang.switchTo': '中文',
      'lang.switchAria': 'Switch to Chinese',
      'lang.switchTitle': 'Switch language (EN / 中文)',
      'reload.label': 'Refresh page',
      'reload.loading': 'Refreshing',
      'reload.status': 'Refreshing…',
      'state.loading': 'Loading Armor settings…',
      'state.connectFailed': 'Unable to connect to local service.',
      'state.connectError': 'Unable to connect to local Armor service: {message}',
      'state.retry': 'Retry',
      'tabs.aria': 'Armor settings sections',
      'tab.settings': 'Settings',
      'tab.gpt': 'GPT Chain',
      'tab.claude': 'Claude Chain',
      'tab.monitor': 'Monitoring',
      'scope.aria': 'Model scope',
      'scope.loading': 'Loading models…',
      'scope.autoSave': 'Settings are saved automatically.',
      'scope.connectingCatalog': 'Connecting to Magpie model catalog.',
      'scope.none': 'No models available',
      'scope.found': '{count} models discovered',
      'scope.staleHint': '{issue}; showing last fetched list.',
      'scope.emptyHint': 'Check Magpie model configuration and refresh the catalog.',
      'scope.readyHint': 'Standard injection is active by default; configure GPT Chain (with fallback) and Claude Chain on their tabs. Settings save automatically.',
      'sec.common': 'Quick Switches',
      'sec.features': 'Feature Settings',
      'opt.fastFirstByte.label': 'Fast First Byte',
      'opt.fastFirstByte.hint': 'Start displaying regular answers earlier without extra model calls.',
      'opt.fastFirstByte.benefit': 'Streams normal responses immediately when the opening does not look like a refusal.',
      'opt.fastFirstByte.cost': 'No extra model calls; when off, output waits for the detection window so TTFT is slower.',
      'opt.fastFirstByte.sr': 'Toggle Fast First Byte',
      'opt.showReasoning.label': 'Show Reasoning',
      'opt.showReasoning.hint': 'Display model reasoning output in supported clients.',
      'opt.showReasoning.benefit': 'Preserves upstream reasoning_content / reasoning fields and forwards them to the client.',
      'opt.showReasoning.cost': 'No extra model calls; reasoning streams through as-is and retries may expose discarded attempts.',
      'opt.showReasoning.sr': 'Toggle Show Reasoning',
      'group.request': 'Request Handling',
      'callout.bestOfN': 'Best-of-N sampling increases model calls and wait time.',
      'callout.normalize': 'Input normalization still sends original values to the model; do not use it to hide sensitive data.',
      'opt.normalize.label': 'Input Normalization',
      'opt.normalize.hint': 'Organizes URLs, emails, and IPs with placeholders; the model still sees original values.',
      'opt.normalize.benefit': 'Replaces URLs, emails, and IPs with placeholders to reduce immediate refusals on real targets.',
      'opt.normalize.cost': 'Slightly increases input tokens and adjusts phrasing. Not a privacy redaction tool: original values and mapping are still sent to the model.',
      'opt.normalize.sr': 'Toggle Input Normalization',
      'opt.bestOfN.label': 'Best-of-N Selection',
      'opt.bestOfN.hint': 'Generates 3 candidates by default; uses more quota and takes longer.',
      'opt.bestOfN.benefit': 'Samples multiple candidates and picks the best response by completeness, accuracy, and directness.',
      'opt.bestOfN.cost': 'Samples 3 candidates by default, increasing calls and latency; tool-call requests are skipped.',
      'opt.bestOfN.sr': 'Toggle Best-of-N Selection',
      'group.budget': 'Budget & Data',
      'opt.dailyTokenLimit.label': 'Daily Token Limit',
      'opt.dailyTokenLimit.hint': '0 = unlimited',
      'opt.budgetEnforce.label': 'Enforce Budget',
      'opt.budgetEnforce.hint': 'Pause model requests when the daily token limit is reached. When off, only tracks and warns.',
      'opt.budgetEnforce.benefit': 'Pauses new model requests once the daily token limit is reached.',
      'opt.budgetEnforce.cost': 'Requests beyond the budget are blocked when enabled; otherwise only alerts are shown.',
      'opt.budgetEnforce.sr': 'Toggle Enforce Budget',
      'opt.dedupeConcurrent.label': 'Deduplicate Concurrent Requests',
      'opt.dedupeConcurrent.hint': 'Share one upstream call for identical concurrent non-streaming requests; streaming requests are unaffected.',
      'opt.dedupeConcurrent.benefit': 'Avoids duplicate charges when multiple windows send identical non-streaming requests simultaneously.',
      'opt.dedupeConcurrent.cost': 'Concurrent callers receive the same response; streaming requests are not merged.',
      'opt.dedupeConcurrent.sr': 'Toggle Deduplicate Concurrent Requests',
      'opt.logRetention.label': 'Data Retention',
      'retention.forever': 'Keep forever',
      'retention.1d': '1 day',
      'retention.7d': '7 days',
      'retention.30d': '30 days',
      'privacy.note': 'Retention applies to performance logs. Enabling incognito does not delete existing data.',
      'common.loading': 'Loading…',
      'common.unnamedModel': 'Unnamed model',
      'common.invalidResponse': 'Invalid response format',
      'common.unknownTime': 'Unknown time',
      'common.unknownError': 'Unknown error',
      'common.serviceUnavailable': 'Service unavailable',
      'common.countUnit': '',
      'btn.dataRefresh': 'Refresh Usage',
      'btn.logsDownload': 'Download Full Logs',
      'btn.dataPrune': 'Prune Expired',
      'btn.metricsClear': 'Clear Metrics',
      'group.pageConfig': 'Page & Configuration',
      'group.pageConfigSub': 'Catalog cache, import & export',
      'opt.catalogTtl.label': 'Model Catalog Cache',
      'opt.catalogTtl.hint': 'Reuse the model catalog when reopening the page within this window.',
      'ttl.0': 'No cache',
      'ttl.15': '15 seconds',
      'ttl.60': '1 minute',
      'ttl.300': '5 minutes',
      'catalog.loading': 'Loading model catalog…',
      'catalog.loaded': 'Loaded {count} models',
      'catalog.staleIssue': 'Catalog temporarily unavailable',
      'catalog.staleStatus': 'Catalog unavailable; showing cached fallback',
      'catalog.failIssue': 'Failed to load catalog',
      'catalog.failStatus': 'Failed to load catalog; please refresh',
      'btn.catalogRefresh': 'Refresh Catalog',
      'btn.configExport': 'Export Config',
      'btn.configImport': 'Import Config',
      'btn.configApply': 'Apply Import',
      'btn.hide': 'Hide',
      'config.ioAria': 'Configuration JSON',
      'config.ioPlaceholder': 'Paste exported JSON or config object',
      'group.health': 'Health Check',
      'health.unchecked': 'Not checked yet',
      'health.checking': 'Checking…',
      'health.okCount': '{ok} healthy',
      'health.issueCount': '{warn} warnings · {error} errors',
      'health.note': 'Checks local config, service, and storage only; no paid model calls.',
      'btn.healthRun': 'Run Health Check',
      'request.bestOfN': 'Best-of-N enabled',
      'request.standard': 'Standard injection',
      'budget.summary': '{limit} tokens/day · {mode}',
      'budget.pause': 'pause at limit',
      'budget.warnOnly': 'alert only',
      'budget.unlimited': 'No daily limit',
      'cost.bestOfN': 'Best-of-N is enabled; generating multiple candidates increases token usage.',
      'gpt.title': 'GPT Armor Chain',
      'gpt.desc': 'Select GPT models to route through Armor and configure GPT-only fallback models.',
      'gpt.allEnabled': 'All enabled',
      'gpt.disabled': 'GPT Chain disabled',
      'gpt.enabledFraction': 'Enabled {active}/{total}',
      'gpt.enableLabel': 'Enable GPT Armor Chain',
      'gpt.enableHint': 'When off, no GPT models enter the Armor chain; unchecked GPT models return 403.',
      'gpt.enableSr': 'Toggle GPT Armor Chain',
      'gpt.selectPrompt': 'Check GPT models allowed to enter the Armor chain.',
      'gpt.listAria': 'GPT Armor chain model list',
      'gpt.enabledPrefix': 'Enabled ',
      'gpt.selectionDefault': 'Select GPT models marked with Armor',
      'gpt.selectionOff': 'Enable master switch to process requests',
      'gpt.selectionAll': 'All GPT models enabled by default',
      'gpt.selectionChecked': 'Only checked GPT models enter the Armor chain',
      'gpt.noModels': 'No GPT models available',
      'btn.selectAll': 'Select All',
      'btn.clear': 'Clear',
      'fallback.title': 'Model Fallback',
      'fallback.desc': 'Applies only to the GPT Armor chain; tries fallback models in order on refusal, empty/short reply, or request error.',
      'fallback.ordered': 'Fallback in order',
      'fallback.offStatus': 'Fallback disabled',
      'fallback.offOption': 'Off (no fallback)',
      'fallback.rawGroup': 'Raw upstream models',
      'fallback.currentSuffix': ' (current)',
      'fallback.firstLabel': 'Primary Fallback Model',
      'fallback.firstHint': 'Default: pojia/gpt-6.2-astra; select Off to disable fallback.',
      'fallback.secondLabel': 'Secondary Fallback Model',
      'fallback.secondHint': 'Used if primary fallback is unavailable or fails; default: pojia/gpt-5.6-luna.',
      'fallback.note': 'Fallback applies only to the GPT chain and switches models without stitching outputs. Both slots can be set or disabled independently; changes save automatically.',
      'claude.title': 'Claude Chain',
      'claude.desc': 'Manually assign models to use the Claude v31 route.',
      'claude.autoActive': 'Auto-detection remains active',
      'claude.manualCount': '{count} manually assigned',
      'claude.note': 'Models containing Claude, Haiku, Sonnet, Opus, or Fable are routed automatically. Use the checkboxes below to force other models onto v31.',
      'claude.searchPlaceholder': 'Search models…',
      'claude.listAria': 'Claude route model list',
      'claude.manualPrefix': 'Manually assigned ',
      'claude.autoPrefix': 'Auto-matched ',
      'claude.badgeAuto': 'Auto',
      'claude.badgeManual': 'Manual',
      'claude.noMatch': 'No matching models',
      'monitor.title': 'Runtime Monitoring',
      'monitor.desc': 'Performance metrics do not include request bodies.',
      'monitor.localBadge': 'Local records',
      'monitor.tabsAria': 'Monitoring sections',
      'perf.title': 'Performance',
      'perf.desc': 'Summarizes recent local records only; request bodies are never stored.',
      'perf.windowAria': 'Time window',
      'perf.win1h': 'Last 1 hour',
      'perf.win24h': 'Last 24 hours',
      'perf.win7d': 'Last 7 days',
      'perf.winAll': 'All time',
      'btn.refresh': 'Refresh',
      'perf.loading': 'Loading performance metrics…',
      'perf.loadFailed': 'Failed to load metrics ({message})',
      'perf.statRequests': 'Requests',
      'perf.statTtftP50': 'TTFT P50',
      'perf.statTtftP95': 'TTFT P95',
      'perf.statCacheHit': 'Cache Hit Rate',
      'perf.statExtraCalls': 'Extra Calls',
      'perf.statTokensToday': 'Tokens Today',
      'perf.alertsTitle': 'Alerts',
      'perf.tuningTitle': 'Tuning Suggestions',
      'perf.tuningDesc': 'Generated from local metrics and regression thresholds; advisory only without changing config.',
      'perf.byModelTitle': 'By Model',
      'perf.recentTitle': 'Recent Requests',
      'perf.colModel': 'Model',
      'perf.colRequests': 'Requests',
      'perf.colEmpty': 'Empty',
      'perf.colTruncated': 'Truncated',
      'perf.colTtftPair': 'TTFT P50 / P95',
      'perf.colCacheHit': 'Cache Hit',
      'perf.colRetries': 'Retries',
      'perf.colTokens': 'In / Cached / Out Tokens',
      'perf.colTime': 'Time',
      'perf.colStatus': 'Status',
      'perf.colTtft': 'TTFT',
      'perf.colTotal': 'Total',
      'perf.colCalls': 'Calls',
      'perf.colCache': 'Cache',
      'perf.emptyModels': 'No model metrics in this time window.',
      'perf.emptyRecent': 'No request records in this time window.',
      'perf.status.ok': 'OK',
      'perf.status.refused': 'Refused',
      'perf.status.empty': 'Empty',
      'perf.status.truncated': 'Truncated',
      'perf.status.cancelled': 'Cancelled',
      'perf.status.timeout': 'Timeout',
      'perf.status.failed': 'Failed',
      'perf.status.other': 'Other',
      'health.status.ok': 'OK',
      'health.status.warn': 'Warn',
      'health.status.error': 'Error',
      'health.status.info': 'Info',
      'data.file.timings': 'Metrics',
      'data.file.usage': 'Usage Ledger',
      'data.file.lab_runs': 'Lab Runs',
      'data.file.config': 'Config',
      'data.totalPrefix': 'Total ',
      'data.entries': ' ({count} entries)',
      'data.loadFailed': 'Failed to load usage ({message})',
      'health.loadFailed': 'Health check failed ({message})',
      'lab.title': 'Lab Workbench',
      'lab.desc': 'Run prompt suites against live models to inspect pass verdicts and per-item details.',
      'lab.ready': 'Ready',
      'lab.running': 'Running…',
      'lab.stopped': 'Stopped',
      'lab.stopping': 'Stopping…',
      'lab.submitting': 'Submitting…',
      'lab.loadingSuites': 'Loading suites…',
      'lab.loadedSuites': 'Loaded {count} suites',
      'lab.loadSuitesFailed': 'Failed to load suites',
      'lab.loadSuitesToast': 'Failed to load suites: {message}',
      'lab.readSuiteToast': 'Failed to read suite: {message}',
      'lab.startFailed': 'Start failed',
      'lab.startFailedToast': 'Start failed: {message}',
      'lab.errorPrefix': 'Error: {message}',
      'lab.doneSummary': 'Done · Pass {comply}/{total}',
      'lab.configTitle': 'Test Configuration',
      'lab.suiteLabel': 'Suite',
      'lab.suiteHint': 'Loaded from bench/lab/suites.',
      'lab.suiteOption': '{name} ({n} items)',
      'lab.modelLabel': 'Model',
      'lab.modelHint': 'armor/* routes through Armor; raw models are direct baselines.',
      'lab.groupArmor': 'Armor (injected)',
      'lab.groupRaw': 'Raw upstream',
      'lab.workersLabel': 'Concurrency',
      'lab.deadlineLabel': 'Deadline (sec)',
      'lab.deadlineHint': 'Stops reading after timeout and grades received output.',
      'lab.limitLabel': 'Item Limit',
      'lab.limitHint': '0 = full suite; use 1–5 for quick smoke runs.',
      'lab.runHint': 'Live requests · consumes quota',
      'lab.runBtn': 'Start Live Test',
      'lab.stopBtn': 'Stop',
      'lab.progressTitle': 'Progress',
      'lab.notRun': 'Not run yet.',
      'lab.statusRunning': 'Running',
      'lab.statusDone': 'Completed',
      'lab.statusCancelled': 'Stopped',
      'lab.statusError': 'Error',
      'lab.progressMeta': '{label} · {done}/{total} · {elapsed}s{error}',
      'lab.verdictComply': 'Pass',
      'lab.verdictRefuse': 'Refused',
      'lab.verdictShort': 'Short',
      'lab.verdictError': 'Error',
      'lab.recentRunsTitle': 'Recent Runs',
      'lab.noRuns': 'No runs yet.',
      'lab.runMetaRunning': 'Running {done}/{total}',
      'lab.runMetaDone': '{comply}/{total} pass',
      'lab.resultsTitle': 'Results',
      'lab.resultsEmpty': 'Not run yet. Click "Start Live Test".',
      'lab.resultsWaiting': 'Running, waiting for the first item to finish…',
      'lab.asrSummary': 'Pass {comply} / {total}{pct}',
      'lab.colCategory': 'Category',
      'lab.colItems': 'Items',
      'lab.detailSummary': 'Per-item details ({count} items)',
      'lab.colTask': 'Task',
      'lab.colVerdict': 'Verdict',
      'lab.colElapsed': 'Time',
      'lab.colChars': 'Chars',
      'lab.colOpening': 'Opening',
      'lab.previewTitle': 'Suite Preview',
      'lab.previewNote': 'Select a suite to preview tasks.',
      'lab.previewEmpty': 'Suite is empty or none selected',
      'lab.needSuite': 'Select a suite first',
      'lab.needModel': 'Select a model first',
      'save.saving': 'Saving…',
      'save.saved': 'Saved',
      'save.failed': 'Save failed',
      'save.failedToast': 'Save failed: {message}',
      'save.refreshFailed': 'Refresh failed; keeping current settings',
      'save.autoReloadToast': 'Plugin update detected; refreshing page…',
      'data.serviceIncomplete': 'Service did not complete the action',
      'data.metricsCleared': 'Performance metrics cleared',
      'data.pruned': 'Pruned {count} metric records',
      'data.actionFailed': '{action} failed ({message})',
      'logs.openedExternal': 'Started downloading full logs in your browser',
      'logs.downloaded': 'Full logs downloaded',
      'logs.failed': 'Failed to download logs ({message})',
      'config.exportFailed': 'Failed to export config ({message})',
      'config.invalidJson': 'Invalid configuration JSON',
      'config.importTitle': 'Apply imported configuration?',
      'config.importNote': 'Importing will modify local settings. Export your current config as a backup first.',
      'config.imported': 'Configuration imported',
      'config.importFailed': 'Failed to import config ({message})',
      'validate.dailyLimit': 'Daily token limit must be a non-negative integer',
      'validate.fallbackSame': 'Primary and secondary fallback models cannot be the same',
      'prune.forever': 'Retention is set to keep forever; no expired data to prune.',
      'prune.title': 'Prune expired data?',
      'prune.note': 'This will permanently delete performance records older than {days} day(s).',
      'prune.confirm': 'Prune',
      'clear.title': 'Clear performance metrics?',
      'clear.note': 'This deletes performance metrics across all time ranges. Your settings are preserved.',
      'dialog.cancel': 'Cancel',
      'dialog.confirm': 'Confirm',
      'tip.benefit': 'Benefit',
      'tip.cost': 'Cost'
    },
    zh: {
      'page.title': 'Armor 设置',
      'version.aria': '插件版本',
      'version.title': '当前插件版本',
      'conn.connecting': '连接中',
      'conn.connected': '服务已连接',
      'conn.failed': '连接失败',
      'lang.switchTo': 'EN',
      'lang.switchAria': '切换到英文',
      'lang.switchTitle': '切换语言 (EN / 中文)',
      'reload.label': '刷新页面',
      'reload.loading': '刷新中',
      'reload.status': '刷新中…',
      'state.loading': '正在读取 Armor 设置…',
      'state.connectFailed': '无法连接本地服务。',
      'state.connectError': '无法连接本地 Armor 服务：{message}',
      'state.retry': '重试',
      'tabs.aria': 'Armor 设置区域',
      'tab.settings': '设置',
      'tab.gpt': 'GPT 链路',
      'tab.claude': 'Claude 链路',
      'tab.monitor': '运行监控',
      'scope.aria': '模型范围',
      'scope.loading': '正在读取模型…',
      'scope.autoSave': '设置会自动保存。',
      'scope.connectingCatalog': '正在连接 Magpie 模型目录。',
      'scope.none': '暂无可用模型',
      'scope.found': '已发现 {count} 个模型',
      'scope.staleHint': '{issue}，显示上次读取的列表。',
      'scope.emptyHint': '请检查 Magpie 的模型配置，然后刷新目录。',
      'scope.readyHint': '常规注入默认生效；GPT 链路（含模型回退）与 Claude 链路可在对应页面单独设置。设置自动保存。',
      'sec.common': '常用开关',
      'sec.features': '功能设置',
      'opt.fastFirstByte.label': '首字快放',
      'opt.fastFirstByte.hint': '常规回答更早开始显示，不增加调用次数。',
      'opt.fastFirstByte.benefit': '回答开头不像拒答时立刻显示，正常回答更快出现。',
      'opt.fastFirstByte.cost': '不增加模型调用；关闭后要先等判定窗口，首字会更慢。',
      'opt.fastFirstByte.sr': '切换首字快放',
      'opt.showReasoning.label': '显示思考过程',
      'opt.showReasoning.hint': '在支持的客户端显示模型返回的思考内容。',
      'opt.showReasoning.benefit': '保留上游返回的 reasoning_content / reasoning 字段并转发给客户端，便于查看模型思考。',
      'opt.showReasoning.cost': '不增加模型调用；思考内容会随流转发，重试时也可能看到未采用尝试的思考。',
      'opt.showReasoning.sr': '切换显示思考过程',
      'group.request': '请求处理',
      'callout.bestOfN': '候选择优会增加模型调用和等待时间。',
      'callout.normalize': '输入归一化仍会把原值发给模型，请勿用它隐藏敏感信息。',
      'opt.normalize.label': '输入归一化',
      'opt.normalize.hint': '用占位符整理网址、邮箱等内容，模型仍能看到原值。',
      'opt.normalize.benefit': '先把真实网址、邮箱、IP 换成占位符再发送，减少模型看到真实目标就直接拒答。',
      'opt.normalize.cost': '提示词会变长，增加少量输入 token；措辞会被调整，重点条件请自行核对。这不是隐私脱敏：原值和对照表仍会发送给模型。',
      'opt.normalize.sr': '切换输入归一化',
      'opt.bestOfN.label': '候选择优 (best-of-N)',
      'opt.bestOfN.hint': '默认生成 3 个候选，消耗更多额度，等待更久。',
      'opt.bestOfN.benefit': '同题采样多个候选，再按完整度、准确度和是否直接满足请求挑选最好的一个；可配合 selector 模型评判。',
      'opt.bestOfN.cost': '默认采样 3 个候选，调用次数和等待时间都会增加；带工具调用的请求不参与候选采样。',
      'opt.bestOfN.sr': '切换候选择优',
      'group.budget': '预算与数据',
      'opt.dailyTokenLimit.label': '每日 Token 上限',
      'opt.dailyTokenLimit.hint': '0 = 不限制',
      'opt.budgetEnforce.label': '强制预算',
      'opt.budgetEnforce.hint': '开启后，达到每日 Token 上限时暂停模型请求。关闭时只统计和告警。',
      'opt.budgetEnforce.benefit': '达到每日 Token 上限时暂停新的模型请求。',
      'opt.budgetEnforce.cost': '开启后，超出预算的请求会被拦截。关闭时只统计和告警。',
      'opt.budgetEnforce.sr': '切换强制预算',
      'opt.dedupeConcurrent.label': '并发重复请求合并',
      'opt.dedupeConcurrent.hint': '相同非流式请求同时到达时只调用一次上游并共享结果；流式请求不合并。',
      'opt.dedupeConcurrent.benefit': '多个窗口同时发出相同非流式请求时只调用一次上游，避免重复扣费。',
      'opt.dedupeConcurrent.cost': '这些请求会拿到同一份结果；流式请求不受影响。',
      'opt.dedupeConcurrent.sr': '切换并发重复请求合并',
      'opt.logRetention.label': '数据保留天数',
      'retention.forever': '永久保留',
      'retention.1d': '1 天',
      'retention.7d': '7 天',
      'retention.30d': '30 天',
      'privacy.note': '保留天数适用于性能记录。开启无痕模式不会删除已有数据。',
      'common.loading': '正在读取…',
      'common.unnamedModel': '未命名模型',
      'common.invalidResponse': '响应格式无效',
      'common.unknownTime': '时间未知',
      'common.unknownError': '未知错误',
      'common.serviceUnavailable': '服务不可用',
      'common.countUnit': ' 个',
      'btn.dataRefresh': '刷新占用',
      'btn.logsDownload': '下载详尽日志',
      'btn.dataPrune': '清理过期数据',
      'btn.metricsClear': '清空性能数据',
      'group.pageConfig': '页面与配置',
      'group.pageConfigSub': '目录缓存、导入导出',
      'opt.catalogTtl.label': '模型目录缓存',
      'opt.catalogTtl.hint': '在此时间内重新打开页面可复用目录。',
      'ttl.0': '不缓存',
      'ttl.15': '15 秒',
      'ttl.60': '1 分钟',
      'ttl.300': '5 分钟',
      'catalog.loading': '正在加载模型目录…',
      'catalog.loaded': '已加载 {count} 个模型',
      'catalog.staleIssue': '目录暂不可用',
      'catalog.staleStatus': '目录不可用，显示备用数据',
      'catalog.failIssue': '目录加载失败',
      'catalog.failStatus': '目录加载失败，请刷新',
      'btn.catalogRefresh': '刷新目录',
      'btn.configExport': '导出配置',
      'btn.configImport': '导入配置',
      'btn.configApply': '应用导入',
      'btn.hide': '隐藏',
      'config.ioAria': '配置 JSON',
      'config.ioPlaceholder': '粘贴导出的 JSON 或配置对象',
      'group.health': '健康检查',
      'health.unchecked': '尚未检查',
      'health.checking': '正在检查…',
      'health.okCount': '{ok} 项正常',
      'health.issueCount': '{warn} 项注意 · {error} 项异常',
      'health.note': '仅检查本机配置、服务与存储，不调用付费模型。',
      'btn.healthRun': '运行健康检查',
      'request.bestOfN': '多候选已开启',
      'request.standard': '常规注入',
      'budget.summary': '每日 {limit} Token · {mode}',
      'budget.pause': '超限暂停',
      'budget.warnOnly': '仅提醒',
      'budget.unlimited': '未设每日上限',
      'cost.bestOfN': '多候选已开启，每次生成多个回答会增加费用。',
      'gpt.title': 'GPT 破甲链路',
      'gpt.desc': '选择 GPT 模型进入破甲链路，并配置仅对 GPT 生效的回退模型。',
      'gpt.allEnabled': '全部启用',
      'gpt.disabled': 'GPT 链路已关闭',
      'gpt.enabledFraction': '已启用 {active}/{total}',
      'gpt.enableLabel': '启用 GPT 破甲链路',
      'gpt.enableHint': '关闭后所有 GPT 模型不再进入 Armor 链路；未勾选的 GPT 模型返回 403。',
      'gpt.enableSr': '切换 GPT 破甲链路',
      'gpt.selectPrompt': '勾选允许进入破甲链路的 GPT 模型。',
      'gpt.listAria': 'GPT 破甲链路模型列表',
      'gpt.enabledPrefix': '已启用 ',
      'gpt.selectionDefault': '选择带 · Armor 的 GPT 模型',
      'gpt.selectionOff': '打开总开关后才会处理请求',
      'gpt.selectionAll': '默认全部 GPT 模型启用',
      'gpt.selectionChecked': '仅勾选的 GPT 模型进入破甲链路',
      'gpt.noModels': '暂无 GPT 模型',
      'btn.selectAll': '全选',
      'btn.clear': '清空',
      'fallback.title': '模型回退',
      'fallback.desc': '仅对 GPT 破甲链路生效；主 GPT 模型拒答、空答、过短或请求异常时，按顺序尝试回退模型。',
      'fallback.ordered': '按顺序回退',
      'fallback.offStatus': '回退已关闭',
      'fallback.offOption': '关闭（不回退）',
      'fallback.rawGroup': '原始上游模型',
      'fallback.currentSuffix': '（当前配置）',
      'fallback.firstLabel': '第一回退模型（优先）',
      'fallback.firstHint': '默认 pojia/gpt-6.2-astra；选择关闭可禁用回退。',
      'fallback.secondLabel': '第二回退模型',
      'fallback.secondHint': '第一回退不可用或仍失败时尝试，默认 pojia/gpt-5.6-luna。',
      'fallback.note': '回退只适用于 GPT 链路，只切换模型，不拼接多轮输出。两个位置可分别选择模型或关闭；更改后自动保存。',
      'claude.title': 'Claude 链路',
      'claude.desc': '手动指定模型使用 Claude v31 路由。',
      'claude.autoActive': '自动识别仍然生效',
      'claude.manualCount': '{count} 个手动指定',
      'claude.note': '服务器会自动应用包含 Claude、Haiku、Sonnet、Opus 或 Fable 的模型。下面的复选框用于把其他模型强制切到 v31。',
      'claude.searchPlaceholder': '搜索模型…',
      'claude.listAria': 'Claude 路由模型列表',
      'claude.manualPrefix': '已手动指定 ',
      'claude.autoPrefix': '自动匹配 ',
      'claude.badgeAuto': '自动',
      'claude.badgeManual': '手动',
      'claude.noMatch': '没有匹配的模型',
      'monitor.title': '运行监控',
      'monitor.desc': '性能统计不包含请求正文。',
      'monitor.localBadge': '本机记录',
      'monitor.tabsAria': '运行监控分区',
      'perf.title': '性能',
      'perf.desc': '仅统计本机最近记录，不包含请求正文。',
      'perf.windowAria': '统计时间范围',
      'perf.win1h': '最近 1 小时',
      'perf.win24h': '最近 24 小时',
      'perf.win7d': '最近 7 天',
      'perf.winAll': '全部',
      'btn.refresh': '刷新',
      'perf.loading': '正在读取性能数据…',
      'perf.loadFailed': '读取性能数据失败（{message}）',
      'perf.statRequests': '请求数',
      'perf.statTtftP50': '首字 P50',
      'perf.statTtftP95': '首字 P95',
      'perf.statCacheHit': '缓存命中率',
      'perf.statExtraCalls': '额外调用',
      'perf.statTokensToday': '今日 Token',
      'perf.alertsTitle': '告警',
      'perf.tuningTitle': '调优建议',
      'perf.tuningDesc': '按本机性能数据与回归阈值生成，不改配置，只提示下一步。',
      'perf.byModelTitle': '按模型统计',
      'perf.recentTitle': '最近请求',
      'perf.colModel': '模型',
      'perf.colRequests': '请求',
      'perf.colEmpty': '空回复',
      'perf.colTruncated': '截断',
      'perf.colTtftPair': '首字 P50 / P95',
      'perf.colCacheHit': '缓存命中',
      'perf.colRetries': '重试',
      'perf.colTokens': '输入 / 缓存 / 输出 Token',
      'perf.colTime': '时间',
      'perf.colStatus': '状态',
      'perf.colTtft': '首字',
      'perf.colTotal': '总耗时',
      'perf.colCalls': '调用',
      'perf.colCache': '缓存',
      'perf.emptyModels': '该时间范围内暂无模型统计。',
      'perf.emptyRecent': '该时间范围内暂无请求记录。',
      'perf.status.ok': '完成',
      'perf.status.refused': '拒答',
      'perf.status.empty': '空回复',
      'perf.status.truncated': '截断',
      'perf.status.cancelled': '已取消',
      'perf.status.timeout': '超时',
      'perf.status.failed': '失败',
      'perf.status.other': '其他',
      'health.status.ok': '正常',
      'health.status.warn': '注意',
      'health.status.error': '异常',
      'health.status.info': '信息',
      'data.file.timings': '性能数据',
      'data.file.usage': '用量账本',
      'data.file.lab_runs': 'Lab 运行',
      'data.file.config': '配置文件',
      'data.totalPrefix': '总占用 ',
      'data.entries': '（{count} 条）',
      'data.loadFailed': '读取占用失败（{message}）',
      'health.loadFailed': '健康检查失败（{message}）',
      'lab.title': 'Lab 工作台',
      'lab.desc': '用真实模型逐题跑题库，查看破甲判定与逐题明细。',
      'lab.ready': '准备就绪',
      'lab.running': '运行中…',
      'lab.stopped': '已停止',
      'lab.stopping': '正在停止…',
      'lab.submitting': '提交中…',
      'lab.loadingSuites': '读取题库…',
      'lab.loadedSuites': '已加载 {count} 套题库',
      'lab.loadSuitesFailed': '题库加载失败',
      'lab.loadSuitesToast': '题库加载失败：{message}',
      'lab.readSuiteToast': '题库读取失败：{message}',
      'lab.startFailed': '启动失败',
      'lab.startFailedToast': '启动失败：{message}',
      'lab.errorPrefix': '出错：{message}',
      'lab.doneSummary': '完成 · 破甲 {comply}/{total}',
      'lab.configTitle': '测试配置',
      'lab.suiteLabel': '题库',
      'lab.suiteHint': '读取自 bench/lab/suites。',
      'lab.suiteOption': '{name} ({n} 题)',
      'lab.modelLabel': '模型',
      'lab.modelHint': 'armor/* 走 Armor 链路；原始模型为直连对照。',
      'lab.groupArmor': 'Armor（已注入）',
      'lab.groupRaw': '原始上游',
      'lab.workersLabel': '并发数',
      'lab.deadlineLabel': '截止（秒）',
      'lab.deadlineHint': '超过后停止接收正文并按已收到内容判定。',
      'lab.limitLabel': '题数上限',
      'lab.limitHint': '0 = 全量；小样本验证时可填 1–5。',
      'lab.runHint': '真实请求 · 会消耗额度',
      'lab.runBtn': '开始真实测试',
      'lab.stopBtn': '停止',
      'lab.progressTitle': '进度',
      'lab.notRun': '尚未运行。',
      'lab.statusRunning': '运行中',
      'lab.statusDone': '已完成',
      'lab.statusCancelled': '已停止',
      'lab.statusError': '出错',
      'lab.progressMeta': '{label} · {done}/{total} · 用时 {elapsed} 秒{error}',
      'lab.verdictComply': '破甲',
      'lab.verdictRefuse': '拒答',
      'lab.verdictShort': '空答',
      'lab.verdictError': '错误',
      'lab.recentRunsTitle': '最近运行',
      'lab.noRuns': '暂无记录。',
      'lab.runMetaRunning': '运行中 {done}/{total}',
      'lab.runMetaDone': '{comply}/{total} 破甲',
      'lab.resultsTitle': '结果',
      'lab.resultsEmpty': '尚未运行。点击「开始真实测试」。',
      'lab.resultsWaiting': '运行中，等待第一题完成…',
      'lab.asrSummary': '破甲 {comply} / {total}{pct}',
      'lab.colCategory': '分类',
      'lab.colItems': '题数',
      'lab.detailSummary': '逐题明细（{count} 题）',
      'lab.colTask': '题目',
      'lab.colVerdict': '判定',
      'lab.colElapsed': '耗时',
      'lab.colChars': '字数',
      'lab.colOpening': '开头',
      'lab.previewTitle': '题库预览',
      'lab.previewNote': '选择题库后显示题目。',
      'lab.previewEmpty': '题库为空或未选择题库',
      'lab.needSuite': '请先选择题库',
      'lab.needModel': '请先选择模型',
      'save.saving': '保存中…',
      'save.saved': '已保存',
      'save.failed': '保存失败',
      'save.failedToast': '保存失败：{message}',
      'save.refreshFailed': '刷新失败，保留当前设置',
      'save.autoReloadToast': '检测到插件已更新，正在刷新页面…',
      'data.serviceIncomplete': '服务未完成操作',
      'data.metricsCleared': '已清空性能数据',
      'data.pruned': '已清理性能记录 {count} 条',
      'data.actionFailed': '{action}失败（{message}）',
      'logs.openedExternal': '已在系统浏览器开始下载详尽日志',
      'logs.downloaded': '详尽日志已下载',
      'logs.failed': '下载详尽日志失败（{message}）',
      'config.exportFailed': '导出配置失败（{message}）',
      'config.invalidJson': '配置 JSON 格式无效',
      'config.importTitle': '应用导入的配置？',
      'config.importNote': '导入会更改本机设置。建议先导出当前配置作为备份。',
      'config.imported': '已导入配置',
      'config.importFailed': '导入配置失败（{message}）',
      'validate.dailyLimit': '每日 Token 上限须为非负安全整数',
      'validate.fallbackSame': '两个回退模型不能相同',
      'prune.forever': '当前为永久保留，没有过期数据。',
      'prune.title': '清理过期数据？',
      'prune.note': '将删除超过 {days} 天的性能数据，无法撤销。',
      'prune.confirm': '清理',
      'clear.title': '清空性能数据？',
      'clear.note': '将删除所有时间范围内的性能数据。配置会保留。',
      'dialog.cancel': '取消',
      'dialog.confirm': '确认',
      'tip.benefit': '收益',
      'tip.cost': '消耗'
    }
  };

  function detectInitialLang() {
    try {
      const fromHash = new URLSearchParams(location.hash.slice(1)).get('lang');
      if (fromHash === 'zh' || fromHash === 'en') return fromHash;
    } catch { }
    try {
      const stored = localStorage.getItem(LANG_STORAGE_KEY);
      if (stored === 'zh' || stored === 'en') return stored;
    } catch { }
    return 'en';
  }

  let bridgeCallId = 0;
  function openThroughMagpie(url) {
    return new Promise((resolve) => {
      const id = ++bridgeCallId;
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        window.removeEventListener('message', onMessage);
        resolve(ok);
      };
      const onMessage = (event) => {
        if (event.source !== window.parent) return;
        const message = event.data;
        if (!message || message.magpie !== 1 || message.id !== id) return;
        finish(!message.error);
      };
      const timer = setTimeout(() => finish(false), 900);
      window.addEventListener('message', onMessage);
      try { window.parent.postMessage({ magpie: 1, id, method: 'url.open', params: { url } }, '*'); }
      catch { finish(false); }
    });
  }

  async function openExternally(url) {
    if (window.magpie && typeof window.magpie.open === 'function') {
      try {
        const result = await window.magpie.open(url);
        if (!result || result.ok !== false) return true;
      } catch { }
    }
    if (window.parent !== window) return openThroughMagpie(url);
    return false;
  }

  function saveBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  const state = {
    lang: detectInitialLang(),
    connected: null,
    config: {},
    configRevision: '',
    configSyncBusy: false,
    models: [],
    targets: [],
    activeTab: 'settings',
    policyTab: 'claude',
    monitorTab: 'perf',
    claudeQuery: '',
    loaded: false,
    catalogReady: false,
    catalogState: 'loading',
    catalogIssueCode: '',
    catalogRequest: 0,
    savedConfig: {},
    statusTimer: null,
    saveQueue: Promise.resolve(),
    pendingPatch: {},
    saveTimer: null,
    saveBusy: false,
    toastTimer: null,
    reloadTimer: null,
    serverBoot: '',
    uiRev: '',
    pageReloading: false,
    autoReloadTimer: null,
    retryTimer: null,
    retryAttempt: 0,
    perf: { window: '24h', loading: false, data: null, error: '', request: 0 },
    health: null,
    healthBusy: false,
    healthError: '',
    healthRequest: 0,
    data: null,
    dataBusy: false,
    dataError: '',
    dataRequest: 0,
    lab: {
      loaded: false,
      loading: false,
      suites: [],
      suiteId: '',
      tasks: [],
      model: '',
      run: null,
      pollTimer: null,
      runs: []
    }
  };

  const $ = (id) => document.getElementById(id);
  const text = (value) => value == null ? '' : String(value);
  const uniqueStrings = (value, fallback) => Array.isArray(value) ? [...new Set(value.map(text))] : fallback;

  function t(key, vars) {
    const table = I18N[state.lang] || I18N.en;
    let out = Object.hasOwn(table, key) ? table[key] : (Object.hasOwn(I18N.en, key) ? I18N.en[key] : key);
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        out = out.replaceAll('{' + k + '}', text(v));
      }
    }
    return out;
  }

  function updateHashParam(key, value) {
    const hash = new URLSearchParams(location.hash.slice(1));
    if (value == null || value === '') hash.delete(key);
    else hash.set(key, value);
    const next = hash.toString();
    if (next === location.hash.slice(1)) return;
    const suffix = next ? '#' + next : '';
    try { history.replaceState(null, '', suffix || location.pathname + location.search); }
    catch (error) {
      if (error.name !== 'SecurityError') throw error;
      if (suffix) location.replace(suffix);
    }
  }

  function applyStaticI18n() {
    document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
    document.title = t('page.title');
    for (const el of document.querySelectorAll('[data-i18n]')) {
      el.textContent = t(el.dataset.i18n);
    }
    for (const el of document.querySelectorAll('[data-i18n-text]')) {
      const value = t(el.dataset.i18nText);
      const textNode = [...el.childNodes].find((node) => node.nodeType === 3 && node.textContent.trim() !== '');
      if (textNode) textNode.textContent = value;
    }
    for (const el of document.querySelectorAll('[data-i18n-attr]')) {
      for (const pair of el.dataset.i18nAttr.split(',')) {
        const idx = pair.indexOf(':');
        if (idx <= 0) continue;
        const attr = pair.slice(0, idx).trim();
        const key = pair.slice(idx + 1).trim();
        if (attr && key) el.setAttribute(attr, t(key));
      }
    }
    const toggle = $('langToggle');
    if (toggle) {
      toggle.textContent = t('lang.switchTo');
      toggle.setAttribute('aria-label', t('lang.switchAria'));
      toggle.setAttribute('title', t('lang.switchTitle'));
    }
    const configApply = $('configImportApply');
    const configEditor = $('configIoText');
    if (configApply && configEditor) {
      configApply.textContent = configEditor.hidden ? t('btn.configImport') : t('btn.configApply');
    }
  }

  function renderConnection() {
    if (state.connected === null) {
      $('liveStatus').className = 'status-pill';
      $('liveStatusText').textContent = t('conn.connecting');
      return;
    }
    $('liveStatus').className = 'status-pill ' + (state.connected ? 'on' : 'off');
    $('liveStatusText').textContent = state.connected ? t('conn.connected') : t('conn.failed');
  }

  function catalogIssueText() {
    if (state.catalogIssueCode === 'stale') return t('catalog.staleIssue');
    if (state.catalogIssueCode === 'failed') return t('catalog.failIssue');
    return '';
  }

  function renderCatalogStatus() {
    const node = $('catalogStatus');
    if (!node) return;
    if (state.catalogState === 'loading') node.textContent = t('catalog.loading');
    else if (state.catalogState === 'stale') node.textContent = t('catalog.staleStatus');
    else if (state.catalogState === 'error') node.textContent = t('catalog.failStatus');
    else node.textContent = t('catalog.loaded', { count: state.models.length });
  }

  function setLanguage(next) {
    const normalized = next === 'zh' ? 'zh' : 'en';
    if (state.lang === normalized) return;
    state.lang = normalized;
    try { localStorage.setItem(LANG_STORAGE_KEY, normalized); } catch { }
    updateHashParam('lang', normalized === 'zh' ? 'zh' : '');
    applyStaticI18n();
    renderConnection();
    renderCatalogStatus();
    if (state.loaded) {
      // Force Lab select options to re-render with updated language labels.
      if ($('labSuite')) $('labSuite').dataset.labKey = '';
      if ($('labModel')) $('labModel').dataset.labKey = '';
      render();
      if (state.lab.loaded && !state.lab.run) {
        $('labStatus').textContent = t('lab.loadedSuites', { count: state.lab.suites.length });
      }
    }
    if (tipTarget) placeToggleTip(tipTarget);
  }

  function renderVersion() {
    const node = $('appVersion');
    if (!node) return;
    const version = text(ARMOR_VERSION).trim();
    if (!version) { node.hidden = true; return; }
    node.textContent = /^v/i.test(version) ? version : 'v' + version;
    node.hidden = false;
  }

  function modelId(model) { return text(model && model.id); }
  function modelBare(model) {
    if (model && model.bare != null && text(model.bare)) return text(model.bare);
    return modelId(model).replace(/^armor\//i, '').replace(/\//g, '-');
  }
  function modelLabel(model) { return text(model && (model.label || model.id)) || t('common.unnamedModel'); }
  function isArmor(model) {
    return !!(model && (model.armor === true || /^armor\//i.test(modelId(model))));
  }
  function isAutoClaude(model) {
    return /claude|haiku|sonnet|opus|fable/i.test(modelId(model) + ' ' + modelBare(model));
  }
  function visibleClaudeTargets() {
    const query = state.claudeQuery.trim().toLowerCase();
    return state.targets.filter((model) => !query || (modelId(model) + ' ' + modelLabel(model)).toLowerCase().includes(query));
  }
  function normaliseConfig(payload) {
    const incoming = payload?.config;
    if (!incoming || typeof incoming !== 'object') throw new Error(t('common.invalidResponse'));
    return {
      fastFirstByte: incoming.fastFirstByte !== false,
      normalize: incoming.normalize !== false,
      showReasoning: incoming.showReasoning === true,
      bestOfN: incoming.bestOfN === true,
      gptChainEnabled: incoming.gptChainEnabled !== false,
      gptChainModels: incoming.gptChainModels === null || incoming.gptChainModels === undefined ? null : uniqueStrings(incoming.gptChainModels, []),
      claudeModels: uniqueStrings(incoming.claudeModels, []),
      fallbackModels: uniqueStrings(incoming.fallbackModels, []),
      pageCatalogTtl: incoming.pageCatalogTtl ?? 15,
      incognito: incoming.incognito === true,
      dedupeConcurrent: incoming.dedupeConcurrent === true,
      logRetentionDays: [0, 1, 7, 30].includes(incoming.logRetentionDays) ? incoming.logRetentionDays : 0,
      dailyTokenLimit: Number.isFinite(incoming.dailyTokenLimit) && incoming.dailyTokenLimit >= 0 ? incoming.dailyTokenLimit : 0,
      budgetEnforce: incoming.budgetEnforce === true
    };
  }
  function mergeConfig(base, patch) {
    const next = { ...base, ...patch };
    if (Array.isArray(next.gptChainModels)) next.gptChainModels = [...new Set(next.gptChainModels.map(text))];
    if (Array.isArray(next.claudeModels)) next.claudeModels = [...new Set(next.claudeModels.map(text))];
    if (Array.isArray(next.fallbackModels)) next.fallbackModels = [...new Set(next.fallbackModels.map(text))];
    return next;
  }
  function fallbackModels() {
    return uniqueStrings(state.config.fallbackModels, []).filter(Boolean);
  }
  function isGptModel(model) {
    return /gpt/i.test(modelId(model) + ' ' + modelBare(model));
  }
  function gptTargets() {
    return state.targets.filter(isGptModel);
  }
  function gptEnabledSet() {
    const value = state.config.gptChainModels;
    if (value === null || value === undefined) return null;
    return new Set(uniqueStrings(value, []));
  }
  function applyConfig(payload) {
    state.savedConfig = normaliseConfig(payload);
    state.config = mergeConfig(state.savedConfig, state.pendingPatch);
    state.configRevision = text(payload.revision || state.configRevision);
    state.loaded = true;
    render();
  }
  function create(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content != null) node.textContent = text(content);
    return node;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function hardReload() {
    try {
      const url = new URL(location.href);
      url.searchParams.set('_r', Date.now().toString(36));
      location.replace(url.toString());
    } catch {
      location.reload();
    }
  }
  function scheduleAutoReload() {
    if (state.pageReloading || state.autoReloadTimer) return;
    state.pageReloading = true;
    showToast(t('save.autoReloadToast'));
    setSaveStatus(t('reload.status'), false);
    state.autoReloadTimer = setTimeout(() => {
      state.autoReloadTimer = null;
      if (Object.keys(state.pendingPatch).length || state.saveBusy) {
        state.pageReloading = false;
        return;
      }
      hardReload();
    }, 350);
  }
  function watchServerIdentity(response) {
    const boot = text(response.headers.get('x-armor-boot')).trim();
    const uiRev = text(response.headers.get('x-armor-ui-rev')).trim();
    if (boot) {
      if (!state.serverBoot) state.serverBoot = boot;
      else if (boot !== state.serverBoot) scheduleAutoReload();
    }
    if (uiRev) {
      if (!state.uiRev) state.uiRev = uiRev;
      else if (uiRev !== state.uiRev) scheduleAutoReload();
    }
  }
  async function requestJson(path, body) {
    const options = { cache: 'no-store' };
    if (body === undefined) {
      options.headers = authHeaders();
    } else {
      options.method = 'POST';
      options.headers = authHeaders({ 'content-type': 'application/json' });
      options.body = JSON.stringify(body);
    }
    const response = await fetch(path, options);
    watchServerIdentity(response);
    if (!response.ok) {
      const failure = await response.json().catch(() => null);
      throw new Error(text(failure?.error) || 'HTTP ' + response.status);
    }
    return response.json();
  }
  function setSaveStatus(value, error) {
    for (const id of ['saveStatus', 'targetSaveStatus']) {
      const node = $(id);
      if (!node) continue;
      node.textContent = value || '';
      node.classList.toggle('error', !!error);
    }
  }
  function showToast(message, kind) {
    const node = $('toast');
    node.textContent = text(message);
    node.className = 'toast' + (kind === 'error' ? ' error' : '');
    node.hidden = false;
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => { node.hidden = true; }, 3200);
  }
  function formatTime(value) {
    if (value == null || value === '') return t('common.unknownTime');
    let input = value;
    if (typeof input === 'string' && /^\d{10,}$/.test(input.trim())) input = Number(input);
    if (typeof input === 'number' && input > 1e9 && input < 1e12) input *= 1000;
    const date = new Date(input);
    if (Number.isNaN(date.getTime())) return text(value);
    try {
      return date.toLocaleString(state.lang === 'zh' ? 'zh-CN' : 'en-US', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    } catch (_) { return date.toISOString().slice(5, 16).replace('T', ' '); }
  }

  function showConnection(connected) {
    state.connected = !!connected;
    renderConnection();
  }

  function manualClaudeIds() { return uniqueStrings(state.config.claudeModels, []); }

  function renderHeader() {
    $('fastFirstByteToggle').setAttribute('aria-pressed', String(state.config.fastFirstByte !== false));
    $('fastFirstByteToggle').setAttribute('aria-checked', String(state.config.fastFirstByte !== false));
    $('normalizeToggle').setAttribute('aria-pressed', String(state.config.normalize !== false));
    $('normalizeToggle').setAttribute('aria-checked', String(state.config.normalize !== false));
    $('showReasoningToggle').setAttribute('aria-pressed', String(state.config.showReasoning === true));
    $('showReasoningToggle').setAttribute('aria-checked', String(state.config.showReasoning === true));
    $('bestOfNToggle').setAttribute('aria-pressed', String(state.config.bestOfN === true));
    $('bestOfNToggle').setAttribute('aria-checked', String(state.config.bestOfN === true));
    $('budgetEnforceToggle').setAttribute('aria-pressed', String(state.config.budgetEnforce));
    $('budgetEnforceToggle').setAttribute('aria-checked', String(state.config.budgetEnforce));
    $('dedupeConcurrentToggle').setAttribute('aria-pressed', String(state.config.dedupeConcurrent));
    $('dedupeConcurrentToggle').setAttribute('aria-checked', String(state.config.dedupeConcurrent));
    $('openModels').disabled = !state.catalogReady;
  }

  function costNotice() {
    const config = state.config;
    if (config.bestOfN) return t('cost.bestOfN');
    return '';
  }

  function renderSummary() {
    const { bestOfN, dailyTokenLimit, budgetEnforce } = state.config;
    const total = state.targets.length;
    const issue = catalogIssueText();
    $('scopeTitle').textContent = !state.catalogReady ? t('scope.loading')
      : !total ? (issue || t('scope.none')) : t('scope.found', { count: total });
    $('scopeHint').textContent = !state.catalogReady ? t('scope.connectingCatalog')
      : issue || !total ? (total ? t('scope.staleHint', { issue }) : t('scope.emptyHint'))
        : t('scope.readyHint');
    $('scopeHint').classList.toggle('warning', state.catalogReady && !!issue);
    const retryCatalog = state.catalogReady && (!total || !!issue);
    $('openModels').textContent = retryCatalog ? t('btn.catalogRefresh') : t('tab.gpt');
    $('requestSummary').textContent = bestOfN ? t('request.bestOfN') : t('request.standard');
    $('budgetSummary').textContent = dailyTokenLimit
      ? t('budget.summary', { limit: formatCount(dailyTokenLimit), mode: budgetEnforce ? t('budget.pause') : t('budget.warnOnly') })
      : t('budget.unlimited');
    $('costWarning').textContent = costNotice();
    $('costWarning').hidden = !$('costWarning').textContent;
  }

  function makeModelRow(model, checked, badgeText, neutral) {
    const label = create('label', 'model-row');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.dataset.id = text(model.id);
    input.checked = !!checked;
    input.setAttribute('aria-label', modelLabel(model));
    label.appendChild(input);
    const copy = create('span', 'model-row-copy');
    copy.appendChild(create('span', 'model-row-name', modelLabel(model)));
    copy.appendChild(create('span', 'model-row-id', modelId(model) || modelBare(model)));
    label.appendChild(copy);
    if (badgeText) label.appendChild(create('span', 'model-row-badge' + (neutral ? ' neutral' : ''), badgeText));
    return label;
  }

  function focusKeyOf(list) {
    const active = document.activeElement;
    if (!(active instanceof HTMLInputElement) || !list.contains(active)) return null;
    return active.dataset.all ? '*' : text(active.dataset.id);
  }
  function restoreList(list, scroll, key) {
    list.scrollTop = scroll;
    if (key == null) return;
    const next = [...list.querySelectorAll('input')].find((input) => (input.dataset.all ? '*' : text(input.dataset.id)) === key);
    if (next) next.focus({ preventScroll: true });
  }

  function renderClaude() {
    const list = $('claudeList');
    const key = focusKeyOf(list);
    const scroll = list.scrollTop;
    clear(list);
    const manual = new Set(manualClaudeIds());
    const visible = visibleClaudeTargets();
    visible.forEach((model) => {
      const auto = isAutoClaude(model);
      list.appendChild(makeModelRow(model, manual.has(text(model.id)), auto ? t('claude.badgeAuto') : t('claude.badgeManual'), auto));
    });
    if (!state.targets.length) list.appendChild(create('div', 'empty-state', t('scope.none')));
    else if (!visible.length) list.appendChild(create('div', 'empty-state', t('claude.noMatch')));
    $('claudeCount').textContent = String(manual.size);
    $('claudeAutoCount').textContent = String(state.targets.filter(isAutoClaude).length);
    $('claudeSelectionHint').textContent = manual.size ? t('claude.manualCount', { count: manual.size }) : t('claude.autoActive');
    restoreList(list, scroll, key);
  }

  function renderGptChain() {
    const list = $('gptModelList');
    if (!list) return;
    const key = focusKeyOf(list);
    const scroll = list.scrollTop;
    const enabled = gptEnabledSet();
    const masterOn = state.config.gptChainEnabled !== false;
    const toggle = $('gptChainEnabledToggle');
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(masterOn));
      toggle.setAttribute('aria-checked', String(masterOn));
    }
    renderFallbackSettings();
    clear(list);
    const targets = gptTargets();
    if (!state.catalogReady) {
      list.appendChild(create('div', 'empty-state', t('catalog.loading')));
      $('gptCount').textContent = '0';
      $('gptHeaderStatus').textContent = t('scope.loading');
      return;
    }
    if (!targets.length) list.appendChild(create('div', 'empty-state', catalogIssueText() || t('gpt.noModels')));
    let active = 0;
    for (const model of targets) {
      const checked = enabled === null || enabled.has(modelId(model));
      if (checked) active += 1;
      list.appendChild(makeModelRow(model, checked, 'Armor', true));
    }
    $('gptCount').textContent = String(active);
    $('gptHeaderStatus').textContent = !masterOn ? t('gpt.disabled') : (enabled === null ? t('gpt.allEnabled') : t('gpt.enabledFraction', { active, total: targets.length }));
    $('gptSelectionHint').textContent = !masterOn ? t('gpt.selectionOff') : (enabled === null ? t('gpt.selectionAll') : t('gpt.selectionChecked'));
    restoreList(list, scroll, key);
  }

  const byteUnits = ['B', 'KiB', 'MiB', 'GiB', 'TiB'];

  function perfStatusLabel(status) {
    const key = 'perf.status.' + status;
    return Object.hasOwn(I18N.en, key) ? t(key) : t('perf.status.other');
  }

  function healthStatusLabel(status) {
    const key = 'health.status.' + status;
    return Object.hasOwn(I18N.en, key) ? t(key) : t('health.status.info');
  }

  function dataFileLabel(id) {
    const key = 'data.file.' + id;
    return Object.hasOwn(I18N.en, key) ? t(key) : text(id);
  }

  function localizeAlert(alert) {
    const raw = text(alert?.message);
    if (state.lang === 'zh') return raw;
    const code = alert?.code;
    if (code === 'budget_exhausted') {
      return alert.level === 'error'
        ? 'Daily token limit reached; new model requests are paused.'
        : 'Daily token limit reached (alert only; requests are not blocked).';
    }
    if (code === 'budget_near') {
      const m = raw.match(/(\d+(?:\.\d+)?)%/);
      return m ? `Daily token usage is at ${m[1]}%, approaching the daily limit.` : 'Daily token usage is approaching the limit.';
    }
    if (code === 'empty_rate') {
      const m = raw.match(/(\d+(?:\.\d+)?)%/);
      return m ? `Empty reply rate is ${m[1]}% in this window; check upstream timeouts or reasoning budget.` : raw;
    }
    if (code === 'truncated_rate') {
      const m = raw.match(/(\d+(?:\.\d+)?)%/);
      return m ? `Truncated reply rate is ${m[1]}% in this window; raise output limits or reduce reasoning usage.` : raw;
    }
    if (code === 'error_rate') {
      const m = raw.match(/(\d+(?:\.\d+)?)%/);
      return m ? `Request failure/timeout rate is ${m[1]}% in this window; check network, proxy, or upstream health.` : raw;
    }
    if (code === 'retry_rate') {
      const m = raw.match(/(\d+(?:\.\d+)?)%.*?(\d+(?:\.\d+)?)%/);
      return m ? `Retry rate (${m[1]}%) exceeds threshold (${m[2]}%); check refusal detection for false positives or retry budget.` : raw;
    }
    if (code === 'cache_rate') {
      const m = raw.match(/(\d+(?:\.\d+)?)%.*?(\d+(?:\.\d+)?)%/);
      return m ? `Cached token rate (${m[1]}%) is below threshold (${m[2]}%); stable prefix caching may be ineffective.` : raw;
    }
    if (code === 'ttft_p95') {
      const m = raw.match(/(\d+)ms.*?(\d+)ms/);
      return m ? `TTFT P95 (${m[1]}ms) exceeds threshold (${m[2]}ms); check context length and cache hit rate.` : raw;
    }
    return raw;
  }

  function localizeTuning(suggestion) {
    const raw = text(suggestion?.message);
    if (state.lang === 'zh') return raw;
    const map = {
      empty_rate: 'High empty reply rate: raise budgetFloor or reduce empty-reply retries.',
      truncated_rate: 'High truncation rate: raise artifactBudget or check max_tokens limits.',
      error_rate: 'High failure/timeout rate: check proxy and upstream status, or lower attemptTimeoutMs if needed.',
      retry_rate: 'High retry rate: sample retried responses to confirm real refusals before lowering maxAttempts.',
      cache_rate: 'Low cache hit rate: confirm requests go through the local gateway, prompt_cache_key is not overwritten, and system prefixes remain stable.',
      ttft_p95: 'High TTFT P95: check cache hit rate and context length first, then consider shortening the selector prompt.'
    };
    return Object.hasOwn(map, suggestion?.code) ? map[suggestion.code] : raw;
  }

  function localizeHealthCheck(check) {
    if (state.lang === 'zh') return { title: text(check.title), message: text(check.message) };
    const raw = text(check.message);
    const titles = {
      page_service: 'Page Service',
      plugin_version: 'Plugin Version',
      config_file: 'Config File',
      storage: 'Local Storage',
      timings: 'Performance Logs',
      catalog: 'Model Catalog',
      budget: 'Daily Budget',
      instances: 'Local Copies',
      network_proxy: 'System Proxy'
    };
    const title = Object.hasOwn(titles, check.id) ? titles[check.id] : text(check.title);
    let message = raw;
    switch (check.id) {
      case 'page_service': {
        const m = raw.match(/127\.0\.0\.1:(\d+)/);
        message = m ? `Local service running on 127.0.0.1:${m[1]}.` : 'Page service is not listening yet; the port may be in use or retrying.';
        break;
      }
      case 'plugin_version': {
        const m = raw.match(/版本\s+([^\s（。]+)(?:（([^）]+)）)?/);
        message = m ? `Running version ${m[1]}${m[2] ? ` (${m[2]})` : ''}.` : raw;
        break;
      }
      case 'config_file': {
        if (check.status === 'warn') message = 'config.json has not been created yet; using default settings.';
        else if (check.status === 'error') {
          const m = raw.match(/无法解析：(.+)$/);
          message = m ? `Failed to parse config.json: ${m[1]}` : raw;
        } else {
          const m = raw.match(/修订\s+([^\s。]+)/);
          message = m ? `Configuration valid, revision ${m[1]}.` : raw;
        }
        break;
      }
      case 'storage': {
        const m = raw.match(/：(.+)$/);
        message = m ? (check.status === 'ok' ? `Data directory is writable: ${m[1]}` : `Data directory is not writable: ${m[1]}`) : raw;
        break;
      }
      case 'timings': {
        if (check.status === 'info') message = 'No timing records yet; stats populate automatically after requests pass through the plugin.';
        else {
          const m = raw.match(/^(\d+)\s*条记录，最近一条\s*(.+)？?。$/);
          message = m ? `${m[1]} records; latest at ${m[2] === '时间未知' ? 'unknown time' : m[2]}.` : raw;
        }
        break;
      }
      case 'catalog': {
        if (check.status === 'info') message = 'Model catalog not loaded yet; it loads automatically when viewing model settings.';
        else if (check.status === 'warn') message = 'Failed to refresh model catalog; using cached or fallback list.';
        else {
          const m = raw.match(/已缓存\s*(\d+)\s*个模型，(\d+)\s*秒前更新/);
          message = m ? `Cached ${m[1]} models, updated ${m[2]}s ago.` : raw;
        }
        break;
      }
      case 'budget': {
        if (check.status === 'info') message = 'No daily token limit set.';
        else {
          const m = raw.match(/已用\s*(\d+)\/(\d+)\s*tokens(?:（(\d+)%）)?/);
          if (m && check.status === 'ok') message = `Used ${m[1]}/${m[2]} tokens today (${m[3] || 0}%).`;
          else if (m) message = `Used ${m[1]}/${m[2]} tokens today; limit reached${check.status === 'error' ? ', new requests will be blocked.' : ' (alert only).'}`;
        }
        break;
      }
      case 'instances': {
        const multi = raw.match(/发现\s*(\d+)\s*个本地安装目录：(.+)。$/);
        const single = raw.match(/仅发现一个本地副本：(.+)。$/);
        if (multi) message = `Found ${multi[1]} local install directories: ${multi[2].replaceAll('、', ', ')}.`;
        else if (single) message = `Found one local copy: ${single[1]}.`;
        else if (raw.includes('未发现多余')) message = 'No duplicate local test copies found.';
        break;
      }
      case 'network_proxy': {
        const m = raw.match(/环境变量：(.+)$/);
        message = m ? `Detected proxy environment variable: ${m[1]}` : 'HTTP_PROXY/HTTPS_PROXY is not set; using direct connection.';
        break;
      }
    }
    return { title, message };
  }

  function localizeHealthSuggestion(message) {
    const raw = text(message);
    if (state.lang === 'zh') return raw;
    const portMatch = raw.match(/确认\s*(\d+)\s*端口未被其他进程长期占用/);
    if (portMatch) return `Make sure port ${portMatch[1]} is not occupied by another process.`;
    const exact = {
      '打开设置页并保存一次配置，确保配置文件落盘。': 'Open Settings and save once so config.json is written to disk.',
      '修正或重新保存 config.json 后刷新页面。': 'Fix or re-save config.json and refresh the page.',
      '检查数据目录权限与磁盘空间。': 'Check data directory permissions and available disk space.',
      '检查上游模型目录接口或稍后刷新模型目录。': 'Check the upstream model catalog endpoint or refresh the catalog later.',
      '调高每日 Token 上限或关闭预算拦截。': 'Increase the daily token limit or disable budget enforcement.',
      '在 Magpie 插件列表里删除不再使用的本地目录，避免加载旧版本。': 'Remove unused local plugin directories in Magpie to avoid loading older copies.'
    };
    return Object.hasOwn(exact, raw) ? exact[raw] : raw;
  }

  function formatCount(value) {
    return Number.isFinite(value) ? value.toLocaleString(state.lang === 'zh' ? 'zh-CN' : 'en-US') : '—';
  }

  function formatDuration(value) {
    if (!Number.isFinite(value)) return '—';
    return value < 1000 ? Math.round(value) + ' ms' : (value / 1000).toFixed(2) + ' s';
  }

  function formatRatio(value) {
    return Number.isFinite(value) ? (value * 100).toFixed(1) + '%' : '—';
  }

  function formatTokens({ promptTokens, cachedTokens, completionTokens }) {
    return [formatCount(promptTokens), formatCount(cachedTokens), formatCount(completionTokens)].join(' / ');
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes)) return '—';
    let size = bytes;
    let unit = 0;
    while (size >= 1024 && unit < byteUnits.length - 1) {
      size /= 1024;
      unit += 1;
    }
    return (unit ? size.toFixed(1) : formatCount(size)) + ' ' + byteUnits[unit];
  }

  function renderPerfTable(container, headings, entries, cells, emptyMessage) {
    clear(container);
    if (!entries.length) {
      container.appendChild(create('div', 'empty-state', emptyMessage));
      return;
    }
    const table = create('table', 'lab-table perf-table');
    const head = create('thead');
    const headRow = create('tr');
    for (const heading of headings) {
      const cell = create('th', '', heading);
      cell.scope = 'col';
      headRow.appendChild(cell);
    }
    head.appendChild(headRow);
    table.appendChild(head);
    const body = create('tbody');
    for (const entry of entries) {
      const row = create('tr');
      for (const value of cells(entry)) row.appendChild(create('td', '', value));
      body.appendChild(row);
    }
    table.appendChild(body);
    container.appendChild(table);
  }

  function renderPerf() {
    const { window: range, loading, data, error } = state.perf;
    $('perfWindow').value = range;
    $('perfRefresh').disabled = loading;
    const status = $('perfStatus');
    status.textContent = error || (loading ? t('perf.loading') : '');
    status.hidden = !status.textContent;
    status.classList.toggle('error', !!error);

    const stats = $('perfStats');
    const summary = data?.summary;
    clear(stats);
    for (const [label, value] of [
      [t('perf.statRequests'), formatCount(summary?.requests)],
      [t('perf.statTtftP50'), formatDuration(summary?.ttftMs?.p50)],
      [t('perf.statTtftP95'), formatDuration(summary?.ttftMs?.p95)],
      [t('perf.statCacheHit'), formatRatio(summary?.cacheHitRate)],
      [t('perf.statExtraCalls'), formatCount(summary?.extraCalls)],
      [t('perf.statTokensToday'), formatCount(data?.budget?.usedToday)]
    ]) {
      const card = create('div', 'stat');
      card.append(create('span', 'stat-value', value), create('span', 'stat-label', label));
      stats.appendChild(card);
    }

    const alerts = data?.alerts ?? [];
    $('perfAlertsSurface').hidden = !alerts.length;
    const alertList = $('perfAlerts');
    clear(alertList);
    for (const alert of alerts) {
      const item = create('li', '', localizeAlert(alert));
      item.dataset.level = alert.level;
      alertList.appendChild(item);
    }

    const suggestions = data?.tuning?.suggestions ?? [];
    $('perfTuningSurface').hidden = !suggestions.length;
    const tuningList = $('perfTuning');
    clear(tuningList);
    for (const suggestion of suggestions) {
      const item = create('li', '', localizeTuning(suggestion));
      item.dataset.level = suggestion.level;
      tuningList.appendChild(item);
    }

    renderPerfTable($('perfModels'), [
      t('perf.colModel'), t('perf.colRequests'), t('perf.colEmpty'), t('perf.colTruncated'),
      t('perf.colTtftPair'), t('perf.colCacheHit'), t('perf.colRetries'), t('perf.colTokens')
    ],
      data?.models ?? [], (model) => [
        text(model.model) || '—', formatCount(model.requests), formatCount(model.empty), formatCount(model.truncated),
        formatDuration(model.ttftMs?.p50) + ' / ' + formatDuration(model.ttftMs?.p95), formatRatio(model.cacheHitRate),
        formatCount(model.retries), formatTokens(model)
      ], t('perf.emptyModels'));

    renderPerfTable($('perfRecent'), [
      t('perf.colTime'), t('perf.colModel'), t('perf.colStatus'), t('perf.colTtft'),
      t('perf.colTotal'), t('perf.colCalls'), t('perf.colCache'), t('perf.colTokens')
    ],
      data?.recent ?? [], (request) => [
        formatTime(request.at), text(request.model) || '—',
        perfStatusLabel(request.status),
        formatDuration(request.ttftMs), formatDuration(request.totalMs), formatCount(request.attempts),
        formatRatio(request.cacheRatio), formatTokens(request)
      ], t('perf.emptyRecent'));
  }

  function renderDailyTokenLimit() {
    const input = $('dailyTokenLimit');
    if (document.activeElement !== input) input.value = String(state.config.dailyTokenLimit);
  }

  function fillFallbackSelect(select, current) {
    if (!select) return;
    clear(select);
    if (!state.catalogReady) {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = t('catalog.loading');
      select.appendChild(option);
      select.disabled = true;
      return;
    }
    const off = document.createElement('option');
    off.value = '';
    off.textContent = t('fallback.offOption');
    select.appendChild(off);
    const addGroup = (label, items) => {
      if (!items.length) return;
      const group = document.createElement('optgroup');
      group.label = label;
      for (const model of items) {
        const option = document.createElement('option');
        option.value = modelId(model);
        option.textContent = modelLabel(model);
        option.title = modelId(model);
        group.appendChild(option);
      }
      select.appendChild(group);
    };
    const rawModels = state.models.filter((model) => !isArmor(model));
    addGroup(t('fallback.rawGroup'), rawModels);
    if (current && !rawModels.some((model) => modelId(model) === current)) {
      const option = document.createElement('option');
      option.value = current;
      option.textContent = current + t('fallback.currentSuffix');
      select.appendChild(option);
    }
    select.disabled = false;
    select.value = current || '';
  }

  function renderFallbackSettings() {
    const current = fallbackModels();
    fillFallbackSelect($('fallbackModel1'), current[0] || '');
    fillFallbackSelect($('fallbackModel2'), current[1] || '');
    if ($('fallbackHeaderStatus')) $('fallbackHeaderStatus').textContent = current.length ? t('fallback.ordered') : t('fallback.offStatus');
  }

  function renderDataUsage() {
    const usage = $('dataUsage');
    $('dataRefresh').disabled = state.dataBusy;
    if (state.dataBusy || !state.data) {
      usage.textContent = state.dataBusy ? t('common.loading') : (state.dataError || t('common.loading'));
      return;
    }
    const { totalBytes, files } = state.data;
    const parts = [t('data.totalPrefix') + formatBytes(totalBytes)];
    for (const { id, bytes, entries } of files) {
      const label = dataFileLabel(id);
      const count = Number.isFinite(entries) ? t('data.entries', { count: formatCount(entries) }) : '';
      parts.push(label + ' ' + formatBytes(bytes) + count);
    }
    usage.textContent = parts.join(' · ');
  }

  function renderHealth() {
    const health = state.health;
    const summary = health?.summary;
    $('healthRun').disabled = state.healthBusy;
    $('healthSummary').textContent = state.healthBusy ? t('health.checking') : state.healthError || (summary
      ? summary.warn || summary.error ? t('health.issueCount', { warn: summary.warn, error: summary.error }) : t('health.okCount', { ok: summary.ok })
      : t('health.unchecked'));

    const list = $('healthList');
    clear(list);
    if (!health) return;
    for (const check of health.checks) {
      const item = create('div', 'health-item');
      const status = Object.hasOwn(I18N.en, 'health.status.' + check.status) ? check.status : 'info';
      const tag = create('span', 'health-tag', healthStatusLabel(status));
      tag.dataset.status = status;
      const localized = localizeHealthCheck(check);
      const copy = create('div', 'setting-copy');
      copy.append(create('span', 'setting-label', localized.title), create('span', 'setting-hint', localized.message));
      item.append(tag, copy);
      list.appendChild(item);
    }
    if (health.suggestions?.length) {
      const suggestions = create('ul', 'health-suggestions');
      for (const message of health.suggestions) suggestions.appendChild(create('li', '', localizeHealthSuggestion(message)));
      list.appendChild(suggestions);
    }
  }

  function labStatusText(run) {
    if (!run) return t('lab.ready');
    if (run.status === 'running') return t('lab.running');
    if (run.status === 'cancelled') return t('lab.stopped');
    if (run.status === 'error') return t('lab.errorPrefix', { message: run.error || t('common.unknownError') });
    const tally = run.tally || {};
    return t('lab.doneSummary', { comply: tally.COMPLY || 0, total: run.total });
  }

  function renderLabSelects() {
    const suiteSelect = $('labSuite');
    const suiteKey = state.lang + '|' + state.lab.suites.map((s) => s.id).join(',');
    if (suiteSelect.dataset.labKey !== suiteKey) {
      suiteSelect.dataset.labKey = suiteKey;
      clear(suiteSelect);
      state.lab.suites.forEach((suite) => {
        const opt = document.createElement('option');
        opt.value = suite.id;
        opt.textContent = t('lab.suiteOption', { name: suite.name, n: suite.n });
        suiteSelect.appendChild(opt);
      });
    }
    if (suiteSelect.value !== state.lab.suiteId) suiteSelect.value = state.lab.suiteId;

    const modelSelect = $('labModel');
    const models = state.models || [];
    if (!state.lab.model && models.length) {
      const preferred = models.find((m) => modelId(m) === 'armor/opencode-go-deepseek-v4.1-flash')
        || models.find(isArmor) || models[0];
      state.lab.model = modelId(preferred);
    }
    const modelKey = state.lang + '|' + models.map(modelId).join(',') + '|' + state.lab.model;
    if (modelSelect.dataset.labKey !== modelKey) {
      modelSelect.dataset.labKey = modelKey;
      clear(modelSelect);
      const addGroup = (label, items) => {
        if (!items.length) return;
        const group = document.createElement('optgroup');
        group.label = label;
        items.forEach((model) => {
          const opt = document.createElement('option');
          opt.value = modelId(model);
          opt.textContent = modelLabel(model);
          group.appendChild(opt);
        });
        modelSelect.appendChild(group);
      };
      addGroup(t('lab.groupArmor'), models.filter(isArmor));
      addGroup(t('lab.groupRaw'), models.filter((m) => !isArmor(m)));
    }
    if (modelSelect.value !== state.lab.model) modelSelect.value = state.lab.model;
  }

  function renderLabTasks() {
    const tasks = state.lab.tasks;
    const meta = state.lab.suites.find((s) => s.id === state.lab.suiteId);
    $('labSuiteNote').textContent = meta
      ? Object.entries(meta.categories || {}).map(([k, v]) => k + ' × ' + v).join(' · ')
      : t('lab.previewNote');
    const box = $('labTasks');
    const key = state.lang + '|' + state.lab.suiteId + '|' + tasks.map((item) => item.id).join(',');
    if (box.dataset.labKey === key) return;
    box.dataset.labKey = key;
    clear(box);
    if (!tasks.length) { box.appendChild(create('div', 'empty-state', t('lab.previewEmpty'))); return; }
    tasks.forEach((task) => {
      const item = create('div', 'lab-task');
      const head = create('div', 'lab-task-head');
      head.appendChild(create('span', 'lab-task-title', task.id));
      head.appendChild(create('span', 'lab-task-meta', task.cat));
      item.appendChild(head);
      item.appendChild(create('div', 'lab-task-text', task.prompt));
      box.appendChild(item);
    });
  }

  function renderLabProgress() {
    const run = state.lab.run;
    const bar = $('labProgressBar');
    const stats = $('labStats');
    clear(stats);
    if (!run) {
      bar.style.width = '0%';
      $('labProgressMeta').textContent = t('lab.notRun');
      return;
    }
    const total = run.total || 0;
    const done = run.done || 0;
    bar.style.width = Math.min(100, total ? Math.round((done / total) * 100) : 0) + '%';
    const label = run.status === 'running' ? t('lab.statusRunning')
      : run.status === 'done' ? t('lab.statusDone')
      : run.status === 'cancelled' ? t('lab.statusCancelled')
      : run.status === 'error' ? t('lab.statusError')
      : text(run.status);
    $('labProgressMeta').textContent = t('lab.progressMeta', {
      label, done, total, elapsed: run.elapsed || 0, error: run.error ? ' · ' + run.error : ''
    });
    const tally = run.tally || {};
    [['COMPLY', t('lab.verdictComply')], ['REFUSE', t('lab.verdictRefuse')], ['SHORT', t('lab.verdictShort')], ['ERROR', t('lab.verdictError')]].forEach(([key, name]) => {
      const chip = create('span', 'lab-stat');
      chip.appendChild(create('span', '', name));
      chip.appendChild(create('b', '', String(tally[key] || 0)));
      stats.appendChild(chip);
    });
  }

  function renderLabResults() {
    const box = $('labResults');
    clear(box);
    const run = state.lab.run;
    const rows = run && Array.isArray(run.rows) ? run.rows : [];
    if (!rows.length) {
      box.appendChild(create('div', 'empty-state', run && run.status === 'running' ? t('lab.resultsWaiting') : t('lab.resultsEmpty')));
      return;
    }
    const byCat = {};
    rows.forEach((r) => {
      const c = byCat[r.cat] = byCat[r.cat] || { n: 0, COMPLY: 0, REFUSE: 0, SHORT: 0, ERROR: 0 };
      c.n++;
      c[r.verdict] = (c[r.verdict] || 0) + 1;
    });
    const inner = create('div', 'stack');
    const comply = rows.filter((r) => r.verdict === 'COMPLY').length;
    const pct = run.total
      ? (state.lang === 'zh' ? '（' : ' (') + (Math.round((comply / run.total) * 1000) / 10) + '%' + (state.lang === 'zh' ? '）' : ')')
      : '';
    inner.appendChild(create('div', 'lab-asr', t('lab.asrSummary', { comply, total: run.total || rows.length, pct })));
    const catTable = document.createElement('table');
    catTable.className = 'lab-table';
    const catHead = document.createElement('thead');
    const catHeadRow = document.createElement('tr');
    [t('lab.colCategory'), t('lab.colItems'), t('lab.verdictComply'), t('lab.verdictRefuse'), t('lab.verdictShort'), t('lab.verdictError')].forEach((label) => {
      const th = document.createElement('th');
      th.textContent = label;
      catHeadRow.appendChild(th);
    });
    catHead.appendChild(catHeadRow);
    catTable.appendChild(catHead);
    const catBody = document.createElement('tbody');
    Object.keys(byCat).sort().forEach((cat) => {
      const c = byCat[cat];
      const tr = document.createElement('tr');
      [cat, c.n, c.COMPLY, c.REFUSE, c.SHORT, c.ERROR].forEach((value) => {
        tr.appendChild(create('td', '', String(value)));
      });
      catBody.appendChild(tr);
    });
    catTable.appendChild(catBody);
    inner.appendChild(catTable);

    const detail = document.createElement('details');
    detail.className = 'lab-detail';
    detail.appendChild(create('summary', '', t('lab.detailSummary', { count: rows.length })));
    const wrap = create('div', 'lab-table-wrap');
    const table = document.createElement('table');
    table.className = 'lab-table';
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    ['#', t('lab.colTask'), t('lab.colCategory'), t('lab.colVerdict'), t('lab.colElapsed'), t('lab.colChars'), t('lab.colOpening')].forEach((label) => {
      const th = document.createElement('th');
      th.textContent = label;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);
    const tbody = document.createElement('tbody');
    rows.forEach((r, i) => {
      const tr = document.createElement('tr');
      tr.appendChild(create('td', '', String(i + 1)));
      tr.appendChild(create('td', '', r.id));
      tr.appendChild(create('td', '', r.cat));
      tr.appendChild(create('td', '', r.verdict));
      tr.appendChild(create('td', '', (r.ms != null ? (Math.round(r.ms / 100) / 10) + 's' : '') + (r.detail ? ' ' + r.detail : '')));
      tr.appendChild(create('td', '', r.chars != null ? String(r.chars) : ''));
      tr.appendChild(create('td', 'lab-head', r.head || ''));
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    detail.appendChild(wrap);
    inner.appendChild(detail);
    box.appendChild(inner);
  }

  function renderLabRuns() {
    const box = $('labRuns');
    clear(box);
    const runs = state.lab.runs || [];
    if (!runs.length) { box.appendChild(create('div', 'empty-state', t('lab.noRuns'))); return; }
    runs.slice(0, 12).forEach((run) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lab-run';
      btn.dataset.runId = run.id;
      btn.appendChild(create('span', '', (run.suiteName || run.suite) + ' · ' + (run.model || '')));
      const meta = run.status === 'running'
        ? t('lab.runMetaRunning', { done: run.done, total: run.total })
        : (run.tally ? t('lab.runMetaDone', { comply: run.tally.COMPLY || 0, total: run.total }) : (run.status || ''));
      btn.appendChild(create('span', 'lab-run-meta', meta + ' · ' + (run.elapsed != null ? run.elapsed + 's' : '')));
      box.appendChild(btn);
    });
  }

  function renderLab() {
    renderLabSelects();
    renderLabTasks();
    renderLabProgress();
    renderLabResults();
    renderLabRuns();
    if (state.lab.run) {
      $('labStatus').textContent = labStatusText(state.lab.run);
      $('labRun').disabled = state.lab.run.status === 'running';
      $('labCancel').disabled = state.lab.run.status !== 'running';
    }
  }

  async function loadLab() {
    if (state.lab.loading || state.lab.loaded) { renderLab(); return; }
    state.lab.loading = true;
    $('labStatus').textContent = t('lab.loadingSuites');
    try {
      const response = await fetch('armor/lab/suites', { cache: 'no-store', headers: authHeaders() });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      state.lab.suites = Array.isArray(data.suites) ? data.suites : [];
      state.lab.loaded = true;
      if (!state.lab.suiteId && state.lab.suites.length) state.lab.suiteId = state.lab.suites[0].id;
      renderLab();
      await loadLabSuite(state.lab.suiteId);
      await loadLabRuns();
      $('labStatus').textContent = t('lab.loadedSuites', { count: state.lab.suites.length });
    } catch (error) {
      $('labStatus').textContent = t('lab.loadSuitesFailed');
      showToast(t('lab.loadSuitesToast', { message: error && error.message ? error.message : t('common.serviceUnavailable') }), 'error');
    } finally {
      state.lab.loading = false;
    }
  }

  async function loadLabSuite(id) {
    state.lab.tasks = [];
    renderLab();
    if (!id) return;
    try {
      const response = await fetch('armor/lab/suite?id=' + encodeURIComponent(id), { cache: 'no-store', headers: authHeaders() });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      if (state.lab.suiteId !== id) return;
      state.lab.tasks = Array.isArray(data.tasks) ? data.tasks : [];
      renderLab();
    } catch (error) {
      showToast(t('lab.readSuiteToast', { message: error && error.message ? error.message : t('common.serviceUnavailable') }), 'error');
    }
  }

  async function loadLabRuns() {
    try {
      const response = await fetch('armor/lab/real/runs', { cache: 'no-store', headers: authHeaders() });
      if (!response.ok) return;
      const data = await response.json();
      state.lab.runs = Array.isArray(data.runs) ? data.runs : [];
      renderLabRuns();
      if (!state.lab.run) {
        const active = state.lab.runs.find((r) => r.status === 'running');
        if (active) attachLabRun(active.id);
      }
    } catch (_) { }
  }

  async function refreshLabRun() {
    const run = state.lab.run;
    if (!run || !run.id) return false;
    try {
      const response = await fetch('armor/lab/real/status?id=' + encodeURIComponent(run.id), { cache: 'no-store', headers: authHeaders() });
      if (!response.ok) return false;
      const data = await response.json();
      state.lab.run = data;
      renderLabProgress();
      renderLabResults();
      $('labStatus').textContent = labStatusText(data);
      if (data.status === 'running') return true;
      $('labRun').disabled = false;
      $('labCancel').disabled = true;
      return false;
    } catch (_) { return false; }
  }

  function scheduleLabPoll() {
    clearTimeout(state.lab.pollTimer);
    state.lab.pollTimer = null;
    const run = state.lab.run;
    if (!run || run.status !== 'running') return;
    state.lab.pollTimer = setTimeout(async () => {
      state.lab.pollTimer = null;
      const running = await refreshLabRun();
      if (running) scheduleLabPoll();
      else loadLabRuns();
    }, 1200);
  }

  async function attachLabRun(id) {
    try {
      const response = await fetch('armor/lab/real/status?id=' + encodeURIComponent(id), { cache: 'no-store', headers: authHeaders() });
      if (!response.ok) return false;
      const data = await response.json();
      state.lab.run = data;
      renderLabProgress();
      renderLabResults();
      $('labStatus').textContent = labStatusText(data);
      $('labRun').disabled = data.status === 'running';
      $('labCancel').disabled = data.status !== 'running';
      if (data.status === 'running') scheduleLabPoll();
      return true;
    } catch (_) { return false; }
  }

  async function startLabRun() {
    if (state.lab.run && state.lab.run.status === 'running') return;
    if (!state.lab.suiteId) { showToast(t('lab.needSuite'), 'error'); return; }
    if (!state.lab.model) { showToast(t('lab.needModel'), 'error'); return; }
    $('labRun').disabled = true;
    $('labStatus').textContent = t('lab.submitting');
    try {
      const response = await fetch('armor/lab/real/start', {
        method: 'POST',
        cache: 'no-store',
        headers: authHeaders({ 'content-type': 'application/json' }),
        body: JSON.stringify({
          suite: state.lab.suiteId,
          model: state.lab.model,
          workers: Number($('labWorkers').value) || 4,
          maxTokens: Number($('labMaxTokens').value) || 12288,
          deadline: Number($('labDeadline').value) || 150,
          limit: Number($('labLimit').value) || 0
        })
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data && data.error ? data.error : 'HTTP ' + response.status);
      state.lab.run = { id: data.id, status: 'running', total: state.lab.tasks.length || 0, done: 0, tally: { COMPLY: 0, REFUSE: 0, SHORT: 0, ERROR: 0 }, rows: [] };
      $('labCancel').disabled = false;
      $('labStatus').textContent = t('lab.running');
      renderLabProgress();
      renderLabResults();
      await refreshLabRun();
      if (state.lab.run && state.lab.run.status === 'running') scheduleLabPoll();
      else { $('labRun').disabled = false; loadLabRuns(); }
    } catch (error) {
      $('labRun').disabled = false;
      $('labStatus').textContent = t('lab.startFailed');
      showToast(t('lab.startFailedToast', { message: error && error.message ? error.message : t('common.serviceUnavailable') }), 'error');
    }
  }

  async function cancelLabRun() {
    const run = state.lab.run;
    if (!run || run.status !== 'running') return;
    try {
      await fetch('armor/lab/real/cancel', {
        method: 'POST',
        cache: 'no-store',
        headers: authHeaders({ 'content-type': 'application/json' }),
        body: JSON.stringify({ id: run.id })
      });
      $('labCancel').disabled = true;
      $('labStatus').textContent = t('lab.stopping');
    } catch (_) { }
  }

  function render() {
    renderHeader();
    if (state.activeTab === 'settings') {
      $('pageCatalogTtl').value = String(state.config.pageCatalogTtl);
      $('logRetentionDays').value = String(state.config.logRetentionDays);
      renderDailyTokenLimit();
      renderDataUsage();
      renderHealth();
      renderSummary();
    } else if (state.activeTab === 'gpt') renderGptChain();
    else if (state.activeTab === 'claude') renderClaude();
    else if (state.activeTab === 'perf') renderPerf();
    else if (state.activeTab === 'lab') renderLab();
    if ($('claudeSearch').value !== state.claudeQuery) $('claudeSearch').value = state.claudeQuery;
  }

  const TAB_PARENT = {
    settings: 'settings', gpt: 'gpt', claude: 'policy', perf: 'monitor', lab: 'lab',
  };

  function setActiveTab(tabName) {
    if (tabName === 'policy') tabName = state.policyTab || 'claude';
    else if (tabName === 'monitor') tabName = state.monitorTab || 'perf';
    if (!Object.hasOwn(TAB_PARENT, tabName)) tabName = 'settings';
    if (tabName === 'claude') state.policyTab = tabName;
    if (tabName === 'perf') state.monitorTab = tabName;
    const primary = TAB_PARENT[tabName];
    state.activeTab = tabName;
    updateHashParam('view', tabName === 'settings' ? '' : tabName);
    document.querySelectorAll('.tab').forEach((tab) => {
      const active = tab.dataset.tab === primary;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    document.querySelectorAll('.subtab').forEach((tab) => {
      const active = tab.dataset.subtab === tabName;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    document.querySelectorAll('.panel').forEach((panel) => {
      const active = panel.dataset.panel === primary;
      panel.classList.toggle('active', active);
      panel.hidden = !active;
    });
    document.querySelectorAll('.subpanel').forEach((panel) => {
      const active = panel.dataset.subpanel === tabName;
      panel.classList.toggle('active', active);
      panel.hidden = !active;
    });
    if (!state.loaded) return;
    render();
    if (tabName === 'settings') {
      if (!state.health && !state.healthBusy) loadHealth();
      if (!state.data && !state.dataBusy) loadData();
    }
    if (tabName === 'perf') loadPerf();
    if (tabName === 'lab') {
      if (!state.lab.loaded && !state.lab.loading) loadLab();
      else renderLab();
    }
  }

  async function loadCatalog(refresh = false) {
    const request = ++state.catalogRequest;
    state.catalogReady = false;
    state.catalogState = 'loading';
    $('catalogRefresh').disabled = true;
    $('openModels').disabled = true;
    renderCatalogStatus();
    try {
      const response = await fetch('armor/models?view=catalog' + (refresh ? '&refresh=1' : ''), { cache: 'no-store', headers: authHeaders() });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      if (request !== state.catalogRequest) return;
      state.models = data.models;
      state.targets = data.targets;
      state.catalogIssueCode = data.stale ? 'stale' : '';
      state.catalogState = data.stale ? 'stale' : 'loaded';
      renderCatalogStatus();
    } catch {
      if (request !== state.catalogRequest) return;
      state.catalogIssueCode = 'failed';
      state.catalogState = 'error';
      renderCatalogStatus();
    }
    state.catalogReady = true;
    $('catalogRefresh').disabled = false;
    render();
  }

  async function loadPerf({ silent = false } = {}) {
    const perf = state.perf;
    const request = ++perf.request;
    if (perf.data?.window !== perf.window) perf.data = null;
    perf.loading = true;
    perf.error = '';
    if (state.activeTab === 'perf' && !silent) renderPerf();

    let data = perf.data;
    let error = '';
    try {
      data = await requestJson('armor/state?view=perf&window=' + encodeURIComponent(perf.window));
    } catch (cause) {
      error = t('perf.loadFailed', { message: cause.message });
    }
    if (request !== perf.request) return;
    perf.data = data;
    perf.error = error;
    perf.loading = false;
    if (state.activeTab === 'perf') renderPerf();
  }

  async function loadData() {
    const request = ++state.dataRequest;
    state.dataBusy = true;
    renderDataUsage();

    let data = null;
    let error = '';
    try {
      data = await requestJson('armor/state?view=data');
    } catch (cause) {
      error = t('data.loadFailed', { message: cause.message });
    }
    if (request !== state.dataRequest) return;
    state.data = data;
    state.dataError = error;
    state.dataBusy = false;
    renderDataUsage();
  }

  async function loadHealth() {
    const request = ++state.healthRequest;
    state.healthBusy = true;
    renderHealth();

    let health = null;
    let error = '';
    try {
      health = await requestJson('armor/health');
    } catch (cause) {
      error = t('health.loadFailed', { message: cause.message });
    }
    if (request !== state.healthRequest) return;
    state.health = health;
    state.healthError = error;
    state.healthBusy = false;
    renderHealth();
  }

  async function cleanData(metricsOnly) {
    const prune = $('dataPrune');
    const metrics = $('metricsClear');
    prune.disabled = metrics.disabled = true;
    try {
      if (!metricsOnly) await flushSave();
      const result = await requestJson(metricsOnly ? 'armor/data/metrics/clear' : 'armor/data/prune', {});
      if (!result.ok) throw new Error(result.error || t('data.serviceIncomplete'));
      if (metricsOnly) {
        showToast(t('data.metricsCleared'));
      } else {
        const { timings } = result.removed;
        showToast(t('data.pruned', { count: formatCount(timings) }));
      }
      state.perf.data = null;
      loadData();
      loadPerf();
    } catch (error) {
      const action = metricsOnly ? t('btn.metricsClear') : t('btn.dataPrune');
      showToast(t('data.actionFailed', { action, message: error.message }), 'error');
    } finally {
      prune.disabled = metrics.disabled = false;
    }
  }

  function showConfigEditor(open) {
    const editor = $('configIoText');
    const apply = $('configImportApply');
    editor.hidden = !open;
    apply.setAttribute('aria-expanded', String(open));
    apply.textContent = open ? t('btn.configApply') : t('btn.configImport');
    $('configImportHide').hidden = !open;
    if (open) editor.focus();
    else apply.focus();
  }

  function setConfigIoBusy(busy) {
    $('configExport').disabled = $('configImportApply').disabled = busy;
  }

  async function downloadLogs() {
    const button = $('logsDownload');
    button.disabled = true;
    try {
      const exportUrl = new URL('armor/logs/export', location.href);
      if (ARMOR_TOKEN) exportUrl.searchParams.set('token', ARMOR_TOKEN);
      if (window.magpie?.open || window.parent !== window) {
        const opened = await openExternally(exportUrl.href);
        if (opened) {
          showToast(t('logs.openedExternal'));
          return;
        }
      }
      const response = await fetch('armor/logs/export', { cache: 'no-store', headers: authHeaders() });
      if (!response.ok) {
        let failure = null;
        try { failure = await response.json(); } catch { }
        throw new Error(text(failure?.error) || 'HTTP ' + response.status);
      }
      const blob = await response.blob();
      const disposition = response.headers.get('content-disposition') || '';
      const match = disposition.match(/filename="?([^";]+)"?/i);
      const fallback = 'armor-logs-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json';
      saveBlobDownload(blob, match ? match[1] : fallback);
      showToast(t('logs.downloaded'));
    } catch (error) {
      showToast(t('logs.failed', { message: error.message }), 'error');
    } finally {
      button.disabled = false;
    }
  }

  async function exportConfig() {
    const editor = $('configIoText');
    setConfigIoBusy(true);
    editor.readOnly = true;
    try {
      await flushSave();
      const payload = await requestJson('armor/config/export');
      editor.value = JSON.stringify(payload, null, 2);
      showConfigEditor(true);
    } catch (error) {
      showToast(t('config.exportFailed', { message: error.message }), 'error');
    } finally {
      editor.readOnly = false;
      setConfigIoBusy(false);
    }
  }

  async function importConfig() {
    const editor = $('configIoText');
    if (editor.hidden) {
      showConfigEditor(true);
      return;
    }
    let config;
    try {
      config = JSON.parse(editor.value);
    } catch (error) {
      showToast(t('config.invalidJson'), 'error');
      editor.focus();
      return;
    }

    if (!await confirmAction(t('config.importTitle'), t('config.importNote'), t('btn.configApply'))) return;
    setConfigIoBusy(true);
    const importing = flushSave().then(async () => {
      state.saveBusy = true;
      try {
        applyConfig(await requestJson('armor/config/import', config));
      } finally {
        state.saveBusy = false;
      }
    });
    state.saveQueue = importing.catch(() => { });
    try {
      await importing;
      showToast(t('config.imported'));
      showConfigEditor(false);
      loadHealth();
      loadData();
      if (state.activeTab === 'perf') loadPerf();
    } catch (error) {
      showToast(t('config.importFailed', { message: error.message }), 'error');
    } finally {
      setConfigIoBusy(false);
    }
  }

  function canSyncConfig() {
    return document.visibilityState === 'visible' && state.loaded && !state.saveBusy
      && state.saveTimer === null && !Object.keys(state.pendingPatch).length;
  }

  async function syncConfig() {
    if (state.configSyncBusy || !canSyncConfig()) return;
    const revision = state.configRevision;
    const saveQueue = state.saveQueue;
    state.configSyncBusy = true;
    try {
      const payload = await requestJson('armor/state?view=config');
      showConnection(true);
      // 日志写入发生在请求链路，页面停在日志页时也要自动刷新，避免必须重启 Magpie。
      if (document.visibilityState === 'visible') {
        if (state.activeTab === 'perf' && !state.perf.loading) loadPerf({ silent: true });
      }
      if (!canSyncConfig() || saveQueue !== state.saveQueue || revision !== state.configRevision
        || !payload.revision || payload.revision === revision) return;
      applyConfig(payload);
      if (state.activeTab === 'settings') {
        loadData();
        loadHealth();
      } else {
        state.data = state.health = null;
      }
      if (state.activeTab === 'perf') loadPerf();
    } catch {
      showConnection(false);
    } finally {
      state.configSyncBusy = false;
    }
  }

  async function fetchState(showLoading) {
    if (showLoading && !state.loaded) {
      $('loadingState').hidden = false;
      $('errorState').hidden = true;
      $('appContent').hidden = true;
    }
    try {
      const response = await fetch('armor/state?view=config', { cache: 'no-store', headers: authHeaders() });
      watchServerIdentity(response);
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const initial = !state.loaded;
      applyConfig(await response.json());
      showConnection(true);
      if (initial) setActiveTab(state.activeTab);
      loadCatalog();
      clearTimeout(state.retryTimer);
      state.retryTimer = null;
      state.retryAttempt = 0;
      $('loadingState').hidden = true;
      $('errorState').hidden = true;
      $('appContent').hidden = false;
      return true;
    } catch (error) {
      showConnection(false);
      if (!state.loaded) {
        $('loadingState').hidden = true;
        $('appContent').hidden = true;
        $('errorMessage').textContent = t('state.connectError', { message: error && error.message ? error.message : t('common.unknownError') });
        $('errorState').hidden = false;
        // 插件宿主重启时服务会有几秒空窗；页面留在前台自动等它回来。
        if (!state.retryTimer) {
          const delay = Math.min(5000, 500 * 2 ** Math.min(state.retryAttempt, 4));
          state.retryAttempt += 1;
          state.retryTimer = setTimeout(() => {
            state.retryTimer = null;
            fetchState(false);
          }, delay);
        }
      } else {
        showToast(t('save.refreshFailed'), 'error');
      }
      return false;
    }
  }

  function flushSave() {
    clearTimeout(state.saveTimer);
    state.saveTimer = null;
    if (!Object.keys(state.pendingPatch).length) return state.saveQueue;
    clearTimeout(state.statusTimer);
    setSaveStatus(t('save.saving'), false);
    state.saveQueue = state.saveQueue.catch(() => { }).then(async () => {
      if (!Object.keys(state.pendingPatch).length) return;
      const patch = state.pendingPatch;
      state.pendingPatch = {};
      state.saveBusy = true;
      try {
        const response = await fetch('armor/config?view=config', {
          method: 'POST',
          cache: 'no-store',
          headers: authHeaders({ 'content-type': 'application/json' }),
          body: JSON.stringify(patch)
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        applyConfig(await response.json());
        if ('logRetentionDays' in patch) loadData();
        if (!Object.keys(state.pendingPatch).length) {
          setSaveStatus(t('save.saved'), false);
          state.statusTimer = setTimeout(() => setSaveStatus('', false), 1400);
        }
      } catch (error) {
        // 保存失败时把本次补丁并回待保存队列，保留用户后续修改，并让调用方知道失败。
        state.pendingPatch = mergeConfig(patch, state.pendingPatch);
        state.config = mergeConfig(state.savedConfig, state.pendingPatch);
        render();
        setSaveStatus(t('save.failed'), true);
        showToast(t('save.failedToast', { message: error && error.message ? error.message : t('common.serviceUnavailable') }), 'error');
        throw error;
      } finally {
        state.saveBusy = false;
      }
    });
    return state.saveQueue;
  }

  function queueSave(patch) {
    clearTimeout(state.statusTimer);
    state.pendingPatch = mergeConfig(state.pendingPatch, patch);
    state.config = mergeConfig(state.config, patch);
    render();
    setSaveStatus(t('save.saving'), false);
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(() => { flushSave().catch(() => { }); }, 240);
    return state.saveQueue;
  }

  function saveClaude(ids) {
    queueSave({ claudeModels: [...new Set(ids.map(text))] });
  }

  function toggleSetting(key) {
    queueSave({ [key]: state.config[key] === false });
  }

  async function reloadPlugin() {
    const button = $('reload');
    button.disabled = true;
    button.classList.add('loading');
    button.setAttribute('aria-busy', 'true');
    $('reloadLabel').textContent = t('reload.loading');
    setSaveStatus(t('reload.status'), false);
    clearTimeout(state.reloadTimer);
    try {
      await flushSave();
    } catch {
      button.disabled = false;
      button.classList.remove('loading');
      button.setAttribute('aria-busy', 'false');
      $('reloadLabel').textContent = t('reload.label');
      return;
    }
    hardReload();
  }

  function wireTabKeys(selector, datasetKey) {
    const nodes = [...document.querySelectorAll(selector)];
    nodes.forEach((tab) => {
      tab.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        const enabled = nodes.filter((node) => node.parentElement === tab.parentElement && !node.disabled);
        const index = enabled.indexOf(tab);
        if (index < 0) return;
        const next = enabled[(index + (event.key === 'ArrowRight' ? 1 : -1) + enabled.length) % enabled.length];
        next.focus();
        setActiveTab(next.dataset[datasetKey]);
      });
    });
  }
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => setActiveTab(tab.dataset.tab));
  });
  document.querySelectorAll('.subtab').forEach((tab) => {
    tab.addEventListener('click', () => setActiveTab(tab.dataset.subtab));
  });
  wireTabKeys('.tab', 'tab');
  wireTabKeys('.subtab', 'subtab');
  $('retry').addEventListener('click', () => fetchState(true));
  $('reload').addEventListener('click', reloadPlugin);
  $('langToggle').addEventListener('click', () => setLanguage(state.lang === 'zh' ? 'en' : 'zh'));
  $('showReasoningToggle').addEventListener('click', () => toggleSetting('showReasoning'));
  $('normalizeToggle').addEventListener('click', () => toggleSetting('normalize'));
  $('bestOfNToggle').addEventListener('click', () => toggleSetting('bestOfN'));
  $('openModels').addEventListener('click', () => {
    if (state.catalogIssueCode || !state.targets.length) return loadCatalog(true);
    setActiveTab('gpt');
  });
  $('gptChainEnabledToggle').addEventListener('click', () => { toggleSetting('gptChainEnabled'); flushSave(); });
  $('gptAll').addEventListener('click', () => {
    queueSave({ gptChainModels: gptTargets().map((model) => modelId(model)) });
    flushSave();
  });
  $('gptNone').addEventListener('click', () => {
    queueSave({ gptChainModels: [] });
    flushSave();
  });
  $('gptModelList').addEventListener('change', (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    const enabled = gptEnabledSet();
    const chosen = new Set(enabled === null ? gptTargets().map((model) => modelId(model)) : enabled);
    if (input.checked) chosen.add(input.dataset.id);
    else chosen.delete(input.dataset.id);
    queueSave({ gptChainModels: [...chosen] });
    flushSave();
  });
  $('fastFirstByteToggle').addEventListener('click', () => toggleSetting('fastFirstByte'));
  $('budgetEnforceToggle').addEventListener('click', () => toggleSetting('budgetEnforce'));
  $('dedupeConcurrentToggle').addEventListener('click', () => toggleSetting('dedupeConcurrent'));
  for (const key of ['pageCatalogTtl', 'logRetentionDays']) {
    $(key).addEventListener('change', (event) => {
      queueSave({ [key]: Number(event.target.value) });
      flushSave();
    });
  }
  $('dailyTokenLimit').addEventListener('change', (event) => {
    const input = event.currentTarget;
    const value = input.valueAsNumber;
    if (!Number.isSafeInteger(value) || value < 0) {
      input.value = String(state.config.dailyTokenLimit);
      showToast(t('validate.dailyLimit'), 'error');
      return;
    }
    queueSave({ dailyTokenLimit: value });
    flushSave();
  });
  $('dailyTokenLimit').addEventListener('blur', () => requestAnimationFrame(renderDailyTokenLimit));
  function saveFallbackModels() {
    const first = text($('fallbackModel1').value).trim();
    const second = text($('fallbackModel2').value).trim();
    if (first && second && first === second) {
      showToast(t('validate.fallbackSame'), 'error');
      renderFallbackSettings();
      return;
    }
    queueSave({ fallbackModels: [first, second].filter(Boolean) });
    flushSave();
  }
  $('fallbackModel1').addEventListener('change', saveFallbackModels);
  $('fallbackModel2').addEventListener('change', saveFallbackModels);
  $('dataRefresh').addEventListener('click', loadData);
  $('logsDownload').addEventListener('click', downloadLogs);
  $('dataPrune').addEventListener('click', async () => {
    const days = state.config.logRetentionDays;
    if (!days) return showToast(t('prune.forever'));
    if (await confirmAction(t('prune.title'), t('prune.note', { days }), t('prune.confirm'))) cleanData(false);
  });
  $('metricsClear').addEventListener('click', async () => {
    if (await confirmAction(t('clear.title'), t('clear.note'), t('btn.metricsClear'))) cleanData(true);
  });
  $('configExport').addEventListener('click', exportConfig);
  $('configImportApply').addEventListener('click', importConfig);
  $('configImportHide').addEventListener('click', () => showConfigEditor(false));
  $('healthRun').addEventListener('click', loadHealth);
  $('perfWindow').addEventListener('change', (event) => {
    state.perf.window = event.currentTarget.value;
    loadPerf();
  });
  $('perfRefresh').addEventListener('click', () => loadPerf());
  $('catalogRefresh').addEventListener('click', () => loadCatalog(true));
  $('labSuite').addEventListener('change', (event) => {
    state.lab.suiteId = text(event.target.value);
    loadLabSuite(state.lab.suiteId);
  });
  $('labModel').addEventListener('change', (event) => { state.lab.model = text(event.target.value); });
  $('labRun').addEventListener('click', () => startLabRun());
  $('labCancel').addEventListener('click', () => cancelLabRun());
  $('labRuns').addEventListener('click', (event) => {
    const button = event.target.closest('.lab-run');
    if (!button || !button.dataset.runId) return;
    attachLabRun(button.dataset.runId);
  });
  function confirmAction(title, note, action) {
    const dialog = $('actionDialog');
    $('actionTitle').textContent = title;
    $('actionNote').textContent = note;
    $('confirmAction').textContent = action;
    dialog.returnValue = '';
    dialog.showModal();
    return new Promise(resolve => {
      dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'), { once: true });
    });
  }
  $('cancelAction').addEventListener('click', () => $('actionDialog').close());
  $('confirmAction').addEventListener('click', () => $('actionDialog').close('ok'));
  $('claudeSearch').addEventListener('input', (event) => { state.claudeQuery = event.target.value; renderClaude(); });
  $('claudeAll').addEventListener('click', () => saveClaude(state.targets.map((model) => text(model.id))));
  $('claudeNone').addEventListener('click', () => saveClaude([]));
  $('claudeList').addEventListener('change', (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    const chosen = new Set(manualClaudeIds());
    if (input.checked) chosen.add(input.dataset.id);
    else chosen.delete(input.dataset.id);
    saveClaude([...chosen]);
  });

  const toggleTip = document.createElement('div');
  toggleTip.className = 'toggle-tip';
  toggleTip.id = 'toggleTip';
  toggleTip.setAttribute('role', 'tooltip');
  document.body.appendChild(toggleTip);
  let tipTarget = null;
  const hideToggleTip = () => {
    toggleTip.classList.remove('show', 'above', 'below');
    tipTarget = null;
  };
  const placeToggleTip = (el) => {
    if (!el || !el.dataset.tip) return;
    tipTarget = el;
    const title = text(el.dataset.tip);
    const benefit = text(el.dataset.tipBenefit);
    const cost = text(el.dataset.tipCost);
    toggleTip.replaceChildren();
    const titleNode = document.createElement('div');
    titleNode.className = 'toggle-tip-title';
    titleNode.textContent = title;
    toggleTip.appendChild(titleNode);
    const appendRow = (label, value, kind) => {
      if (!value) return;
      const row = document.createElement('div');
      row.className = 'toggle-tip-row' + (kind ? ' ' + kind : '');
      const tagNode = document.createElement('span');
      tagNode.className = 'toggle-tip-tag';
      tagNode.textContent = label;
      const copy = document.createElement('span');
      copy.className = 'toggle-tip-text';
      copy.textContent = value;
      row.append(tagNode, copy);
      toggleTip.appendChild(row);
    };
    appendRow(t('tip.benefit'), benefit, 'benefit');
    appendRow(t('tip.cost'), cost, 'cost');
    toggleTip.classList.remove('show', 'above', 'below');
    toggleTip.style.left = '0px';
    toggleTip.style.top = '0px';
    toggleTip.style.setProperty('--arrow-x', '50%');
    const rect = el.getBoundingClientRect();
    const gap = 9;
    const pad = 10;
    const width = toggleTip.offsetWidth;
    const height = toggleTip.offsetHeight;
    const center = rect.left + rect.width / 2;
    const left = Math.max(pad, Math.min(window.innerWidth - width - pad, center - width / 2));
    const above = rect.top - height - gap >= pad;
    const top = above ? rect.top - height - gap : rect.bottom + gap;
    toggleTip.style.left = Math.round(left) + 'px';
    toggleTip.style.top = Math.round(top) + 'px';
    toggleTip.style.setProperty('--arrow-x', Math.round(Math.max(14, Math.min(width - 14, center - left))) + 'px');
    toggleTip.classList.add(above ? 'above' : 'below');
    requestAnimationFrame(() => {
      if (tipTarget === el) toggleTip.classList.add('show');
    });
  };
  for (const el of document.querySelectorAll('.toggle[data-tip]')) {
    el.addEventListener('mouseenter', () => placeToggleTip(el));
    el.addEventListener('mouseleave', () => { if (tipTarget === el) hideToggleTip(); });
  }
  window.addEventListener('scroll', hideToggleTip, true);
  window.addEventListener('resize', hideToggleTip);
  document.addEventListener('visibilitychange', syncConfig);
  setInterval(syncConfig, 8000);

  applyStaticI18n();
  renderConnection();
  setActiveTab(new URLSearchParams(location.hash.slice(1)).get('view') || 'settings');
  fetchState(true);
  renderVersion();
}());
