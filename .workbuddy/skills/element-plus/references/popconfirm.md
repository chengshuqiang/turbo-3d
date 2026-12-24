---
skill: element-plus
title: Popconfirm
category: 反馈
names: [Popconfirm]
summary: 气泡式行内二次确认，确认按钮语义化，异步删除时需自行维护 loading
---

# `Popconfirm`

> Element Plus（element-plus）· 分类：反馈 · [返回目录](../index.md)

## 用途

在触发元素旁弹出一个带「确认 / 取消」的小气泡，用于行内轻量二次确认（删除一行、停用一个账号）。相比 `ElMessageBox` 它不遮挡页面、位置贴近操作点，反馈路径更短。

## 何时使用 / 何时不用

- 用：表格行内的删除、撤销、禁用等单条操作。
- 用：需要在操作附近完成确认，不打断用户浏览列表。
- 用：确认文案很短（一行内能说清后果）。
- 不用：操作后果复杂、需要用户阅读多行说明，改用 `ElMessageBox.confirm` 或 `Dialog`。
- 不用：需要用户输入原因才能继续，改用带表单的 `Dialog`。

## 关键 API

| 属性 / 事件 / 插槽                           | 说明与取值               | 默认值或注意事项                         |
| -------------------------------------------- | ------------------------ | ---------------------------------------- |
| `title`                                      | 确认文案                 | 必须写清对象与后果                       |
| `confirm-button-text` / `cancel-button-text` | 按钮文案                 | 建议动词化（「删除」/「保留」）          |
| `confirm-button-type`                        | 确认按钮类型             | 默认 `primary`；删除场景必须 `danger`    |
| `@confirm` / `@cancel`                       | 确认 / 取消回调          | 请求写在 `@confirm` 里，失败要自行提示   |
| `#reference`                                 | 触发元素                 | 需要一个可聚焦元素，禁用时外层包 `span`  |
| `placement`                                  | 气泡位置                 | 表格右侧操作列建议 `left`，避免被裁切    |
| `width`                                      | 气泡宽度                 | 默认由内容撑开，长文案需显式设置         |
| `hide-after`                                 | 确认后自动关闭延迟（ms） | 默认 `200`；异步请求期间不要依赖自动关闭 |

## 使用规范

1. 危险操作的 `confirm-button-type` 必须设为 `danger`，与按钮颜色形成一致的语义。
2. `@confirm` 里发请求时必须自己维护该行 `loading` 或禁用态，否则用户会连点重复提交。
3. 请求失败时气泡已关闭，必须用 `ElMessage.error` 明确告知失败，不能静默。
4. `title` 要包含对象标识（订单号、用户名），避免用户在多行里点错。
5. 触发元素禁用时包一层 `span` 再挂 `#reference`，否则禁用元素不派发事件、气泡弹不出来。
6. 列表项很多时不要每行都常驻渲染气泡内容，可用 `v-if` 或按需展开，控制初始渲染成本。

## 反例

```vue
<!-- 错误：确认按钮仍是 primary，且异步请求期间无 loading，用户连点会产生多次删除 -->
<el-popconfirm title="确认删除？" @confirm="remove(row.id)">
  <template #reference>
    <el-button>删除</el-button>
  </template>
</el-popconfirm>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps<{ rowId: string; orderNo: string }>()
const emit = defineEmits<{ removed: [id: string] }>()
const deleting = ref(false)

async function onConfirm() {
  if (deleting.value) return // 防连点
  deleting.value = true
  try {
    // 真实项目：await api.remove(props.rowId)
    await new Promise((resolve) => setTimeout(resolve, 400))
    emit('removed', props.rowId)
    ElMessage.success('已删除')
  } catch {
    ElMessage.error('删除失败，请重试') // 气泡已关闭，必须显式提示
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <el-popconfirm
    :title="`删除订单 ${orderNo} 后不可恢复，确认删除？`"
    confirm-button-text="删除"
    cancel-button-text="保留"
    confirm-button-type="danger"
    placement="left"
    width="240"
    @confirm="onConfirm"
  >
    <template #reference>
      <el-button link type="danger" :loading="deleting">删除</el-button>
    </template>
  </el-popconfirm>
</template>
```
