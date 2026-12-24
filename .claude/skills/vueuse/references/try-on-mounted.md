---
skill: vueuse
title: tryOnMounted
category: Component 组件
names: [tryOnMounted, tryOnBeforeMount, tryOnBeforeUnmount, tryOnUnmounted, tryOnScopeDispose]
summary: 在没有组件实例时安全注册生命周期钩子的容错版本，不满足条件则静默跳过
---

# `tryOnMounted` / `tryOnBeforeMount` / `tryOnBeforeUnmount` / `tryOnUnmounted` / `tryOnScopeDispose`

> VueUse（vueuse）· 分类：Component 组件
> 返回目录：[index.md](../index.md)

## 用途

在可能没有组件实例的位置（composable、工具库、VueUse 内部实现）注册生命周期钩子。与原生 `onMounted` 不同，它检测不到当前实例或处于 SSR 时不会抛警告，而是静默跳过，因此适合写"既能被组件调用、也能在测试或工具函数中调用"的通用逻辑。

## 何时使用 / 何时不用

- 用：自研 composable 内部需要挂载后执行，但不确定调用方是否在 `setup` 中。
- 用：库代码需要在 SSR 环境下不执行浏览器相关初始化。
- 用：需要 `tryOnScopeDispose` 注册清理逻辑，且允许在无 scope 时跳过。
- 不用：明确在组件 `setup` 内，直接用 `onMounted`，出错即暴露问题。
- 不用：需要 `nextTick` 或 `watch` 级时机的逻辑，改用 `watch` / `nextTick`。
- 不用：想在测试里强制执行，用原生钩子并包一层组件更可靠。

## 签名与返回值

```ts
tryOnMounted(fn, (sync = true))
tryOnBeforeUnmount(fn)
tryOnScopeDispose(fn, (failSilently = true))
```

| 参数 / 选项    | 类型         | 说明与默认值                                         |
| -------------- | ------------ | ---------------------------------------------------- |
| `fn`           | `() => void` | 要执行的副作用，宏任务外不要写成 async 阻塞          |
| `sync`         | `boolean`    | `tryOnMounted` 是否在挂载后同步执行，默认 `true`     |
| `failSilently` | `boolean`    | `tryOnScopeDispose` 无 scope 时是否静默，默认 `true` |

无返回值。钩子是否真正注册取决于调用时是否存在组件实例或 `effectScope`。

## 使用规范

1. 静默跳过是特性也是风险：组件外调用时钩子根本不执行，初始化逻辑失效且无任何提示，必须自己验证执行路径。
2. SSR 安全：这组 API 在服务端渲染时自动跳过，但回调体内部的 `window` 访问仍要在客户端才会执行，不要在回调外提前读。
3. `tryOnScopeDispose` 配合 `effectScope()` 是组件外管理资源的正解：先建 scope，再注册清理。
4. 不要用它替代正确的依赖注入；在 Pinia action 里注册清理本就不该发生，应把逻辑收进组件或 store 的生命周期。
5. 钩子里注册的定时器/监听，最好同步在这里注册其清理函数，避免拆到别处漏掉。
6. 多次调用会注册多个钩子，重复初始化会成倍执行，注意加幂等判断。
7. 异步初始化放在钩子内时自行处理竞态（组件可能已卸载），卸载标记需在 `tryOnUnmounted` 中置位。
8. 无法确定行为时优先写显式 `onMounted`，让 Vue 的警告帮你发现作用域错误。

## 反例

```ts
// 错误：在 Pinia action 里调用，钩子从不执行，初始化静默丢失
export const useUserStore = defineStore('user', {
  actions: {
    init() {
      tryOnMounted(() => this.fetchProfile()) // 永远不跑
    },
  },
})

// 错误：用 tryOnMounted 掩盖"本该在 setup 调用"的错误
```

## 示例

```ts
// composables/useViewportHeight.ts
import { ref } from 'vue'
import { tryOnMounted, tryOnScopeDispose } from '@vueuse/core'

export function useViewportHeight() {
  const height = ref(0)

  function measure() {
    height.value = window.innerHeight // 只在客户端回调内访问
  }

  // 组件内调用：挂载后执行；无实例时静默跳过
  tryOnMounted(() => {
    measure()
    window.addEventListener('resize', measure, { passive: true })
  })

  // 统一在这里注册清理，避免和注册点分离
  tryOnScopeDispose(() => {
    window.removeEventListener('resize', measure)
  })

  return { height }
}
```
