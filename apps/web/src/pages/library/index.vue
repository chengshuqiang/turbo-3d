<script setup lang="ts">
import { PAGE_SIZE_OPTIONS } from '@3d-studio/shared'
import type { ProjectSummary } from '@3d-studio/shared'
import AppTopBar from '@/components/AppTopBar.vue'
import SceneCard from '@/components/SceneCard.vue'
import { useSceneGallery } from '@/composables/use-scene-gallery'
import { PAGE_SKELETON_CARD_COUNT, SCENE_EMPTY_IMAGE_SIZE, SCENE_SCOPE_PUBLIC } from '@/constant'
import SceneCardSkeleton from '@/components/SceneCardSkeleton.vue'
import {
  LIBRARY_EMPTY_DESCRIPTION,
  LIBRARY_EMPTY_TITLE,
  LIBRARY_TITLE,
  LIBRARY_TOTAL_PREFIX,
  LIBRARY_TOTAL_SUFFIX,
} from '@/pages/library/constant'

const {
  projects,
  totalPage,
  page,
  pageSize,
  isLoading,
  error,
  userEmail,
  changePage,
  openScene,
  logout,
} = useSceneGallery(SCENE_SCOPE_PUBLIC)

function handleOpen(project: ProjectSummary): void {
  void openScene(project)
}

function handlePageChange(nextPage: number): void {
  void changePage(nextPage, pageSize.value)
}

function handleSizeChange(nextPageSize: number): void {
  void changePage(1, nextPageSize)
}

function handleLogout(): void {
  void logout()
}
</script>

<template>
  <div class="library">
    <AppTopBar :user-email="userEmail" @logout="handleLogout" />

    <main class="library__main">
      <section class="library__intro">
        <h2 class="library__title">{{ LIBRARY_TITLE }}</h2>
        <span class="library__count">
          {{ LIBRARY_TOTAL_PREFIX }} {{ totalPage }} {{ LIBRARY_TOTAL_SUFFIX }}
        </span>
      </section>

      <el-alert
        v-if="error"
        class="library__error"
        type="error"
        :title="error"
        show-icon
        :closable="false"
      />

      <div
        v-loading="isLoading && projects.length > 0"
        element-loading-text="正在加载场景…"
        class="library__list"
      >
        <div v-if="isLoading && projects.length === 0" class="library__grid">
          <SceneCardSkeleton v-for="index in PAGE_SKELETON_CARD_COUNT" :key="index" />
        </div>

        <div v-else class="library__grid">
          <SceneCard
            v-for="project in projects"
            :key="project.id"
            :project="project"
            :deleting="false"
            :updating="false"
            @open="handleOpen(project)"
          />
        </div>

        <div v-if="!isLoading && projects.length === 0" class="library__empty">
          <el-empty :description="LIBRARY_EMPTY_TITLE" :image-size="SCENE_EMPTY_IMAGE_SIZE">
            <p class="library__empty-hint">{{ LIBRARY_EMPTY_DESCRIPTION }}</p>
          </el-empty>
        </div>
      </div>

      <el-pagination
        v-if="totalPage > 0"
        class="library__pagination"
        background
        layout="sizes, prev, pager, next"
        :current-page="page"
        :page-size="pageSize"
        :page-sizes="PAGE_SIZE_OPTIONS"
        :total="totalPage * pageSize"
        @current-change="handlePageChange"
        @size-change="handleSizeChange"
      />
    </main>
  </div>
</template>

<style scoped>
.library {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  background: var(--app-bg);
}

.library__main {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-10);
  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
  padding: var(--app-space-xl) var(--app-space-18);
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}

.library__intro {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--app-space-10);
  flex-wrap: wrap;
}

.library__title {
  color: var(--app-text-primary);
  font-size: var(--app-font-title);
  font-weight: 600;
}

.library__count {
  color: var(--app-text-secondary);
  font-size: var(--app-font-sm);
}

.library__list {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.library__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: var(--app-space-10);
  align-content: start;
  padding-right: var(--app-space-6);
}

.library__empty {
  display: grid;
  place-items: center;
  padding: var(--app-space-2xl) 0;
}

.library__empty-hint {
  color: var(--app-text-secondary);
  font-size: var(--app-font-sm);
}

.library__pagination {
  justify-content: flex-end;
  flex: 0 0 auto;
}
</style>
