import test from "node:test";
import assert from "node:assert/strict";
import { buildResumeCard } from "../src/feishu/cards.mjs";
/** @param {import("../src/feishu/cards.mjs").ResumeScope} [scope] */
function resumeCard(scope = "current") {
    return buildResumeCard({
        key: "p2p:user",
        workspacePath: "/Users/ezio/Develop/pi-feishu-bridge",
        scope,
        page: 0,
        total: 1,
        totalPages: 1,
        items: [{
                path: "/tmp/session.jsonl",
                title: "测试会话",
                subtitle: "第一条消息",
                modifiedLabel: "刚刚",
                isCurrent: true,
            }],
    });
}
test("resume card identifies the current workspace by its full path", () => {
    const card = resumeCard();
    const intro = card.elements[0].content;
    assert.match(intro, /当前工作区：\*\*\/Users\/ezio\/Develop\/pi-feishu-bridge\*\*/);
    assert.doesNotMatch(intro, /当前视图|当前项目/);
});
test("resume scope selector says current workspace instead of current project", () => {
    const card = resumeCard();
    const actions = card.elements.find((element) => element.tag === "action").actions;
    assert.deepEqual(actions.map((action) => action.text.content), ["当前工作区", "全部会话"]);
    assert.equal(actions[0].type, "primary");
    assert.equal(actions[1].type, "default");
});
test("all-sessions view still makes the current workspace visible", () => {
    const card = resumeCard("all");
    const intro = card.elements[0].content;
    const actions = card.elements.find((element) => element.tag === "action").actions;
    assert.match(intro, /当前工作区：\*\*\/Users\/ezio\/Develop\/pi-feishu-bridge\*\*/);
    assert.equal(actions[0].type, "default");
    assert.equal(actions[1].type, "primary");
});
