<script setup lang="ts">
import {
  ArrowDown,
  Back,
  FolderOpened,
  Plus,
  SwitchButton,
  Upload,
  UserFilled,
} from '@element-plus/icons-vue'
import { formatDateTime } from '@3d-studio/utils'
import { PROJECT_TEMPLATES } from '@3d-studio/shared'
import type { ProjectTemplateId } from '@3d-studio/shared'
import { APP_TITLE } from '@/constant'
import ThemeToggle from '@/components/ThemeToggle.vue'

defineProps<{
  projectName: string
  isDirty: boolean
  isSaving: boolean
  lastSavedAt: string | null
  userEmail: string
}>()

const emit = defineEmits<{
  'update:projectName': [name: string]
  save: []
  'new-project': [templateId: ProjectTemplateId]
  'open-library': []
  'open-home': []
  logout: []
}>()

function handleUserMenuCommand(command: string): void {
  if (command === 'logout') {
    emit('logout')
  }
}

function handleNewProjectCommand(command: string | number | object): void {
  if (typeof command !== 'string') {
    return
  }
  emit('new-project', command as ProjectTemplateId)
}
</script>

<template>
  <header class="app-header">
    <div class="app-header__brand">
      <span class="app-header__logo" aria-hidden="true">3D</span>
      <h1 class="app-header__title">{{ APP_TITLE }}</h1>
    </div>

    <div class="app-header__actions">
      <ThemeToggle />
      <el-dropdown trigger="click" placement="bottom-end" @command="handleUserMenuCommand">
        <button
          class="app-header__user-trigger"
          type="button"
          :aria-label="`用户菜单：${userEmail}`"
        >
          <span class="app-header__user-avatar" aria-hidden="true">
            <el-icon><UserFilled /></el-icon>
          </span>
          <span class="app-header__user-email" :title="userEmail">{{ userEmail }}</span>
          <el-icon class="app-header__user-chevron" aria-hidden="true"><ArrowDown /></el-icon>
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="logout" :icon="SwitchButton">退出登录</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </header>

  <section class="project-toolbar" aria-label="项目操作">
    <div class="project-toolbar__actions">
      <el-button :icon="Back" size="small" plain @click="emit('open-home')">场景库</el-button>
      <el-dropdown trigger="click" :disabled="isSaving" @command="handleNewProjectCommand">
        <el-button :icon="Plus" size="small" plain>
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
      <el-button :icon="FolderOpened" size="small" plain @click="emit('open-library')">
        项目库
      </el-button>
    </div>

    <div class="project-toolbar__details">
      <label class="project-toolbar__label" for="scene-name">3D 名称</label>
      <el-input
        id="scene-name"
        :model-value="projectName"
        size="small"
        maxlength="80"
        placeholder="未命名场景"
        aria-label="3D 名称"
        class="project-toolbar__name-input"
        @update:model-value="(value: string) => emit('update:projectName', value)"
      />
      <el-tag
        v-if="isDirty"
        type="warning"
        size="small"
        effect="light"
        round
        role="status"
        aria-live="polite"
      >
        未保存
      </el-tag>
      <span
        v-else-if="lastSavedAt"
        class="project-toolbar__saved-at"
        role="status"
        aria-live="polite"
      >
        已保存于 {{ formatDateTime(lastSavedAt) }}
      </span>
      <el-button
        :icon="Upload"
        size="small"
        type="primary"
        :loading="isSaving"
        @click="emit('save')"
      >
        保存到本地
      </el-button>
    </div>
  </section>
</template>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-lg);
  min-height: var(--app-header-height);
  padding: var(--app-space-xs) var(--app-space-18);
  background: var(--app-surface);
  border-bottom: var(--app-hairline) solid var(--app-border);
  flex: 0 0 auto;
}

.app-header__actions {
  display: flex;
  align-items: center;
  gap: var(--app-space-xs);
}

.app-header__brand {
  display: flex;
  align-items: center;
  gap: var(--app-space-sm);
  min-width: 0;
}

.app-header__logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--app-control-radius);
  background: var(--primary-color);
  color: var(--bg-color-container);
  font-size: var(--app-font-sm);
  font-weight: 700;
  letter-spacing: var(--app-letter-spacing-wide);
  flex: 0 0 auto;
}

.app-header__title {
  overflow: hidden;
  color: var(--app-text-primary);
  font-size: var(--app-font-lg);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-header__user-trigger {
  display: flex;
  align-items: center;
  gap: var(--app-space-xs);
  min-width: 0;
  max-width: 260px;
  padding: var(--app-space-2xs) var(--app-space-xs);
  border: 0;
  border-radius: var(--app-control-radius);
  background: transparent;
  color: var(--app-text-primary);
  cursor: pointer;
  font: inherit;
}

.app-header__user-trigger:hover {
  background: var(--app-surface-hover);
}

.app-header__user-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--app-primary-soft);
  color: var(--primary-color);
  flex: 0 0 auto;
}

.app-header__user-email {
  overflow: hidden;
  color: var(--app-text-secondary);
  font-size: var(--app-font-sm);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-header__user-chevron {
  color: var(--app-text-secondary);
  font-size: var(--app-font-xs);
  flex: 0 0 auto;
}

.project-toolbar {
  display: flex;
  align-items: center;
  gap: var(--app-space-lg);
  min-height: 58px;
  padding: var(--app-space-xs) var(--app-space-18);
  background: var(--app-surface);
  border-bottom: var(--app-hairline) solid var(--app-border);
  flex: 0 0 auto;
}

.project-toolbar__actions,
.project-toolbar__details {
  display: flex;
  align-items: center;
  gap: var(--app-space-xs);
}

.project-toolbar__actions {
  flex: 0 0 auto;
}

.project-toolbar__details {
  flex: 1 1 auto;
  min-width: 0;
}

.project-toolbar__label {
  color: var(--app-text-secondary);
  font-size: var(--app-font-xs);
  white-space: nowrap;
}

.project-toolbar__name-input {
  max-width: 300px;
  flex: 1 1 180px;
}

.project-toolbar__saved-at {
  color: var(--app-text-secondary);
  font-size: var(--app-font-xs);
  white-space: nowrap;
}

@media (max-width: 760px) {
  .app-header {
    gap: var(--app-space-xs);
    padding: var(--app-space-xs) var(--app-space-md);
  }

  .app-header__user-trigger {
    max-width: 190px;
    gap: var(--app-space-6);
    padding: var(--app-space-2xs);
  }

  .app-header__user-email {
    max-width: 135px;
    font-size: var(--app-font-xs);
  }

  .project-toolbar {
    align-items: flex-start;
    flex-wrap: wrap;
    gap: var(--app-space-sm);
    padding: var(--app-space-sm) var(--app-space-md);
  }

  .project-toolbar__actions {
    width: 100%;
  }

  .project-toolbar__details {
    width: 100%;
    flex-wrap: wrap;
  }

  .project-toolbar__name-input {
    max-width: none;
    min-width: 120px;
  }

  .project-toolbar__saved-at {
    white-space: normal;
  }
}
</style>
