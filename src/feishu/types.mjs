// @ts-check

/**
 * @typedef {"feishu" | "lark"} Domain
 * @typedef {"open" | "mention"} GroupPolicy
 *
 * @typedef {object} FeishuConfig
 * @property {string} appId
 * @property {string} appSecret
 * @property {Domain} domain
 * @property {GroupPolicy} groupPolicy
 * @property {string[]} [groupKeywords] 群聊关键词触发（与 mention 叠加），去空白后不区分大小写。
 * @property {boolean} [groupAlsoOnReply] 回复 bot 消息时触发，无需 @。
 * @property {boolean} [ignoreBotMessages] 是否忽略 sender_type=bot 的消息。
 * @property {"zh" | "en"} [language]
 * @property {string} [reactEmoji]
 * @property {boolean} [autoStart]
 * @property {number} [promptNotifySec] 长任务提示阈值（秒，0 关闭）。
 * @property {number} [promptTimeoutSec] 任务硬超时（秒，0 不限制）。
 * @property {boolean} [parseInteractiveCards]
 * @property {boolean} [includeQuotedMessage]
 * @property {number} [quotedMessageMaxChars]
 * @property {number} [sendMaxRetries]
 * @property {boolean} [streamingReply]
 * @property {number} [streamPrintFrequencyMs]
 * @property {number} [streamPrintStep]
 * @property {number} [streamPushIntervalMs]
 * @property {number} [streamFlushMs]
 * @property {number} [streamMinChars]
 * @property {number} [streamFirstFlushMs]
 * @property {number} [streamMaxBodyChars]
 *
 * @typedef {object} ModelSelection
 * @property {string} provider
 * @property {string} id
 * @property {string} [thinkingLevel]
 *
 * @typedef {object} FeishuState
 * @property {Record<string, string>} sessions
 * @property {Record<string, ModelSelection>} [models]
 * @property {Record<string, string>} [workspaces]
 *
 * @typedef {object} FeishuRoute
 * @property {string} sessionKey
 * @property {string} [sessionId]
 * @property {string} chatId
 * @property {"p2p" | "group"} chatType
 * @property {string} [threadMessageId]
 * @property {string} lastMessageId
 * @property {number} updatedAt
 *
 * @typedef {FeishuRoute & {
 *   jobId: string,
 *   jobName?: string,
 *   createdAt: number,
 * }} FeishuJobRoute
 *
 * @typedef {object} FeishuBridgeState
 * @property {1} version
 * @property {Record<string, FeishuRoute>} routes
 * @property {Record<string, FeishuJobRoute>} jobs
 * @property {Record<string, number>} sent
 *
 * @typedef {object} FeishuMessage
 * @property {string} messageId
 * @property {string} chatId
 * @property {"p2p" | "group"} chatType
 * @property {"p2p" | "group" | "topic"} [chatMode]
 * @property {string} senderOpenId
 * @property {string} msgType
 * @property {string} content
 * @property {string} [rootId]
 * @property {string} [parentId]
 * @property {string} [threadId]
 * @property {unknown[]} [mentions]
 *
 * @typedef {object} FeishuAttachment
 * @property {"image" | "file"} kind
 * @property {string} fileKey
 * @property {string} [fileName]
 *
 * @typedef {object} FeishuCardAction
 * @property {string} messageId
 * @property {string} [chatId]
 * @property {string} operatorOpenId
 * @property {string} [token]
 * @property {unknown} value
 *
 * @typedef {object} FeishuCopyMarkdownAction
 * @property {string} copySourceId
 *
 * @typedef {"not configured" | "connecting" | "connected" | "owned" | "bot unavailable" | "disconnected"} FeishuStatus
 *
 * @typedef {object} ParsedMessageInput
 * @property {string} text
 * @property {FeishuAttachment[]} attachments
 * @property {string} [source]
 */
export {};
