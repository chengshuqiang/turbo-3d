<script setup lang="ts">
import { ArrowDown, Plus, Refresh } from '@element-plus/icons-vue'
import { PAGE_SIZE_OPTIONS, PROJECT_TEMPLATES } from '@3d-studio/shared'
import type { ProjectSummary } from '@3d-studio/shared'
import { PAGE_SKELETON_CARD_COUNT, SCENE_EMPTY_IMAGE_SIZE } from '@/constant'
import AppTopBar from '@/components/AppTopBar.vue'
import SceneCard from '@/components/SceneCard.vue'
import SceneCardSkeleton from '@/components/SceneCardSkeleton.vue'
import { useHomeGallery } from '@/pages/home/hooks/use-scene-gallery'
import {
  GALLERY_EMPTY_DESCRIPTION,
  GALLERY_EMPTY_TITLE,
  GALLERY_TITLE,
  GALLERY_TOTAL_PREFIX,
  GALLERY_TOTAL_SUFFIX,
} from '@/pages/home/constant'

const {
  projects,
  total,
  page,
  pageSize,
  isLoading,
  error,
  deletingId,
  updatingId,
  userEmail,
  refresh,
  changePage,
  openScene,
  createScene,
  toggleVisibility,
  removeScene,
  logout,
} = useHomeGallery()

function handleLogout(): void {
  void logout()
}

function handleTemplateCommand(command: string | number | object): void {
  if (typeof command !== 'string') {
    return
  }
  const template = PROJECT_TEMPLATES.find((item) => item.id === command)
  if (template) {
    void createScene(template.id)
  }
}

function handleOpen(project: ProjectSummary): void {
  void openScene(project)
}

function handleToggleVisibility(project: ProjectSummary): void {
  void toggleVisibility(project)
}

function handleRemove(project: ProjectSummary): void {
  void removeScene(project)
}
</script>

<template>
  <div class="home">
    <AppTopBar :user-email="userEmail" @logout="handleLogout" />

    <main class="home__main">
      <section class="home__intro">
        <h2 class="home__title">{{ GALLERY_TITLE }}</h2>
        <div class="home__toolbar">
          <el-dropdown trigger="click" @command="handleTemplateCommand">
            <el-button :icon="Plus" type="primary" size="small">
              新建
              <el-icon class="el-icon--right"><ArrowDown /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="template in PROJECT_TEMPLATES"
                  :key="template.id"
                  :command="template.id"
                >
                  {{ template.label }}
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-button :icon="Refresh" size="small" :loading="isLoading" @click="refresh">
            刷新
          </el-button>
        </div>
      </section>

      <p class="home__count">{{ GALLERY_TOTAL_PREFIX }} {{ total }} {{ GALLERY_TOTAL_SUFFIX }}</p>

      <el-alert
        v-if="error"
        class="home__error"
        :title="error"
        type="error"
        show-icon
        :closable="false"
      />

      <div
        v-loading="isLoading && projects.length > 0"
        element-loading-text="正在加载场景…"
        class="home__list"
      >
        <div v-if="isLoading && projects.length === 0" class="home__grid">
          <SceneCardSkeleton v-for="index in PAGE_SKELETON_CARD_COUNT" :key="index" />
        </div>

        <div v-else class="home__grid">
          <SceneCard
            v-for="project in projects"
            :key="project.id"
            :project="project"
            :deleting="deletingId === project.id"
            :updating="updatingId === project.id"
            @open="handleOpen(project)"
            @toggle-visibility="handleToggleVisibility(project)"
            @remove="handleRemove(project)"
          />
        </div>

        <div v-if="!isLoading && projects.length === 0" class="home__empty">
          <el-empty :description="GALLERY_EMPTY_TITLE" :image-size="SCENE_EMPTY_IMAGE_SIZE">
            <p class="home__empty-hint">{{ GALLERY_EMPTY_DESCRIPTION }}</p>
          </el-empty>
        </div>
      </div>

      <div v-if="total > pageSize" class="home__pagination">
        <el-pagination
          :current-page="page"
          :page-size="pageSize"
          :page-sizes="[...PAGE_SIZE_OPTIONS]"
          :total="total"
          layout="total, sizes, prev, pager, next"
          background
          @current-change="(next: number) => changePage(next, pageSize)"
          @size-change="(size: number) => changePage(1, size)"
        />
      </div>
    </main>
  </div>
</template>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  background: var(--app-bg);
}

.home__main {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-10);
  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
  padding: var(--app-space-xl) var(--app-space-18) var(--app-space-xl);
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}

.home__intro {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--app-space-md);
  flex-wrap: wrap;
}

.home__title {
  color: var(--app-text-primary);
  font-size: var(--app-font-title);
  font-weight: 600;
}

.home__toolbar {
  display: flex;
  gap: var(--app-space-xs);
  flex: 0 0 auto;
}

.home__count {
  color: var(--app-text-secondary);
  font-size: var(--app-font-xs);
}

.home__error {
  margin-bottom: var(--app-space-2xs);
}

/* 列表区独立滚动：页头、统计与分页固定，卡片在容器内滚动。 */
.home__list {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.home__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: var(--app-space-10);
  align-content: start;
  padding-right: var(--app-space-6);
}

.home__empty {
  display: flex;
  justify-content: center;
  padding: var(--app-space-xl) 0;
  border: var(--app-hairline) dashed var(--app-border);
  border-radius: var(--app-panel-radius);
  background: var(--app-surface);
}

.home__empty-hint {
  color: var(--app-text-secondary);
  font-size: var(--app-font-sm);
}

.home__pagination {
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 760px) {
  .home__header {
    gap: var(--app-space-xs);
    padding: var(--app-space-xs) var(--app-space-md);
  }

  .home__main {
    padding: var(--app-space-md) var(--app-space-md) var(--app-space-xl);
  }

  .home__user-trigger {
    max-width: 190px;
    gap: var(--app-space-6);
    padding: var(--app-space-2xs);
  }

  .home__user-email {
    max-width: 135px;
    font-size: var(--app-font-xs);
  }

  .home__grid {
    grid-template-columns: 1fr;
  }
}
</style>
