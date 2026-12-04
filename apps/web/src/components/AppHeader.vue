<script setup lang="ts">
import { FolderOpened, Plus, SwitchButton, Upload } from '@element-plus/icons-vue'
import { APP_SUBTITLE, APP_TITLE } from '@/constant'
import { formatDateTime } from '@/utils/format'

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
  'new-project': []
  'open-library': []
  logout: []
}>()
</script>

<template>
  <header class="app-header">
    <div class="app-header__brand">
      <span class="app-header__logo" aria-hidden="true">3D</span>
      <div class="app-header__titles">
        <h1 class="app-header__title">{{ APP_TITLE }}</h1>
        <p class="app-header__subtitle">{{ APP_SUBTITLE }}</p>
      </div>
    </div>

    <div class="app-header__project">
      <el-input
        :model-value="projectName"
        size="small"
        maxlength="80"
        placeholder="场景名称"
        aria-label="场景名称"
        class="app-header__name-input"
        @update:model-value="(value: string) => emit('update:projectName', value)"
      />
      <el-tag
        v-if="isDirty"
        class="app-header__dirty"
        type="warning"
        size="small"
        effect="light"
        round
        role="status"
        aria-live="polite"
      >
        未保存
      </el-tag>
      <span v-else-if="lastSavedAt" class="app-header__saved-at" role="status" aria-live="polite">
        已保存于 {{ formatDateTime(lastSavedAt) }}
      </span>
    </div>

    <div class="app-header__actions">
      <span class="app-header__user" :title="userEmail">{{ userEmail }}</span>
      <el-button :icon="Plus" size="small" plain @click="emit('new-project')">新建</el-button>
      <el-button :icon="FolderOpened" size="small" plain @click="emit('open-library')">
        项目库
      </el-button>
      <el-button
        :icon="Upload"
        size="small"
        type="primary"
        :loading="isSaving"
        @click="emit('save')"
      >
        保存到本地
      </el-button>
      <el-button
        :icon="SwitchButton"
        size="small"
        plain
        aria-label="退出登录"
        @click="emit('logout')"
      >
        退出
      </el-button>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: var(--app-header-height);
  padding: 8px 18px;
  background: var(--app-surface);
  border-bottom: 1px solid var(--app-border);
  flex-wrap: wrap;
  flex: 0 0 auto;
}

.app-header__brand {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 0 0 auto;
}

.app-header__logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: var(--primary-color);
  color: var(--bg-color-container);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.app-header__titles {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.app-header__title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--app-text-primary);
}

.app-header__subtitle {
  margin: 0;
  font-size: 12px;
  color: var(--app-text-secondary);
}

.app-header__project {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 auto;
  min-width: 220px;
}

.app-header__name-input {
  max-width: 280px;
}

.app-header__dirty {
  font-size: 12px;
}

.app-header__saved-at {
  font-size: 12px;
  color: var(--app-text-secondary);
  white-space: nowrap;
}

.app-header__actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
}

.app-header__user {
  max-width: 180px;
  overflow: hidden;
  color: var(--app-text-secondary);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 760px) {
  .app-header {
    gap: 10px;
    padding: 10px 12px;
  }

  .app-header__brand {
    flex: 1 1 auto;
  }

  .app-header__project {
    order: 3;
    flex: 1 1 100%;
    min-width: 0;
  }

  .app-header__actions {
    flex: 1 1 auto;
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  .app-header__user {
    display: none;
  }
}
</style>
