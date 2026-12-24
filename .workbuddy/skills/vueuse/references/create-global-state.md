---
skill: vueuse
title: createGlobalState
category: State 状态
names: [createGlobalState, createInjectionState, createSharedComposable]
summary: 把 composable 变成全局单例、按组件树注入的实例或按需创建共享实例
---

# `createGlobalState` / `createInjectionState` / `createSharedComposable`

> VueUse（vueuse）· 分类：State 状态
> 返回目录：[index.md](../index.md)

## 用途

三者都用于"让多个组件共享同一份 composable 状态"，但作用域不同：`createGlobalState` 是模块级单例（整个应用一份），`createInjectionState` 通过 provide/inject 让子树共享一份（可用不同实例隔离），`createSharedComposable` 则在有组件使用时才创建、无人使用时销毁（适合重量级共享逻辑）。

## 何时使用 / 何时不用

- 用：全局配置、用户信息、主题等确实全应用唯一的状态，用 `createGlobalState`。
- 用：希望某棵子树（如一次弹窗流程）内共享、彼此隔离，用 `createInjectionState`。
- 用：共享逻辑较重（监听、连接、大量 ref），希望没人用就释放，用 `createSharedComposable`。
- 不用：页面级/组件级状态，直接写在组件里，用全局会跨路由残留。
- 不用：需要持久化与开发工具支持，用 Pinia 更完整（有 devtools、SSR 状态序列化）。
- 不用：只是想传数据给子组件，用 props / provide。

## 签名与返回值

```ts
const useGlobalStore = createGlobalState(() => {
  const n = ref(0)
  return { n }
})
const [useProvide, useInject] = createInjectionState(() => ({ n: ref(0) }))
const useShared = createSharedComposable(() => useHeavyLogic())
```

| 参数 / 选项                         | 类型                | 说明与默认值                                  |
| ----------------------------------- | ------------------- | --------------------------------------------- |
| `fn`                                | `() => T`           | 被包装的 composable，返回值即共享内容         |
| `createInjectionState` 返回         | `[provide, inject]` | `provide()` 在父级调用，`inject()` 在子级读取 |
| `createSharedComposable` 的自动销毁 | —                   | 最后一个使用者卸载时执行 scope 清理           |

`createGlobalState` 与 `createSharedComposable` 返回可直接调用的函数；`createInjectionState` 返回二元组。

## 使用规范

1. `createGlobalState` 的状态在模块首次调用时创建，**不会**随路由切换重置，页面级数据用它会导致"回到列表还是上次的筛选"。
2. `createGlobalState` 在 SSR 下是进程级单例，多个请求会共用同一份状态造成串号，必须改为按请求创建（或换 Pinia 的 SSR 方案）。
3. `createInjectionState` 的 `inject()` 必须在 `provide()` 的子树内调用，`provide()` 未执行时拿不到值，需处理兜底。
4. `createSharedComposable` 的实例在最后一个组件卸载时销毁，重新进入页面会重新初始化，不能当持久缓存。
5. 被包装的 `fn` 内不要依赖当前组件的 props，单例场景下会绑定到首次调用的组件上。
6. 三者的状态都在 `effectScope` 内，`watch` / 定时器会随 scope 停止，但模块级单例的 scope 永不停止，需自行清理。
7. 全局状态里不要存 DOM 引用或组件实例，路由切换后会造成内存泄漏。
8. 团队内要约定"哪些状态允许全局"，否则会退化成难以追踪的隐式共享。

## 反例

```ts
// 错误：用全局单例存放列表页的筛选与分页，切走再回来数据还在
const useListState = createGlobalState(() => ({ page: ref(1), keyword: ref('') }))

// 错误：SSR 下全局单例被多个请求共享，用户看到别人的数据
const useUser = createGlobalState(() => ({ token: ref('') }))
```

## 示例

```ts
// stores/useAppConfig.ts —— 真正的全应用单例
import { createGlobalState, useStorage } from '@vueuse/core'
import { ref } from 'vue'

export const useAppConfig = createGlobalState(() => {
  // 小配置持久化，其余保持内存态
  const theme = useStorage<'light' | 'dark'>('app:theme', 'light')
  const sidebarCollapsed = ref(false)

  function toggleTheme() {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
  }

  return { theme, sidebarCollapsed, toggleTheme }
})
```

```ts
// composables/useWizard.ts —— 只在向导子树内共享，彼此隔离
import { createInjectionState } from '@vueuse/core'
import { ref } from 'vue'

const [useProvideWizard, useWizard] = createInjectionState(() => {
  const step = ref(1)
  const data = ref<Record<string, unknown>>({})
  return { step, data }
})

export { useProvideWizard, useWizard }
```

```vue
<script setup lang="ts">
// 父级提供，子级（多步表单的每一步）注入同一实例
const wizard = useProvideWizard()
</script>

<template>
  <StepOne v-if="wizard.step === 1" />
  <StepTwo v-else />
</template>
```
