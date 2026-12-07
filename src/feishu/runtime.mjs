// @ts-check

/**
 * 平台无关的模型信息（由各 Runtime 转换而来，禁止原生 Model 对象泄漏到飞书层）。
 *
 * @typedef {object} RuntimeModel
 * @property {string} provider
 * @property {string} id
 * @property {string} [name]
 * @property {boolean} [supportsImage] 该模型是否支持图片输入
 *
 * @typedef {object} ConversationStatus
 * @property {string} cwd
 * @property {boolean} hasActiveRun
 * @property {boolean} activeStopped
 *
 * @typedef {object} ContextUsage
 * @property {number | null} tokens
 * @property {number | null} contextWindow
 * @property {number | null} percent
 *
 * @typedef {{ status: "stopped", message: string, body: string }
 *   | { status: "not_running", message: string }
 *   | { status: "stale", message: string }
 *   | { status: "failed", message: string }} StopConversationResult
 *
 * @typedef {object} ConversationTimeouts
 * @property {number} [promptNotifySec] Seconds before a long-running turn sends a non-fatal notice (0 disables).
 * @property {number} [promptTimeoutSec] Hard prompt timeout in seconds; 0 waits indefinitely.
 *
 * @typedef {object} ConversationRuntime
 * @property {(key: string, userText: string, onReply: (text: string) => Promise<void>, onDelta?: (delta: string) => void) => Promise<void>} prompt
 * @property {(key: string, userText: string, images: import("./attachments.mjs").FeishuImageInput[], onReply: (text: string) => Promise<void>, status?: import("./reply-card.mjs").ReplyCardSink, onDelta?: (delta: string) => void) => Promise<void>} promptWithImages
 * @property {(key: string) => ConversationStatus} getStatus
 * @property {(key: string) => Promise<string>} getActualModel
 * @property {(key: string) => Promise<import("./thinking.mjs").ThinkingStatus>} getThinkingStatus
 * @property {(key: string) => Promise<ContextUsage | null>} getContextStatus
 * @property {(key: string, onReply: (text: string) => Promise<void>, runId?: string) => Promise<StopConversationResult>} stopConversation
 * @property {(key: string, onReply: (text: string) => Promise<void>) => Promise<void>} newConversation
 * @property {(key: string, scope: import("./cards.mjs").ResumeScope, page: number) => Promise<import("./cards.mjs").ResumeSessionPage>} listResumeSessions
 * @property {(key: string, sessionRef: string, onReply: (text: string) => Promise<void>) => Promise<void>} resumeConversation
 * @property {(key: string, provider: string, modelId: string, onReply: (text: string) => Promise<void>) => Promise<void>} selectModel
 * @property {(key: string, level: string, onReply: (text: string) => Promise<void>) => Promise<void>} selectThinkingLevel
 * @property {(key: string) => string} getWorkspace
 * @property {(key: string, workspaceInput: string | undefined, onReply: (text: string) => Promise<void>) => Promise<void>} switchWorkspace
 * @property {() => Promise<RuntimeModel[]>} getAvailableModels
 * @property {(key: string) => Promise<RuntimeModel | undefined>} getSelectedModel
 * @property {() => void} resetMemory
 */
export {};
