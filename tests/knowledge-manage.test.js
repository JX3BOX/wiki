import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function readSource(relativePath) {
    return readFile(new URL(`../${relativePath}`, import.meta.url), "utf8");
}

test("通识详情右上角管理菜单支持打开词条管理面板 (#5260)", async () => {
    const layout = await readSource("src/layout/default-layout.vue");
    const single = await readSource("src/views/knowledge/knowledge-single.vue");
    const service = await readSource("src/service/knowledge.js");
    const nav = await readSource("src/components/knowledge/nav.vue");

    assert.match(layout, /command="manageKnowledge"/);
    assert.match(layout, /isSuperAdmin\(\)/);
    assert.match(layout, /Number\(User\.getInfo\(\)\?\.group \?\? 0\) >= 512/);
    assert.match(layout, /canManageKnowledge\(\)/);
    assert.match(layout, /this\.isSuperAdmin \|\| this\.hasPermission\("manage_knowledge"\)/);
    assert.match(layout, /bus\.emit\("openKnowledgeManage", true\)/);

    assert.match(single, /class="c-admin m-knowledge-manage-drawer"/);
    assert.match(single, /<el-divider content-position="left">/);
    assert.match(single, /<el-radio-group v-model="manageForm\.type"/);
    assert.match(single, /class="c-admin-buttons"/);
    assert.match(single, /bus\.on\("openKnowledgeManage", this\.openManagePanel\)/);
    assert.match(single, /bus\.off\("openKnowledgeManage", this\.openManagePanel\)/);
    assert.match(single, /updateKnowledgeManage\(this\.id, \{ name, type \}\)/);
    assert.match(single, /bus\.emit\("knowledgeUpdated"/);

    assert.match(service, /function updateKnowledgeManage\(id, data\)/);
    assert.match(service, /\/api\/cms\/manage\/helper\/knowledge\/\$\{id\}/);

    assert.match(nav, /bus\.on\("knowledgeUpdated", this\.loadKnowledge\)/);
    assert.match(nav, /bus\.off\("knowledgeUpdated", this\.loadKnowledge\)/);
});
