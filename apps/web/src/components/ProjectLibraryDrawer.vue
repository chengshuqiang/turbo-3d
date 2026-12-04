<script setup lang="ts">
import { Refresh } from '@element-plus/icons-vue'
import { PAGE_SIZE_OPTIONS } from '@3d-studio/shared'
import type { ProjectSummary } from '@3d-studio/shared'
import { formatDateTime } from '@/utils/format'

defineProps<{
  modelValue: boolean
  projects: ProjectSummary[]
  total: number
  page: number
  pageSize: number
  loading: boolean
  opening: boolean
  deletingId: string | null
  error: string | null
}>()

const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
  refresh: []
  'change-page': [page: number, pageSize: number]
  open: [id: string]
  remove: [project: ProjectSummary]
}>()
</script>

<template>
  <el-drawer
    :model-value="modelValue"
    title="项目库"
    size="560px"
    @update:model-value="(visible: boolean) => emit('update:modelValue', visible)"
  >
    <div class="library">
      <div class="library__toolbar">
        <span class="library__count">共 {{ total }} 个项目 · 数据保存在本机</span>
        <el-button :icon="Refresh" size="small" :loading="loading" @click="emit('refresh')">
          刷新
        </el-button>
      </div>

      <el-alert
        v-if="error"
        class="library__error"
        :title="error"
        type="error"
        show-icon
        :closable="false"
      />

      <el-table
        v-loading="loading"
        :data="projects"
        row-key="id"
        height="calc(100vh - 220px)"
        empty-text="还没有保存过项目"
      >
        <el-table-column prop="name" label="场景名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="objectCount" label="对象" width="70" align="center" />
        <el-table-column label="更新时间" width="160">
          <template #default="{ row }">{{ formatDateTime(row.updatedAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="120" align="right">
          <template #default="{ row }">
            <el-button link type="primary" :disabled="opening" @click="emit('open', row.id)">
              打开
            </el-button>
            <el-button
              link
              type="danger"
              :loading="deletingId === row.id"
              @click="emit('remove', row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="library__pagination">
        <el-pagination
          :current-page="page"
          :page-size="pageSize"
          :page-sizes="[...PAGE_SIZE_OPTIONS]"
          :total="total"
          layout="total, sizes, prev, pager, next"
          background
          @current-change="(next: number) => emit('change-page', next, pageSize)"
          @size-change="(size: number) => emit('change-page', 1, size)"
        />
      </div>
    </div>
  </el-drawer>
</template>

<style scoped>
.library {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
}

.library__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.library__count {
  font-size: 12px;
  color: var(--app-text-secondary);
}

.library__error {
  margin-bottom: 4px;
}

.library__pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 4px;
}
</style>
