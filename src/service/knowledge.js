import { $cms } from "@jx3box/jx3box-common/js/api";

function getKnowledgeList(params) {
    return $cms().get(`api/cms/helper/knowledge`, { params });
}

// 获取玩法指南
function getMenuGroups(params) {
    return $cms()
        .get(`/api/cms/menu-group`, { params })
        .then((res) => {
            return res.data.data;
        });
}

// 获取通识子类
function getKnowledgeMenus() {
    return $cms().get(`/api/cms/helper/knowledge/types`);
}

// 获取通识count
function getKnowledgeCount(params) {
    return $cms().get(`/api/cms/helper/knowledge/count`, { params });
}

// 管理更新通识词条（标题、分类）
function updateKnowledgeManage(id, data) {
    return $cms().put(`/api/cms/manage/helper/knowledge/${id}`, data);
}

export { getKnowledgeList, getMenuGroups, getKnowledgeMenus, getKnowledgeCount, updateKnowledgeManage };
