<script setup lang="ts">
import { ArrowDown, Plus, Refresh } from '@element-plus/icons-vue'
import { PAGE_SIZE_OPTIONS, PROJECT_TEMPLATES } from '@3d-studio/shared'
import type { ProjectSummary, ProjectTemplateId } from '@3d-studio/shared'
import { formatDateTime } from '@3d-studio/utils'
import { PROJECT_LIBRARY_DRAWER_SIZE } from '@/pages/workspace/constant'

defineProps<{
  modelValue: boolean
  projects: ProjectSummary[]
  totalPage: number
  page: number
  pageSize: number
  loading: boolean
  opening: boolean
  deletingId: string | null
  duplicatingId: string | null
  error: string | null
}>()

const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
  refresh: []
  'change-page': [page: number, pageSize: number]
  open: [id: string]
  duplicate: [id: string]
  remove: [project: ProjectSummary]
  'new-project': [templateId: ProjectTemplateId]
}>()

function handleTemplateCommand(command: string | number | object): void {
  if (typeof command !== 'string') {
    return
  }
  const template = PROJECT_TEMPLATES.find((item) => item.id === command)
  if (template) {
    emit('new-project', template.id)
  }
}
</script>

<template>
  <el-drawer
    :model-value="modelValue"
    title="项目库"
    :size="PROJECT_LIBRARY_DRAWER_SIZE"
    @update:model-value="(visible: boolean) => emit('update:modelValue', visible)"
  >
    <div class="library">
      <div class="library__toolbar">
        <span class="library__count">共 {{ totalPage }} 页 · 数据保存在本机</span>
        <div class="library__actions">
          <el-dropdown trigger="click" @command="handleTemplateCommand">
            <el-button :icon="Plus" size="small">
              新建项目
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
          <el-button :icon="Refresh" size="small" :loading="loading" @click="emit('refresh')">
            刷新
          </el-button>
        </div>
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
        <el-table-column prop="name" label="场景名称" min-width="140" show-overflow-tooltip />
        <el-table-column prop="objectCount" label="对象" width="60" align="center" />
        <el-table-column label="更新时间" width="150">
          <template #default="{ row }">{{ formatDateTime(row.updatedAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="160" align="right">
          <template #default="{ row }">
            <el-button link type="primary" :disabled="opening" @click="emit('open', row.id)">
              打开
            </el-button>
            <el-button
              link
              type="primary"
              :loading="duplicatingId === row.id"
              @click="emit('duplicate', row.id)"
            >
              复制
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
          :total="totalPage * pageSize"
          layout="sizes, prev, pager, next"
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
  gap: var(--app-space-md);
  height: 100%;
}

.library__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-md);
}

.library__actions {
  display: flex;
  gap: var(--app-space-xs);
}

.library__count {
  font-size: var(--app-font-xs);
  color: var(--app-text-secondary);
}

.library__error {
  margin-bottom: var(--app-space-2xs);
}

.library__pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: var(--app-space-2xs);
}
</style>
