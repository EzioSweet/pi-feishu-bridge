import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { saveFeishuFile } from "../src/feishu/attachments.mjs";
const UUID_NAME = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
test("saveFeishuFile writes bytes to a uuid-named file preserving the extension", async () => {
    const dir = mkdtempSync(join(tmpdir(), "feishu-attach-"));
    try {
        const saved = await saveFeishuFile(Buffer.from("hello"), "报告.PDF", dir);
        assert.match(saved, new RegExp(`/${UUID_NAME}\\.pdf$`));
        assert.equal(readFileSync(saved, "utf8"), "hello");
        assert.equal(readdirSync(dir).length, 1);
    }
    finally {
        rmSync(dir, { recursive: true, force: true });
    }
});
test("saveFeishuFile falls back to a uuid without extension", async () => {
    const dir = mkdtempSync(join(tmpdir(), "feishu-attach-"));
    try {
        const saved = await saveFeishuFile(Buffer.from("x"), "README", dir);
        assert.match(saved, new RegExp(`/${UUID_NAME}$`));
    }
    finally {
        rmSync(dir, { recursive: true, force: true });
    }
});
test("saveFeishuFile drops unsafe extensions", async () => {
    const dir = mkdtempSync(join(tmpdir(), "feishu-attach-"));
    try {
        const saved = await saveFeishuFile(Buffer.from("x"), "evil.<script>", dir);
        assert.match(saved, new RegExp(`/${UUID_NAME}$`));
    }
    finally {
        rmSync(dir, { recursive: true, force: true });
    }
});
