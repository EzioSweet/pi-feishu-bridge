// @ts-check
import { BRIDGE_PATH, readJson, writeJson } from "./config.mjs";
const DEFAULT_STATE = { version: 1, routes: {}, jobs: {}, sent: {} };
/** 飞书路由/任务映射的持久化存储。 */
export class FeishuBridgeStore {
    /**
     * @param {string} sessionKey
     * @param {import("./types.mjs").FeishuMessage} msg
     * @param {string} [sessionId]
     */
    bindConversation(sessionKey, msg, sessionId) {
        const state = this.read();
        const previous = state.routes[sessionKey];
        const route = {
            sessionKey,
            sessionId: sessionId || previous?.sessionId,
            chatId: msg.chatId,
            chatType: msg.chatType,
            threadMessageId: routeThreadMessageId(msg, previous),
            lastMessageId: msg.messageId,
            updatedAt: Date.now(),
        };
        state.routes[sessionKey] = route;
        this.write(state);
        return route;
    }
    /** @param {string} sessionKey @param {string} sessionId */
    attachSession(sessionKey, sessionId) {
        const state = this.read();
        const route = state.routes[sessionKey];
        if (!route || route.sessionId === sessionId)
            return;
        state.routes[sessionKey] = { ...route, sessionId, updatedAt: Date.now() };
        this.write(state);
    }
    /** @param {string} sessionKey @returns {import("./types.mjs").FeishuRoute | undefined} */
    getRoute(sessionKey) {
        return this.read().routes[sessionKey];
    }
    /**
     * @param {string} sessionKey
     * @param {string} jobId
     * @param {string | undefined} jobName
     * @param {string} [sessionId]
     */
    bindJob(sessionKey, jobId, jobName, sessionId) {
        const state = this.read();
        const route = state.routes[sessionKey];
        if (!route)
            return undefined;
        const jobRoute = {
            ...route,
            sessionId: sessionId || route.sessionId,
            jobId,
            jobName,
            createdAt: Date.now(),
            updatedAt: Date.now(),
        };
        state.jobs[jobId] = jobRoute;
        this.write(state);
        return jobRoute;
    }
    /** @param {string} jobId @returns {import("./types.mjs").FeishuJobRoute | undefined} */
    getJob(jobId) {
        return this.read().jobs[jobId];
    }
    /** @param {string} deliveryKey */
    markSent(deliveryKey) {
        const state = this.read();
        state.sent[deliveryKey] = Date.now();
        this.write(state);
    }
    /** @param {string} deliveryKey @returns {boolean} */
    hasSent(deliveryKey) {
        return Boolean(this.read().sent[deliveryKey]);
    }
    /** @returns {import("./types.mjs").FeishuBridgeState} */
    read() {
        const raw = readJson(BRIDGE_PATH, DEFAULT_STATE);
        return {
            version: 1,
            routes: { ...(raw.routes || {}) },
            jobs: { ...(raw.jobs || {}) },
            sent: { ...(raw.sent || {}) },
        };
    }
    /** @param {import("./types.mjs").FeishuBridgeState} state */
    write(state) {
        writeJson(BRIDGE_PATH, state);
    }
}
function routeThreadMessageId(msg, previous) {
    if (msg.rootId || msg.parentId)
        return msg.rootId || msg.parentId;
    if (previous?.threadMessageId)
        return previous.threadMessageId;
    if (msg.threadId || msg.chatMode === "topic")
        return msg.messageId;
    return undefined;
}
