---
skill: element-plus
title: Switch
category: 表单（Form）
names: [Switch]
summary: 开/关切换控件，v-model 可映射业务值，异步切换必须 loading 并回滚失败
---

# `Switch`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

用滑动开关表达一个二元状态，切换后立即生效。通常用于「启用 / 停用」「公开 / 私有」这类即时生效的设置项，与需要点保存的表单字段不同。

## 何时使用 / 何时不用

- 用：表格行内启停状态，切换即调用接口。
- 用：设置面板里的即时开关（通知、自动保存）。
- 用：需要把布尔映射为业务值（`1`/`0`、`enabled`/`disabled`）。
- 不用：必须在提交表单时才生效的字段，用 `Checkbox` 或 `Radio`（是 / 否）。
- 不用：超过 3 个互斥状态，用 `RadioGroup` 或 `Select`。

## 关键 API

| 属性 / 事件 / 插槽                | 说明与取值                          | 默认值或注意事项                          |
| --------------------------------- | ----------------------------------- | ----------------------------------------- |
| `v-model`                         | 当前值                              | 布尔，或由 `active-value` 决定类型        |
| `active-value` / `inactive-value` | 开 / 关对应的业务值                 | 默认 `true` / `false`，类型必须与接口一致 |
| `loading`                         | 加载态                              | 异步切换期间必须为 `true`，防连点         |
| `before-change`                   | 切换前拦截，返回 `Promise<boolean>` | 需要二次确认或接口成功后才切换时使用      |
| `active-text` / `inactive-text`   | 开关内文字                          | 默认空，`inline-prompt` 时显示在内部      |
| `inline-prompt`                   | 文字显示在开关内                    | 默认 `false`，文字较长时改用外侧标签      |
| `disabled`                        | 禁用                                | 无权限时禁用并给 `Tooltip` 说明           |
| `@change`                         | 切换后触发 `(value)`                | 请求失败要手动把值改回去                  |

## 使用规范

1. 异步切换必须用 `:loading` 或 `before-change` 阻止重复点击，否则连点会产生多次相反请求并导致状态错乱。
2. 请求失败必须显式回滚 `v-model`（改回原值），`Switch` 不会自动回滚。
3. `active-value` / `inactive-value` 的类型必须与后端一致（`1` 与 `'1'` 不等），否则开关永远显示关闭。
4. 状态变更属于写操作，需配合 `ElMessage` 反馈成功或失败原因，静默切换会让用户不确定是否生效。
5. 无权限时用 `disabled` + 说明，不要隐藏开关，否则用户以为是功能缺失。
6. 不要用 `Switch` 承载「危险且不可逆」的操作（如删除），用二次确认按钮更安全。

## 反例

```vue
<!-- 错误：没有 loading，请求失败也不回滚，界面状态与后端不一致 -->
<el-switch v-model="row.enabled" active-value="1" inactive-value="0" @change="toggle(row)" />
```

## 示例

```vue
<script setup lang="ts">
import { reactive } from 'vue'
import { ElMessage } from 'element-plus'

const row = reactive({ id: 'u1', enabled: 1 }) // 后端用 1 / 0
const state = reactive({ pending: false })

// 用 before-change 保证「接口成功才切换」
async function beforeChange(): Promise<boolean> {
  state.pending = true
  try {
    const next = row.enabled === 1 ? 0 : 1
    await api.updateStatus(row.id, next) // 失败会抛错
    ElMessage.success('状态已更新')
    return true
  } catch {
    ElMessage.error('更新失败，请稍后重试')
    return false // 保持原状态
  } finally {
    state.pending = false
  }
}
</script>

<template>
  <el-switch
    v-model="row.enabled"
    :active-value="1"
    :inactive-value="0"
    :loading="state.pending"
    :before-change="beforeChange"
    active-text="启用"
    inactive-text="停用"
    inline-prompt
  />
</template>
```
