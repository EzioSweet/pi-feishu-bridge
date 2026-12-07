// @ts-check
import { existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync, rmSync, renameSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { parseGroupKeywords } from "./group-trigger.mjs";
import { applyRuntimeOverrides, getRuntimeOverrides } from "./runtime-config.mjs";
export const ROOT_DIR = join(homedir(), ".pi", "agent", "feishu");
// ---------- Pi 数据文件路径 ----------
export const CONFIG_PI_PATH = join(ROOT_DIR, "config.pi.json");
export const STATE_PI_PATH = join(ROOT_DIR, "state.pi.json");
export const BRIDGE_PI_PATH = join(ROOT_DIR, "bridge.pi.json");
export const DEDUPE_PI_PATH = join(ROOT_DIR, "dedupe.pi.json");
export const DEBUG_PI_LOG_PATH = join(ROOT_DIR, "debug.pi.log");
export const DAEMON_LOG_PATH = join(ROOT_DIR, "daemon.log");
// ---------- 兼容旧引用（等价于 Pi 版） ----------
export const CONFIG_PATH = CONFIG_PI_PATH;
export const STATE_PATH = STATE_PI_PATH;
export const BRIDGE_PATH = BRIDGE_PI_PATH;
export const DEDUPE_PATH = DEDUPE_PI_PATH;
export const DEBUG_LOG_PATH = DEBUG_PI_LOG_PATH;
export const CHILD_SESSION_ENV = "PI_FEISHU_CHILD_SESSION";
/** @type {Partial<import("./types.mjs").FeishuConfig>} */
export const DEFAULT_CONFIG = {
    domain: "feishu",
    groupPolicy: "open",
    groupKeywords: [],
    groupAlsoOnReply: false,
    ignoreBotMessages: true,
    language: "zh",
    reactEmoji: "Get",
    autoStart: true,
    parseInteractiveCards: true,
    includeQuotedMessage: true,
    quotedMessageMaxChars: 8000,
    promptNotifySec: 180,
    promptTimeoutSec: 0,
    sendMaxRetries: 2,
    streamingReply: true,
    // CardKit 客户端逐字打印
    streamPrintFrequencyMs: 50,
    streamPrintStep: 1,
    streamPushIntervalMs: 120,
    // 兼容旧 message.patch 参数（CardKit 路径基本忽略）
    streamFlushMs: 350,
    streamFirstFlushMs: 50,
    streamMinChars: 8,
    streamMaxBodyChars: 12000,
};
/** @returns {void} */
export function ensureRoot() {
    mkdirSync(ROOT_DIR, { recursive: true });
    migrateLegacyFiles();
}
/**
 * 旧版本文件不带 `.pi` 后缀；首次运行新版本时将其改名，
 * 避免丢失已有配置/会话绑定。
 */
function migrateLegacyFiles() {
    migrateFile("state.json", STATE_PI_PATH);
    migrateFile("config.json", CONFIG_PI_PATH);
    migrateFile("bridge.json", BRIDGE_PI_PATH);
    migrateFile("dedupe.json", DEDUPE_PI_PATH);
}
function migrateFile(legacyName, targetPath) {
    const legacyPath = join(ROOT_DIR, legacyName);
    if (!existsSync(legacyPath) || existsSync(targetPath))
        return;
    try {
        renameSync(legacyPath, targetPath);
    }
    catch { }
}
/**
 * @template T
 * @param {string} path
 * @param {T} fallback
 * @returns {T}
 */
export function readJson(path, fallback) {
    if (!existsSync(path))
        return fallback;
    try {
        return JSON.parse(readFileSync(path, "utf8"));
    }
    catch {
        return fallback;
    }
}
/** @param {string} path @param {unknown} value @returns {void} */
export function writeJson(path, value) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
    try {
        chmodSync(path, 0o600);
    }
    catch { }
}
/** @param {string} path @returns {void} */
export function removePath(path) {
    rmSync(path, { recursive: true, force: true });
}
function parseBool(value, fallback) {
    if (typeof value === "boolean")
        return value;
    if (typeof value === "string") {
        const v = value.trim().toLowerCase();
        if (["1", "true", "yes", "on"].includes(v))
            return true;
        if (["0", "false", "no", "off"].includes(v))
            return false;
    }
    return fallback;
}
function parsePositiveInt(value, fallback) {
    const n = typeof value === "number" ? value : typeof value === "string" ? Number.parseInt(value, 10) : NaN;
    if (!Number.isFinite(n) || n <= 0)
        return fallback;
    return Math.floor(n);
}
function parseEnvSeconds(value) {
    if (!value)
        return undefined;
    const seconds = Number.parseInt(value, 10);
    return Number.isFinite(seconds) && seconds >= 0 ? seconds : undefined;
}
function numberOr(value, fallback) {
    return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;
}
function applyRuntimeDefaults(cfg) {
    return {
        ...cfg,
        groupKeywords: Array.isArray(cfg.groupKeywords)
            ? parseGroupKeywords(cfg.groupKeywords)
            : (cfg.groupKeywords ?? DEFAULT_CONFIG.groupKeywords),
        groupAlsoOnReply: cfg.groupAlsoOnReply ?? DEFAULT_CONFIG.groupAlsoOnReply,
        ignoreBotMessages: cfg.ignoreBotMessages ?? DEFAULT_CONFIG.ignoreBotMessages,
        parseInteractiveCards: cfg.parseInteractiveCards ?? DEFAULT_CONFIG.parseInteractiveCards,
        includeQuotedMessage: cfg.includeQuotedMessage ?? DEFAULT_CONFIG.includeQuotedMessage,
        quotedMessageMaxChars: cfg.quotedMessageMaxChars ?? DEFAULT_CONFIG.quotedMessageMaxChars,
        promptNotifySec: numberOr(cfg.promptNotifySec, DEFAULT_CONFIG.promptNotifySec),
        promptTimeoutSec: numberOr(cfg.promptTimeoutSec, DEFAULT_CONFIG.promptTimeoutSec),
        sendMaxRetries: cfg.sendMaxRetries ?? DEFAULT_CONFIG.sendMaxRetries,
        streamingReply: cfg.streamingReply ?? DEFAULT_CONFIG.streamingReply,
        streamPrintFrequencyMs: cfg.streamPrintFrequencyMs ?? DEFAULT_CONFIG.streamPrintFrequencyMs,
        streamPrintStep: cfg.streamPrintStep ?? DEFAULT_CONFIG.streamPrintStep,
        streamPushIntervalMs: cfg.streamPushIntervalMs ?? DEFAULT_CONFIG.streamPushIntervalMs,
        streamFlushMs: cfg.streamFlushMs ?? DEFAULT_CONFIG.streamFlushMs,
        streamFirstFlushMs: cfg.streamFirstFlushMs ?? DEFAULT_CONFIG.streamFirstFlushMs,
        streamMinChars: cfg.streamMinChars ?? DEFAULT_CONFIG.streamMinChars,
        streamMaxBodyChars: cfg.streamMaxBodyChars ?? DEFAULT_CONFIG.streamMaxBodyChars,
    };
}
/** @returns {import("./types.mjs").FeishuConfig | undefined} */
export function loadConfig() {
    const base = loadBaseConfig();
    if (!base)
        return undefined;
    // runtime-overrides 覆盖 env/config 中的白名单字段（热更新 + 落盘）
    return applyRuntimeOverrides(base, getRuntimeOverrides());
}
/** 不含 runtime overrides 的基础配置（env 或 config.json） */
/** @returns {import("./types.mjs").FeishuConfig | undefined} */
export function loadBaseConfig() {
    const env = (name) => process.env[`FEISHU_${name}`];
    const envAppId = env("APP_ID")?.trim();
    const envSecret = env("APP_SECRET")?.trim();
    if (envAppId && envSecret) {
        return applyRuntimeDefaults({
            appId: envAppId,
            appSecret: envSecret,
            domain: env("DOMAIN") || DEFAULT_CONFIG.domain,
            groupPolicy: env("GROUP_POLICY") || DEFAULT_CONFIG.groupPolicy,
            groupKeywords: parseGroupKeywords(env("GROUP_KEYWORDS")),
            groupAlsoOnReply: parseBool(env("GROUP_ALSO_ON_REPLY"), DEFAULT_CONFIG.groupAlsoOnReply),
            ignoreBotMessages: parseBool(env("IGNORE_BOT_MESSAGES"), DEFAULT_CONFIG.ignoreBotMessages),
            language: env("LANGUAGE") || DEFAULT_CONFIG.language,
            reactEmoji: env("REACT_EMOJI") || DEFAULT_CONFIG.reactEmoji,
            autoStart: env("AUTO_START") ? env("AUTO_START") !== "0" : DEFAULT_CONFIG.autoStart,
            parseInteractiveCards: parseBool(env("PARSE_INTERACTIVE_CARDS"), DEFAULT_CONFIG.parseInteractiveCards),
            includeQuotedMessage: parseBool(env("INCLUDE_QUOTED_MESSAGE"), DEFAULT_CONFIG.includeQuotedMessage),
            quotedMessageMaxChars: parsePositiveInt(env("QUOTED_MESSAGE_MAX_CHARS"), DEFAULT_CONFIG.quotedMessageMaxChars),
            promptNotifySec: parseEnvSeconds(env("PROMPT_NOTIFY_SEC")) ?? DEFAULT_CONFIG.promptNotifySec,
            promptTimeoutSec: parseEnvSeconds(env("PROMPT_TIMEOUT_SEC")) ?? DEFAULT_CONFIG.promptTimeoutSec,
            sendMaxRetries: parsePositiveInt(env("SEND_MAX_RETRIES"), DEFAULT_CONFIG.sendMaxRetries),
            streamingReply: parseBool(env("STREAMING_REPLY"), DEFAULT_CONFIG.streamingReply),
            streamPrintFrequencyMs: parsePositiveInt(env("STREAM_PRINT_FREQUENCY_MS"), DEFAULT_CONFIG.streamPrintFrequencyMs),
            streamPrintStep: parsePositiveInt(env("STREAM_PRINT_STEP"), DEFAULT_CONFIG.streamPrintStep),
            streamPushIntervalMs: parsePositiveInt(env("STREAM_PUSH_INTERVAL_MS"), DEFAULT_CONFIG.streamPushIntervalMs),
            streamFlushMs: parsePositiveInt(env("STREAM_FLUSH_MS"), DEFAULT_CONFIG.streamFlushMs),
            streamFirstFlushMs: parsePositiveInt(env("STREAM_FIRST_FLUSH_MS"), DEFAULT_CONFIG.streamFirstFlushMs),
            streamMinChars: parsePositiveInt(env("STREAM_MIN_CHARS"), DEFAULT_CONFIG.streamMinChars),
            streamMaxBodyChars: parsePositiveInt(env("STREAM_MAX_BODY_CHARS"), DEFAULT_CONFIG.streamMaxBodyChars),
        });
    }
    if (!existsSync(CONFIG_PI_PATH))
        return undefined;
    /** @type {Partial<import("./types.mjs").FeishuConfig>} */
    const cfg = readJson(CONFIG_PI_PATH, {});
    if (!cfg.appId || !cfg.appSecret)
        return undefined;
    return applyRuntimeDefaults({
        appId: cfg.appId,
        appSecret: cfg.appSecret,
        domain: cfg.domain || DEFAULT_CONFIG.domain,
        groupPolicy: cfg.groupPolicy || DEFAULT_CONFIG.groupPolicy,
        groupKeywords: parseGroupKeywords(cfg.groupKeywords),
        groupAlsoOnReply: parseBool(cfg.groupAlsoOnReply, DEFAULT_CONFIG.groupAlsoOnReply),
        ignoreBotMessages: parseBool(cfg.ignoreBotMessages, DEFAULT_CONFIG.ignoreBotMessages),
        language: cfg.language || DEFAULT_CONFIG.language,
        reactEmoji: cfg.reactEmoji || DEFAULT_CONFIG.reactEmoji,
        autoStart: cfg.autoStart ?? DEFAULT_CONFIG.autoStart,
        parseInteractiveCards: cfg.parseInteractiveCards,
        includeQuotedMessage: cfg.includeQuotedMessage,
        quotedMessageMaxChars: cfg.quotedMessageMaxChars,
        promptNotifySec: numberOr(cfg.promptNotifySec, DEFAULT_CONFIG.promptNotifySec),
        promptTimeoutSec: numberOr(cfg.promptTimeoutSec, DEFAULT_CONFIG.promptTimeoutSec),
        sendMaxRetries: cfg.sendMaxRetries,
        streamingReply: cfg.streamingReply,
        streamPrintFrequencyMs: cfg.streamPrintFrequencyMs,
        streamPrintStep: cfg.streamPrintStep,
        streamPushIntervalMs: cfg.streamPushIntervalMs,
        streamFlushMs: cfg.streamFlushMs,
        streamFirstFlushMs: cfg.streamFirstFlushMs,
        streamMinChars: cfg.streamMinChars,
        streamMaxBodyChars: cfg.streamMaxBodyChars,
    });
}
/** @param {string} s @returns {string} */
export function mask(s) {
    if (s.length <= 8)
        return "****";
    return `${s.slice(0, 4)}****${s.slice(-4)}`;
}
