<script setup lang="ts">
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { Loading } from '@element-plus/icons-vue'
import AuthPage from '@/pages/auth/index.vue'
import WorkspacePage from '@/pages/workspace/index.vue'
import { useAuthStore } from '@/stores/use-auth-store'

const authStore = useAuthStore()
const { status } = storeToRefs(authStore)

onMounted(() => {
  void authStore.restoreSession()
})
</script>

<template>
  <main v-if="status === 'initializing'" class="auth-startup" role="status" aria-live="polite">
    <el-icon class="auth-startup__spinner" aria-hidden="true"><Loading /></el-icon>
    <p>正在恢复登录状态…</p>
  </main>
  <AuthPage v-else-if="status === 'anonymous' || status === 'error'" />
  <WorkspacePage v-else />
</template>

<style scoped>
.auth-startup {
  display: grid;
  min-height: 100%;
  place-content: center;
  justify-items: center;
  gap: var(--app-space-md);
  color: var(--text-color-secondary);
}

.auth-startup__spinner {
  color: var(--primary-color);
  font-size: var(--app-font-title);
}
</style>
