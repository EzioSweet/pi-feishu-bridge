// @ts-check
/**
 * @typedef {object} PromptWatchOptions
 * @property {number} notifyMs After this many ms, fire onStillRunning() once while the prompt is still pending. 0 disables.
 * @property {number} hardMs After this many ms, the awaited prompt rejects with hardTimeoutMessage. 0 disables.
 * @property {string} hardTimeoutMessage
 * @property {() => void} [onStillRunning]
 * @property {() => Promise<void> | void} [onHardTimeout]
 */
/**
 * Awaits a prompt promise with an optional "still working" notice threshold and
 * an optional hard timeout.
 *
 * The notify threshold NEVER fails the prompt — it only observes, so long-running
 * tasks are never reported as failed just because they take a while. Only the
 * hard timeout (opt-in) rejects, and the caller is expected to abort the
 * underlying run via onHardTimeout so the session does not keep running in the
 * background (which would otherwise leave it busy for follow-up messages).
 *
 * @param {Promise<unknown>} prompt
 * @param {PromptWatchOptions} options
 * @returns {Promise<void>}
 */
export async function waitForPrompt(prompt, options) {
    const { notifyMs, hardMs, hardTimeoutMessage, onStillRunning, onHardTimeout } = options;
    if (notifyMs <= 0 && hardMs <= 0) {
        await prompt;
        return;
    }
    let notifyTimer;
    let hardTimer;
    let hardReject;
    if (notifyMs > 0) {
        notifyTimer = setTimeout(() => {
            onStillRunning?.();
        }, notifyMs);
        notifyTimer.unref?.();
    }
    if (hardMs > 0) {
        hardTimer = setTimeout(() => {
            const error = new Error(hardTimeoutMessage);
            hardReject?.(error);
            void Promise.resolve(onHardTimeout?.()).catch(() => undefined);
        }, hardMs);
        hardTimer.unref?.();
    }
    try {
        if (hardMs > 0) {
            await Promise.race([
                prompt,
                new Promise((_, reject) => {
                    hardReject = reject;
                }),
            ]);
        }
        else {
            await prompt;
        }
    }
    finally {
        if (notifyTimer)
            clearTimeout(notifyTimer);
        if (hardTimer)
            clearTimeout(hardTimer);
    }
}
