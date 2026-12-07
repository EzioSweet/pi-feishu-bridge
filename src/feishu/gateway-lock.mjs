// @ts-check
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { debugLog } from "./debug.mjs";
/** 兼容旧版锁（未按 appId 区分时的固定 key）。 */
const LEGACY_LOCK_KEY = "pi-feishu-lark.feishu-gateway";
const PI_AGENT_DIR = join(homedir(), ".pi", "agent");
const LOCK_STALE_MS = 30_000;
const LOCK_RETRY_MS = 25;
const LOCK_ATTEMPTS = 40;
const HEARTBEAT_MS = 5_000;
/**
 * 锁按机器人凭证（appId）区分：不同机器人各拿各的钥匙，可并行；
 * 同一机器人（误配）仍互斥，避免抢同一个飞书连接。
 */
function lockKeyFor(appId) {
    return appId ? `pi-feishu-bridge.gateway.${appId}` : LEGACY_LOCK_KEY;
}
const LOCKS_PATH = join(PI_AGENT_DIR, "locks.json");
/**
 * @typedef {object} GatewayOwner
 * @property {string} key
 * @property {number} pid
 * @property {string} token
 * @property {string} cwd
 * @property {string} startedAt
 * @property {string} heartbeatAt
 * @property {"starting" | "connected" | "disconnected"} status
 * @typedef {{ status: "acquired", handle: GatewayLockHandle } | { status: "busy", owner: GatewayOwner }} GatewayLockResult
 */
export class GatewayLockHandle {
    heartbeat;
    onLost;
    owner;
    /** @param {GatewayOwner} owner */
    constructor(owner) {
        this.owner = owner;
    }
    /** @param {() => void | Promise<void>} handler */
    setOnLost(handler) {
        this.onLost = handler;
    }
    startHeartbeat() {
        if (this.heartbeat)
            return;
        this.heartbeat = setInterval(() => {
            this.update("connected").catch((error) => {
                debugLog("feishu.gateway.heartbeat_error", { error: error instanceof Error ? error.message : String(error) });
            });
        }, HEARTBEAT_MS);
        this.heartbeat.unref?.();
    }
    /** @param {"starting" | "connected" | "disconnected"} status @returns {Promise<void>} */
    async update(status) {
        let lostOwnership = false;
        await withLocksFileLock(() => {
            const locks = readLocksFile();
            const current = asGatewayOwner(locks[this.owner.key], this.owner.key);
            if (!current || current.token !== this.owner.token || current.pid !== this.owner.pid) {
                this.stopHeartbeat();
                lostOwnership = true;
                return;
            }
            const next = {
                ...current,
                heartbeatAt: new Date().toISOString(),
                status,
            };
            locks[this.owner.key] = next;
            writeLocksFile(locks);
        });
        if (lostOwnership) {
            debugLog("feishu.gateway.lock_lost", { pid: this.owner.pid });
            await this.onLost?.();
        }
    }
    async release() {
        this.stopHeartbeat();
        await withLocksFileLock(() => {
            const locks = readLocksFile();
            const current = asGatewayOwner(locks[this.owner.key], this.owner.key);
            if (current?.token === this.owner.token && current.pid === this.owner.pid) {
                delete locks[this.owner.key];
                writeLocksFile(locks);
                debugLog("feishu.gateway.lock_released", { pid: this.owner.pid });
            }
        });
    }
    stopHeartbeat() {
        if (!this.heartbeat)
            return;
        clearInterval(this.heartbeat);
        this.heartbeat = undefined;
    }
}
/**
 * @param {string} cwd
 * @param {boolean} [force]
 * @param {string} [appId]
 * @returns {Promise<GatewayLockResult>}
 */
export async function acquireGatewayLock(cwd, force = false, appId) {
    const key = lockKeyFor(appId);
    return withLocksFileLock(() => {
        const locks = readLocksFile();
        const existing = asGatewayOwner(locks[key], key);
        if (existing && !force && !isStale(existing)) {
            debugLog("feishu.gateway.lock_busy", {
                ownerPid: existing.pid,
                heartbeatAt: existing.heartbeatAt,
                currentPid: process.pid,
            });
            return { status: "busy", owner: existing };
        }
        /** @type {GatewayOwner} */
        const owner = {
            key,
            pid: process.pid,
            token: randomToken(),
            cwd,
            startedAt: new Date().toISOString(),
            heartbeatAt: new Date().toISOString(),
            status: "starting",
        };
        locks[key] = owner;
        writeLocksFile(locks);
        debugLog("feishu.gateway.lock_acquired", {
            pid: owner.pid,
            cwd,
            replacedPid: existing?.pid,
            force,
        });
        return { status: "acquired", handle: new GatewayLockHandle(owner) };
    });
}
/** @param {string} [appId] @returns {GatewayOwner | undefined} */
export function readGatewayOwner(appId) {
    const key = lockKeyFor(appId);
    const owner = asGatewayOwner(readLocksFile()[key], key);
    return owner && !isStale(owner) ? owner : undefined;
}
/** @returns {string} */
export function gatewayLockPath() {
    return LOCKS_PATH;
}
function asGatewayOwner(value, expectedKey) {
    if (!value || typeof value !== "object")
        return undefined;
    const raw = value;
    if (raw.key !== expectedKey)
        return undefined;
    if (typeof raw.pid !== "number" || typeof raw.token !== "string")
        return undefined;
    if (typeof raw.cwd !== "string" || typeof raw.startedAt !== "string" || typeof raw.heartbeatAt !== "string")
        return undefined;
    if (raw.status !== "starting" && raw.status !== "connected" && raw.status !== "disconnected")
        return undefined;
    return raw;
}
function isStale(owner) {
    if (!isProcessAlive(owner.pid))
        return true;
    const heartbeatAt = Date.parse(owner.heartbeatAt);
    if (!Number.isFinite(heartbeatAt))
        return true;
    return Date.now() - heartbeatAt > LOCK_STALE_MS;
}
function isProcessAlive(pid) {
    try {
        process.kill(pid, 0);
        return true;
    }
    catch {
        return false;
    }
}
function randomToken() {
    return `${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
function readLocksFile() {
    try {
        if (!existsSync(LOCKS_PATH))
            return {};
        return JSON.parse(readFileSync(LOCKS_PATH, "utf8"));
    }
    catch {
        return {};
    }
}
function writeLocksFile(locks) {
    mkdirSync(dirname(LOCKS_PATH), { recursive: true });
    writeFileSync(LOCKS_PATH, `${JSON.stringify(locks, null, 2)}\n`, "utf8");
}
async function withLocksFileLock(fn) {
    const lockPath = `${LOCKS_PATH}.lock`;
    mkdirSync(dirname(LOCKS_PATH), { recursive: true });
    for (let attempt = 0; attempt < LOCK_ATTEMPTS; attempt += 1) {
        if (tryAcquireFileLock(lockPath)) {
            try {
                return await fn();
            }
            finally {
                try {
                    rmSync(lockPath, { recursive: true, force: true });
                }
                catch { }
            }
        }
        await sleep(LOCK_RETRY_MS);
    }
    debugLog("feishu.gateway.file_lock_timeout", { lockPath });
    return await fn();
}
function tryAcquireFileLock(lockPath) {
    try {
        mkdirSync(lockPath);
        return true;
    }
    catch {
        try {
            const age = Date.now() - statSync(lockPath).mtimeMs;
            if (age > LOCK_STALE_MS)
                rmSync(lockPath, { recursive: true, force: true });
        }
        catch { }
        return false;
    }
}
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
