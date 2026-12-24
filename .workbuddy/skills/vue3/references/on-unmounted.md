---
skill: vue3
title: onUnmounted
category: 生命周期
names: [onUnmounted]
summary: 组件实例销毁后触发，用于清理全局缓存中对自身的引用
---

# `onUnmounted`

> 返回目录：[index.md](../index.md)

## 用途

在组件实例完全销毁、DOM 已移除之后执行，此时组件内部的响应式效果都已停止。
属于生命周期钩子，用于释放不依赖 DOM 的残留引用，如全局缓存、事件中心的订阅。

## 何时使用 / 何时不用

- 用：从全局注册表、缓存 Map 中移除自身引用。
- 用：取消事件总线或自定义事件中心的订阅。
- 用：清理不需要 DOM 就能释放的全局状态。
- 不用：释放定时器、监听、第三方实例，`onBeforeUnmount` 更合适且更安全。
- 不用：缓存页面切走的场景，用 `onDeactivated`。

## 签名与返回值

```ts
onUnmounted(hook: () => void, target?: ComponentInternalInstance): void
```

无返回值；此时组件实例已失效，模板引用为 `null`。

| 参数 / 选项 | 类型                        | 说明与默认值     |
| ----------- | --------------------------- | ---------------- |
| `hook`      | `() => void`                | 销毁后执行的回调 |
| `target`    | `ComponentInternalInstance` | 一般省略         |
| 执行次数    | 1 次                        | 真正销毁时执行   |

## 使用规范

1. 此阶段不要访问 DOM 或模板引用，元素已被移除。
2. 不要在这里修改响应式状态，视图不会再更新，属无效操作。
3. 需要访问组件内部状态的清理逻辑放到 `onBeforeUnmount`。
4. 清理操作要幂等，避免与其他路径重复执行时报错。
5. 只在 `setup` 同步阶段注册，异步注册可能永远不会执行。
6. SSR 中不会执行，服务端资源需在请求结束时统一释放。

## 反例

```ts
// 错误：此时 DOM 已移除，读取元素得到 null
onUnmounted(() => {
  chart.value = el.value!.offsetHeight
})

// 错误：在销毁后修改状态，视图不会响应
onUnmounted(() => {
  loading.value = false
})
```

## 示例

```ts
import { onBeforeUnmount, onMounted, onUnmounted } from 'vue'

// 全局实例缓存：键为组件唯一 id
const registry = new Map<string, string>()
const uid = 'user-card-1'

let unsubscribe: (() => void) | null = null

onMounted(() => {
  registry.set(uid, 'mounted')
  unsubscribe = subscribe()
})

// 需要组件内部状态的清理放这里
onBeforeUnmount(() => unsubscribe?.())

// 实例已销毁，只做全局缓存收尾
onUnmounted(() => registry.delete(uid))
```
