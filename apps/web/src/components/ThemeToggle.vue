<script setup lang="ts">
import { computed } from 'vue'
import { Moon, Sunny } from '@element-plus/icons-vue'
import { useThemeMode } from '@/composables/use-theme-mode'
import { THEME_LABEL_TO_DARK, THEME_LABEL_TO_LIGHT } from '@/constant'

const { themeMode, toggleTheme } = useThemeMode()

const isDark = computed(() => themeMode.value === 'dark')
const label = computed(() => (isDark.value ? THEME_LABEL_TO_LIGHT : THEME_LABEL_TO_DARK))
</script>

<template>
  <el-button
    text
    size="small"
    class="theme-toggle"
    :icon="isDark ? Sunny : Moon"
    :aria-label="label"
    :title="label"
    @click="toggleTheme"
  />
</template>

<style scoped>
.theme-toggle {
  color: var(--app-text-secondary);
}

.theme-toggle:hover {
  color: var(--app-text-primary);
}
</style>
