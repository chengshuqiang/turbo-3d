---
skill: vue3
title: v-if
category: 内置指令
names: [v-if]
summary: 按条件创建或销毁元素与组件，切换时重置内部状态
---

# `v-if`

> 返回目录：[index.md](../index.md)

## 用途

条件为真时渲染元素或组件，为假时从 DOM 中移除，切换会销毁并重建组件实例。
属于内置指令，与 `v-show` 的区别是真实销毁，适合条件不常变的场景。

## 何时使用 / 何时不用

- 用：条件不常变化的分支（权限区块、登录态内容）。
- 用：需要在切换时重置子组件状态（表单、计数器）。
- 用：初始就不该渲染的重组件，避免无谓的挂载开销。
- 不用：频繁切换的显隐，用 `v-show` 更省性能。
- 不用：同一位置多个互斥组件切换，可用 `<component :is>`。

## 签名与返回值

```vue
<div v-if="visible">内容</div>
<Child v-if="ready" :id="id" />
```

无返回值；条件为真时插入节点，为假时移除节点并触发子组件卸载钩子。

| 参数 / 选项 | 类型        | 说明与默认值                 |
| ----------- | ----------- | ---------------------------- |
| 表达式      | `boolean`   | 按真值判断，非布尔值会被转换 |
| 切换代价    | 销毁 / 重建 | 子组件状态与 DOM 都会丢失    |
| 与 `v-for`  | 优先级更高  | 不要写在同一元素上           |

## 使用规范

1. 不要与 `v-for` 写在同一元素，`v-if` 先求值且拿不到循环变量，条件会失效。
2. 需要保留状态或频繁切换时改用 `v-show`。
3. 频繁重建代价大的子组件可包在 `<KeepAlive>` 中缓存。
4. 条件尽量用 `computed` 收敛，模板中避免出现复杂表达式。
5. 多分支使用 `v-else-if` / `v-else`，并给各分支不同 `key` 防止节点复用。
6. 需要进出场动画时包在 `Transition` 内。
7. 依赖异步数据的条件要有初始值，避免首屏闪烁。

## 反例

```vue
<!-- 错误：与 v-for 同元素，row 在 v-if 求值时并不存在 -->
<li v-for="row in rows" v-if="row.active" :key="row.id">{{ row.name }}</li>

<!-- 错误：频繁切换的提示条使用 v-if，每次都要重建 DOM -->
<div v-if="showTip">提示</div>
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ user: User | null; loading: boolean }>()
// 复杂条件收敛到 computed
const canEdit = computed(() => !!props.user && props.user.role === 'admin')
</script>

<template>
  <p v-if="props.loading">加载中…</p>
  <!-- 条件不常变、需要重置内部状态时用 v-if -->
  <EditPanel v-else-if="canEdit" :user="props.user!" />
  <ReadonlyPanel v-else-if="props.user" :user="props.user" />
  <p v-else>请先登录</p>
</template>
```
