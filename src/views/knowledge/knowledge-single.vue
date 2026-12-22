<template>
    <div class="v-knowledge-single" v-loading="loading">
        <AsyncState :loading="loading" :error="loadError" @retry="syncWikiData" />
        <header v-if="!isRobot" class="m-knowledge-detail-header">
            <div class="u-detail-title">
                <h1>{{ title }}</h1>
                <el-tag v-if="categoryLabel" class="u-detail-category" size="small" effect="light">{{
                    categoryLabel
                }}</el-tag>
                <el-button
                    v-if="data && data.post"
                    class="u-reading-btn"
                    :class="{ 'is-unread': !isRead }"
                    :type="isRead ? 'success' : 'default'"
                    :plain="isRead"
                    :loading="savingRead || reading.loading"
                    @click="toggleRead"
                >
                    <template #icon><component :is="isRead ? 'Check' : 'Reading'" /></template>
                    {{ $t(isRead ? 'ui.knowledge.markUnread' : 'ui.knowledge.markRead') }}
                    <span v-if="!isRead" class="u-reading-sparkles" aria-hidden="true"></span>
                </el-button>
            </div>
            <WikiDetailNotice notice-key="wiki_knowledge_ac" :show-robot-tip="!!(data && data.post)" :type-name="$t('ui.types.knowledge')" :reply="title" />
        </header>
        <div v-else class="m-robot-header">
            <div class="m-robot-header__left">
                <div class="u-title">{{ title }}</div>
                <div class="u-desc">{{ $t("ui.knowledge.tagline") }}</div>
            </div>
            <img class="u-robot-header__right" src="@/assets/img/knowledge/knowledge_robot.svg" />
        </div>
        <div class="m-wiki m-wiki-post-panel" :class="{ 'is-robot': isRobot }" v-if="data && data.post">
            <WikiPanel class="m-knowledge-panel" :wiki-post="data" ref="wikiPanel" variant="surface">
                <template #head-title>
                    <img class="u-icon" svg-inline src="../../assets/img/knowledge/knowledge.svg" />
                    <span class="u-txt">{{ $t("ui.common.wiki.guideTitle", { type: $t("ui.types.knowledge") }) }}</span>
                </template>
                <template v-if="!isRobot" #head-actions>
                    <a
                        class="u-btn--link el-button el-button--primary u-wiki-action"
                        :href="publishLink(`knowledge/${id}`)"
                        :aria-label="$t('ui.knowledge.improve')"
                        :title="$t('ui.knowledge.improve')"
                    >
                        <LegacyIcon class="el-icon-edit" aria-hidden="true" />
                        <span class="u-wiki-action-label">{{ $t("ui.knowledge.improve") }}</span>
                    </a>
                </template>
                <template #body>
                    <Article id="wikiArticle" :content="content" />
                </template>
            </WikiPanel>

            <template v-if="!isRobot">
                <WikiRevisions v-if="id" type="knowledge" :source-id="id" variant="surface" />

                <!-- 打赏 -->
                <div class="m-wiki-thx-panel">
                    <WikiPanel variant="surface">
                        <template #head-title>
                            <LegacyIcon class="u-icon el-icon-coin" />
                            <span class="u-txt">{{ $t("ui.common.wiki.reward") }}</span>
                        </template>
                        <template #body>
                            <Thx
                                class="m-thx"
                                :postId="~~id"
                                postType="knowledge"
                                :postTitle="title"
                                :userId="author_id"
                                :adminBoxcoinEnable="true"
                                :userBoxcoinEnable="true"
                                mode="wiki"
                                :authors="authors"
                                :key="'item-thx-' + id"
                                showRss
                                category="knowledge"
                            />
                        </template>
                    </WikiPanel>
                </div>

                <WikiPanel v-if="id" class="m-knowledge-panel" variant="surface">
                    <template #head-title>
                        <LegacyIcon class="u-icon el-icon-chat-line-round" />
                        <span class="u-txt">{{ $t("ui.common.wiki.discussion") }}</span>
                    </template>
                    <template #body>
                        <SingleComment :key="id" :id="id" category="knowledge" />
                    </template>
                </WikiPanel>
            </template>
        </div>

        <div v-else-if="!loading && !loadError" class="m-wiki-null" :class="isRobot ? 'is-robot-empty' : ''">
            <template v-if="!isRobot">
                <LegacyIcon class="el-icon-s-opportunity" />
                <span>{{ $t("ui.common.wiki.noContentPrefix") }}</span>
                <a class="s-link" :href="publishLink(`knowledge/${id}`)">{{ $t("ui.knowledge.improve") }}</a>
            </template>
            <span v-else>{{ $t("ui.common.wiki.noRelatedGuide") }}</span>
        </div>
        <wiki-robot-bottom v-if="isRobot" type="knowledge" :id="id"></wiki-robot-bottom>

        <el-drawer
            v-if="!isRobot"
            v-model="manageVisible"
            :title="$t('ui.knowledge.manageTitle')"
            :size="manageDrawerWidth"
            class="c-admin m-knowledge-manage-drawer"
            append-to-body
            :with-header="true"
            :close-on-click-modal="true"
        >
            <div class="c-admin-wrapper m-knowledge-manage-wrapper">
                <el-divider content-position="left">{{ $t("ui.knowledge.manageCategoryLabel") }}</el-divider>
                <el-radio-group v-model="manageForm.type" class="c-admin-status m-knowledge-manage-types">
                    <el-radio-button
                        v-for="item in knowledgeTypes"
                        :key="item.name"
                        :value="item.name"
                    >
                        {{ item.label || item.name }}
                    </el-radio-button>
                </el-radio-group>

                <el-divider content-position="left">{{ $t("ui.knowledge.manageMetaLabel") }}</el-divider>
                <div class="m-knowledge-manage-title">
                    <el-input
                        v-model.trim="manageForm.name"
                        :placeholder="$t('ui.knowledge.manageNamePlaceholder')"
                        clearable
                        @keydown.enter.prevent="submitManageForm"
                    >
                        <template #prepend>
                            <span>{{ $t("ui.knowledge.manageNameLabel") }}</span>
                        </template>
                    </el-input>
                </div>
            </div>
            <template #footer>
                <div class="c-admin-buttons">
                    <el-button type="primary" :loading="manageSaving" @click="submitManageForm">
                        {{ $t("ui.knowledge.manageSubmit") }}
                    </el-button>
                    <el-button plain @click="closeManagePanel" :disabled="manageSaving">
                        {{ $t("ui.common.actions.cancel") }}
                    </el-button>
                </div>
            </template>
        </el-drawer>
    </div>
</template>

<script>
import { Check, Reading } from "@element-plus/icons-vue";
import { reading, loadReading, markReading } from "@/store/knowledge-reading";
import { postStat, postHistory } from "@jx3box/jx3box-common/js/stat";
import { publishLink } from "@jx3box/jx3box-common/js/utils";
import Article from "@jx3box/jx3box-editor/src/Article.vue";
import WikiPanel from "@/components/common/wiki-panel.vue";
import WikiRevisions from "@/components/common/wiki-revisions.vue";
import User from "@jx3box/jx3box-common/js/user";
import { wiki } from "@jx3box/jx3box-common/js/wiki";

import bus from "@/store/bus";
import SingleComment from "@jx3box/jx3box-ui/src/single/Comment.vue";
import Thx from "@jx3box/jx3box-ui/src/single/Thx.vue";
import wikiRobotBottom from "@/components/common/wiki-robot-bottom.vue";
import WikiDetailNotice from "@/components/common/wiki-detail-notice.vue";
import { getKnowledgeMenus, updateKnowledgeManage } from "@/service/knowledge.js";
import AsyncState from "@/components/common/async-state.vue";
import { createLatestRequestGuard } from "@/utils/latest-request";
import { createArticleReadyTracker } from "@/utils/article-ready";

export default {
    name: "Detail",
    props: {
        sourceId: {
            type: [String, Number],
            default: "",
        },
        isRobot: {
            type: Boolean,
            default: false,
        },
    },
    data: function () {
        return {
            reading,
            savingRead: false,
            loading: false,
            data: "",
            knowledgeTypes: [],
            knowledgeTypeMap: {},
            manageVisible: false,
            manageSaving: false,
            manageForm: {
                name: "",
                type: "",
            },
            loadError: false,
            requestGuard: createLatestRequestGuard(),
            typesRequestGuard: createLatestRequestGuard(),
            articleReadyTracker: createArticleReadyTracker(),
        };
    },
    components: {
        Check,
        Reading,
        Article,
        WikiPanel,
        WikiRevisions,
        wikiRobotBottom,
        WikiDetailNotice,
        SingleComment,
        Thx,
        AsyncState,
    },
    computed: {
        isRead() { return reading.readIds.includes(Number(this.id)); },
        id: function () {
            return this.$route.params.source_id || this.sourceId;
        },
        type: function () {
            return this.data?.source?.type;
        },
        isRevision: function () {
            return !!this.$route.params.post_id;
        },
        author_id: function () {
            return ~~this.data?.post?.user_id;
        },
        title: function () {
            return this.data?.source?.name;
        },
        categoryLabel() {
            const source = this.data?.source || {};
            const directLabel = source.label;
            if (directLabel) return directLabel;
            const type = source.type;
            if (!type) return "";
            return this.knowledgeTypeMap[type] || type;
        },
        content: function () {
            return this.data?.post?.content;
        },
        authors: function () {
            if (!this.isRevision) {
                return (
                    this.data?.users
                        ?.filter((user) => user.id)
                        ?.map((user) => {
                            return {
                                user_id: user.id,
                                user_avatar: user.avatar,
                                display_name: user.nickname,
                            };
                        }) || []
                );
            }
            return [];
        },
        isEditor: function () {
            return User.isEditor();
        },
        manageDrawerWidth() {
            return typeof window !== "undefined" && window.innerWidth > 768 ? "500px" : "100%";
        },
        routeDataKey() {
            return `${this.id || ""}:${this.$route.params.post_id || ""}`;
        },
    },
    methods: {
        async toggleRead() {
            if (!User.isLogin()) { User.toLogin(); return; }
            if (this.savingRead) return;
            this.savingRead = true;
            try {
                if (!reading.loaded || reading.error) await loadReading();
                await markReading(this.id, !this.isRead);
            } catch {
                this.$message.error(this.$t('ui.knowledge.readSaveFailed'));
            } finally { this.savingRead = false; }
        },
        onSearchKey(val) {
            this.$router.push({ path: "/", query: { search: val } });
        },
        async prepareArticleReady() {
            if (!this.isRobot) return;
            await this.$nextTick();
            await this.articleReadyTracker.wait(this.$el?.querySelector("#wikiArticle"));
        },
        async syncWikiData() {
            const token = this.requestGuard.begin();
            this.loading = true;
            this.loadError = false;
            if (this.isRobot) {
                this.articleReadyTracker.cancel();
                window.__READY__ = false;
            }
            try {
                const [sourceResponse, revisionResponse] = await Promise.all([
                    wiki.get({ type: "knowledge", id: this.id }),
                    this.$route.params.post_id
                        ? wiki.getById(this.$route.params.post_id)
                        : Promise.resolve(null),
                ]);
                if (!this.requestGuard.isCurrent(token)) return;

                const sourceData = sourceResponse.data.data;
                this.data = revisionResponse
                    ? {
                          ...sourceData,
                          post: revisionResponse.data.data?.post || null,
                      }
                    : sourceData;

                User.isLogin() &&
                    postHistory({
                        source_type: "knowledge",
                        source_id: ~~this.id,
                        link: location.href,
                        title: this.title,
                    });

                document.title = this.title + this.$t("pages.common.appendTitle");

            } catch (e) {
                if (!this.requestGuard.isCurrent(token)) return;
                this.data = "";
                this.loadError = true;
            } finally {
                if (this.requestGuard.isCurrent(token)) {
                    this.loading = false;
                    postStat(this.type, this.id);
                    this.prepareArticleReady();
                }
            }
        },
        goBack() {
            if (this.data?.source?.type) {
                this.$router.push({ name: "normal", params: { type_slug: this.data.source.type } });
            } else {
                this.$router.push({ name: "index" });
            }
        },
        async loadKnowledgeTypes() {
            const token = this.typesRequestGuard.begin();
            try {
                const res = await getKnowledgeMenus();
                if (!this.typesRequestGuard.isCurrent(token)) return;
                const list = Array.isArray(res?.data?.data) ? res.data.data : [];
                this.knowledgeTypes = list.filter((item) => Boolean(item?.name));
                this.knowledgeTypeMap = this.knowledgeTypes.reduce((acc, item) => {
                    acc[item.name] = item.label || item.name;
                    return acc;
                }, {});
            } catch (e) {
                if (!this.typesRequestGuard.isCurrent(token)) return;
                console.error("[knowledge] loadKnowledgeTypes failed", e);
                this.knowledgeTypes = [];
                this.knowledgeTypeMap = {};
            }
        },
        async openManagePanel() {
            if (this.isRobot || !this.data?.source?.id) {
                return;
            }
            if (!this.knowledgeTypes.length) {
                await this.loadKnowledgeTypes();
            }
            this.manageForm = {
                name: String(this.data?.source?.name ?? "").trim(),
                type: String(this.data?.source?.type ?? "").trim(),
            };
            this.manageVisible = true;
        },
        closeManagePanel() {
            this.manageVisible = false;
        },
        async submitManageForm() {
            if (this.manageSaving || !this.id) return;

            const name = String(this.manageForm?.name ?? "").trim();
            const type = String(this.manageForm?.type ?? "").trim();
            if (!name) {
                this.$message.warning(this.$t("ui.knowledge.manageNameRequired"));
                return;
            }
            if (!type) {
                this.$message.warning(this.$t("ui.knowledge.manageCategoryRequired"));
                return;
            }

            const currentName = String(this.data?.source?.name ?? "").trim();
            const currentType = String(this.data?.source?.type ?? "").trim();
            if (name === currentName && type === currentType) {
                this.closeManagePanel();
                return;
            }

            this.manageSaving = true;
            try {
                await updateKnowledgeManage(this.id, { name, type });
                if (this.data?.source) {
                    this.data.source.name = name;
                    this.data.source.type = type;
                    this.data.source.label = this.knowledgeTypeMap[type] ?? type;
                }
                document.title = name + this.$t("pages.common.appendTitle");
                bus.emit("knowledgeUpdated", { id: Number(this.id), name, type });
                this.$message.success(this.$t("ui.knowledge.manageSaveSuccess"));
                this.closeManagePanel();
            } catch (e) {
                console.error("[knowledge] updateKnowledgeManage failed", e);
                this.$message.error(e?.response?.data?.msg || this.$t("ui.knowledge.manageSaveFailed"));
            } finally {
                this.manageSaving = false;
            }
        },
        handleWikiPush() {
            if (!this.data?.source?.id) {
                return this.$message.warning(this.$t("ui.knowledge.noGuideWarning"));
            }
            this.$refs.wikiPanel?.onPush();
        },
        publishLink,
    },
    beforeUnmount() {
        bus.off("openWikiPush", this.handleWikiPush);
        bus.off("openKnowledgeManage", this.openManagePanel);
        this.requestGuard.invalidate();
        this.typesRequestGuard.invalidate();
        this.articleReadyTracker.cancel();
    },
    mounted() {
        this.loadKnowledgeTypes();
        bus.on("openWikiPush", this.handleWikiPush);
        bus.on("openKnowledgeManage", this.openManagePanel);
    },
    watch: {
        routeDataKey: {
            immediate: true,
            handler() {
                if (this.id) {
                    this.syncWikiData();
                }
            },
        },
    },
};
</script>

<style lang="less">
@import "~@/assets/css/knowledge/single.less";
</style>
