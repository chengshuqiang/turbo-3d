---
skill: vue3
title: Suspense
category: 内置组件
names: [Suspense]
summary: 等待异步组件或异步 setup 完成，期间展示 fallback 占位
---

# `Suspense`

> 返回目录：[index.md](../index.md)

## 用途

组件树中存在异步依赖（`async setup` 或异步组件）时，先渲染 `#fallback`，就绪后渲染 `#default`。
属于内置组件，用于统一处理首屏异步数据加载态。该组件在官方文档中仍标记为实验性，API 可能变化，使用前确认安装版本。

## 何时使用 / 何时不用

- 用：页面级组件用 `async setup` 拉取首屏数据，需要统一占位。
- 用：多个异步子组件需一起就绪后统一展示，避免内容跳动。
- 用：配合 `defineAsyncComponent` 做区块级懒加载。
- 不用：只想给单个接口加 loading，用 `ref(loading)` 更可控。
- 不用：异步依赖在 `onMounted` 之后才发起，`Suspense` 无法感知。

## 签名与返回值

```vue
<Suspense :timeout="300" suspensible>
  <template #default><AsyncPanel /></template>
  <template #fallback><Skeleton /></template>
</Suspense>
```

无返回值；`#default` 中异步依赖全部 resolve 后才切换，任一 reject 会交给错误处理。

| 参数 / 选项              | 类型                                | 说明与默认值                                         |
| ------------------------ | ----------------------------------- | ---------------------------------------------------- |
| `timeout`                | `number`                            | 切换到 fallback 前等待的毫秒数，默认值以安装版本为准 |
| `suspensible`            | `boolean`                           | 嵌套时是否交由父 `Suspense` 接管，默认 `true`        |
| `#default` / `#fallback` | 插槽                                | 主体内容与加载占位，`#default` 必须存在              |
| 事件                     | `@resolve`、`@pending`、`@fallback` | 生命周期事件，可用于打点                             |

## 使用规范

1. `async setup` 中必须真正 `await` 一个 Promise，否则组件同步完成，`Suspense` 不生效。
2. 它只感知 `setup` 阶段的异步，`onMounted` 里的请求不会被等待。
3. 异步依赖抛错要让上层 `onErrorCaptured` 捕获并降级，否则整块白屏。
4. 嵌套使用时内层设 `suspensible` 为 `false`，避免内外 fallback 反复切换。
5. fallback 内不要再放会挂起的异步组件，否则形成等待循环。
6. 全应用只在根或页面级放一个 `Suspense`，层层包裹会让加载态闪烁。

## 反例

```vue
<!-- 错误：setup 中没有 await，Suspense 无法感知异步 -->
<script setup lang="ts">
const list = ref([])
fetchList().then((r) => (list.value = r))
</script>

<!-- 错误：fallback 里又放了异步组件，陷入互相等待 -->
<template #fallback><AnotherAsyncPanel /></template>
```

## 示例

```vue
<script setup lang="ts">
import { onErrorCaptured, ref } from 'vue'
import AsyncPanel from './AsyncPanel.vue'

const failed = ref(false)
// 子组件 async setup 抛错时在此捕获，避免整块白屏
onErrorCaptured((err) => {
  failed.value = true
  reportError(err)
  return false // 阻止继续向上冒泡
})
</script>

<template>
  <Suspense @resolve="track('ready')">
    <template #default><AsyncPanel :id="id" /></template>
    <template #fallback><SkeletonBlock :rows="6" /></template>
  </Suspense>
  <ErrorPanel v-if="failed" @retry="reload" />
</template>
```
