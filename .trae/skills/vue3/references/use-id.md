---
skill: vue3
title: useId
category: 组合式：组件实例
names: [useId]
summary: 生成服务端与客户端一致的唯一 id，用于表单与无障碍属性关联
---

# `useId`

> 返回目录：[index.md](../index.md)

## 用途

生成一个在服务端与客户端渲染中保持一致的唯一 id，避免 hydration 不匹配。
属于组合式 API 中的组件实例工具（Vue 3.5+），用于 `label for`、`aria-describedby` 等关联属性。

## 何时使用 / 何时不用

- 用：表单控件的 `id` 与 `label for` 需要唯一且 SSR 稳定。
- 用：`aria-labelledby`、`aria-describedby` 需要指向本组件内的元素。
- 用：组件在同一页面可能被多次渲染，无法用固定字符串 id。
- 不用：需要跨请求稳定的业务 id，用后端主键。
- 不用：只做调试标记，可直接用固定字符串。

## 签名与返回值

```ts
useId(): string
```

返回形如 `v-0`、`v-1` 的字符串，在同一渲染流程内唯一且两端一致。

| 参数 / 选项 | 类型     | 说明与默认值                     |
| ----------- | -------- | -------------------------------- |
| 入参        | 无       | 无参数                           |
| 返回值      | `string` | 同一组件实例内重复调用返回相同值 |
| 版本要求    | Vue 3.5+ | 低版本不存在，以安装版本为准     |

## 使用规范

1. 必须在 `setup` 同步执行期调用，`await` 之后调用结果不可靠。
2. 同一组件实例多次调用返回同一个 id，需要在同一组件内生成多个 id 时自行拼后缀。
3. 禁止用 `Math.random()` 或 `Date.now()` 生成 id，会直接导致 hydration 警告。
4. id 只保证渲染流程内唯一，不要持久化到数据库或用作业务主键。
5. 不要把它拼进选择器字符串后 `querySelector`，改用模板引用获取元素。
6. 服务端与客户端必须使用同一份组件代码，否则计数器顺序错位导致 id 不一致。

## 反例

```ts
// 错误：随机 id 两端不一致，hydration 直接报错
const id = `field-${Math.random().toString(36).slice(2)}`

// 错误：在异步逻辑里生成，此时渲染流程已结束
onMounted(() => (id.value = useId()))
```

## 示例

```vue
<script setup lang="ts">
import { computed, useId } from 'vue'

// SSR 稳定的唯一 id，两次调用结果相同
const uid = useId()
const inputId = computed(() => `${uid}-input`)
const descId = computed(() => `${uid}-desc`)

defineProps<{ hint?: string }>()
</script>

<template>
  <div class="field">
    <label :for="inputId">用户名</label>
    <input :id="inputId" :aria-describedby="descId" />
    <p :id="descId" class="hint">{{ hint }}</p>
  </div>
</template>
```
