<script setup lang="ts">
import { computed } from 'vue'
import { Edit, MoreFilled } from '@element-plus/icons-vue'
import { formatDateTime } from '@3d-studio/utils'
import type { ProjectSummary } from '@3d-studio/shared'
import {
  SCENE_ACTION_DELETE,
  SCENE_ACTION_EDIT,
  SCENE_ACTION_MAKE_PRIVATE,
  SCENE_ACTION_MAKE_PUBLIC,
  SCENE_ACTION_VIEW,
  SCENE_OWN_BADGE,
  SCENE_SHARED_BADGE,
  VISIBILITY_LABELS,
  VISIBILITY_TAG_TYPES,
} from '@/pages/home/constant'

const props = defineProps<{
  project: ProjectSummary
  deleting: boolean
  updating: boolean
}>()

const emit = defineEmits<{
  open: []
  'toggle-visibility': []
  remove: []
}>()

const visibilityAction = computed(() =>
  props.project.visibility === 'public' ? SCENE_ACTION_MAKE_PRIVATE : SCENE_ACTION_MAKE_PUBLIC,
)

function handleCommand(command: string | number | object): void {
  if (command === 'visibility') {
    emit('toggle-visibility')
    return
  }
  if (command === 'remove') {
    emit('remove')
  }
}
</script>

<template>
  <article
    class="scene-card"
    role="button"
    tabindex="0"
    :aria-label="`${project.name}，${project.ownedByMe ? SCENE_OWN_BADGE : SCENE_SHARED_BADGE}，${VISIBILITY_LABELS[project.visibility]}`"
    @click="emit('open')"
    @keydown.enter.prevent="emit('open')"
    @keydown.space.prevent="emit('open')"
  >
    <header class="scene-card__header">
      <h3 class="scene-card__name" :title="project.name">{{ project.name }}</h3>
      <div class="scene-card__tags">
        <el-tag size="small" effect="light" round type="primary">
          {{ project.ownedByMe ? SCENE_OWN_BADGE : SCENE_SHARED_BADGE }}
        </el-tag>
        <el-tag size="small" effect="plain" round :type="VISIBILITY_TAG_TYPES[project.visibility]">
          {{ VISIBILITY_LABELS[project.visibility] }}
        </el-tag>
      </div>
    </header>

    <p class="scene-card__description">{{ project.description || '暂无描述' }}</p>

    <dl class="scene-card__meta">
      <div>
        <dt>对象</dt>
        <dd>{{ project.objectCount }}</dd>
      </div>
      <div>
        <dt>更新</dt>
        <dd>{{ formatDateTime(project.updatedAt) }}</dd>
      </div>
    </dl>

    <footer class="scene-card__footer">
      <el-button
        v-if="project.ownedByMe"
        size="small"
        type="primary"
        :icon="Edit"
        :aria-label="SCENE_ACTION_EDIT"
        @click.stop="emit('open')"
      />
      <el-button v-else size="small" @click.stop="emit('open')">
        {{ SCENE_ACTION_VIEW }}
      </el-button>

      <el-dropdown v-if="project.ownedByMe" trigger="click" @command="handleCommand">
        <el-button
          size="small"
          text
          :icon="MoreFilled"
          :loading="updating || deleting"
          aria-label="更多场景操作"
          @click.stop
        />
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="visibility" :disabled="updating || deleting">
              {{ visibilityAction }}
            </el-dropdown-item>
            <el-dropdown-item command="remove" :disabled="deleting || updating">
              {{ SCENE_ACTION_DELETE }}
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </footer>
  </article>
</template>

<style scoped>
.scene-card {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-xs);
  min-height: 168px;
  padding: var(--app-space-md);
  border: var(--app-hairline) solid var(--app-border);
  border-radius: var(--app-panel-radius);
  background: var(--app-surface);
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease;
}

.scene-card:hover {
  border-color: var(--primary-color);
  box-shadow: var(--app-panel-shadow);
}

.scene-card:focus-visible {
  outline: var(--app-focus-ring-width) solid var(--primary-color);
  outline-offset: var(--app-focus-ring-offset);
}

.scene-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--app-space-xs);
}

.scene-card__name {
  overflow: hidden;
  color: var(--app-text-primary);
  font-size: var(--app-font-md);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.scene-card__tags {
  display: flex;
  gap: var(--app-space-2xs);
  flex: 0 0 auto;
}

.scene-card__description {
  display: -webkit-box;
  overflow: hidden;
  color: var(--app-text-secondary);
  font-size: var(--app-font-sm);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  min-height: 2.6em;
}

.scene-card__meta {
  display: flex;
  gap: var(--app-space-md);
  margin: 0;
}

.scene-card__meta div {
  display: flex;
  align-items: baseline;
  gap: var(--app-space-4);
}

.scene-card__meta dt {
  color: var(--app-text-secondary);
  font-size: var(--app-font-xs);
}

.scene-card__meta dd {
  margin: 0;
  color: var(--app-text-primary);
  font-size: var(--app-font-xs);
  font-weight: 600;
}

.scene-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-xs);
  margin-top: auto;
  padding-top: var(--app-space-2xs);
}
</style>
