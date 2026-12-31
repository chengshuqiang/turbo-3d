<script setup lang="ts">
import { useRoute } from 'vue-router'
import { ArrowDown, SwitchButton, UserFilled } from '@element-plus/icons-vue'
import { APP_TITLE, NAV_HOME_LABEL, NAV_LIBRARY_LABEL } from '@/constant'
import { ROUTE_NAME_HOME, ROUTE_NAME_LIBRARY } from '@/router/constant'
import ThemeToggle from '@/components/ThemeToggle.vue'

defineProps<{
  userEmail: string
}>()

const emit = defineEmits<{
  logout: []
}>()

const route = useRoute()

function handleUserMenuCommand(command: string): void {
  if (command === 'logout') {
    emit('logout')
  }
}
</script>

<template>
  <header class="app-top-bar">
    <div class="app-top-bar__brand">
      <span class="app-top-bar__logo" aria-hidden="true">3D</span>
      <h1 class="app-top-bar__title">{{ APP_TITLE }}</h1>
    </div>

    <nav class="app-top-bar__nav">
      <RouterLink
        class="app-top-bar__nav-item"
        :class="{ 'is-active': route.name === ROUTE_NAME_HOME }"
        :to="{ name: ROUTE_NAME_HOME }"
      >
        {{ NAV_HOME_LABEL }}
      </RouterLink>
      <RouterLink
        class="app-top-bar__nav-item"
        :class="{ 'is-active': route.name === ROUTE_NAME_LIBRARY }"
        :to="{ name: ROUTE_NAME_LIBRARY }"
      >
        {{ NAV_LIBRARY_LABEL }}
      </RouterLink>
    </nav>

    <div class="app-top-bar__actions">
      <slot name="actions" />
      <ThemeToggle />
      <el-dropdown trigger="click" placement="bottom-end" @command="handleUserMenuCommand">
        <button class="app-top-bar__user" type="button" :aria-label="`用户菜单：${userEmail}`">
          <span class="app-top-bar__avatar" aria-hidden="true">
            <el-icon><UserFilled /></el-icon>
          </span>
          <span class="app-top-bar__email" :title="userEmail">{{ userEmail }}</span>
          <el-icon class="app-top-bar__chevron" aria-hidden="true"><ArrowDown /></el-icon>
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="logout" :icon="SwitchButton">退出登录</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </header>
</template>

<style scoped>
.app-top-bar {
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

.app-top-bar__brand {
  display: flex;
  align-items: center;
  gap: var(--app-space-sm);
  min-width: 0;
}

.app-top-bar__logo {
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

.app-top-bar__title {
  overflow: hidden;
  color: var(--app-text-primary);
  font-size: var(--app-font-lg);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-top-bar__actions {
  display: flex;
  align-items: center;
  gap: var(--app-space-xs);
  flex: 0 0 auto;
}

.app-top-bar__nav {
  display: flex;
  align-items: center;
  gap: var(--app-space-2xs);
  margin-right: auto;
}

.app-top-bar__nav-item {
  padding: var(--app-space-2xs) var(--app-space-sm);
  border-radius: var(--app-control-radius);
  color: var(--app-text-secondary);
  font-size: var(--app-font-sm);
  text-decoration: none;
  transition:
    color 0.15s ease,
    background-color 0.15s ease;
}

.app-top-bar__nav-item:hover {
  background: var(--app-surface-hover);
  color: var(--app-text-primary);
}

.app-top-bar__nav-item.is-active {
  background: var(--app-primary-soft);
  color: var(--primary-color);
  font-weight: 600;
}

.app-top-bar__user {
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

.app-top-bar__user:hover {
  background: var(--app-surface-hover);
}

.app-top-bar__avatar {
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

.app-top-bar__email {
  overflow: hidden;
  color: var(--app-text-secondary);
  font-size: var(--app-font-sm);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-top-bar__chevron {
  color: var(--app-text-secondary);
  font-size: var(--app-font-xs);
  flex: 0 0 auto;
}
</style>
