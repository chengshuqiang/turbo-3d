---
skill: vueuse
title: useEventBus
category: Utilities 工具
names: [useEventBus]
summary: 提供带类型的全局事件总线，用于无直接引用关系的组件之间发通知
---

# `useEventBus`

> VueUse（vueuse）· 分类：Utilities 工具
> 返回目录：[index.md](../index.md)

## 用途

按事件名创建一条带类型的总线，`on` 订阅、`emit` 广播、`off` 取消订阅。用于"触发者"与"接收者"之间没有父子或 store 关系的轻量通知，例如全局弹窗打开、刷新列表、命令面板执行的某条指令。

## 何时使用 / 何时不用

- 用：跨层级的一次性通知（打开某个全局弹窗、触发刷新）。
- 用：插件/指令内部需要通知业务层，不想反向依赖组件。
- 用：临时解耦，来不及设计正式状态流。
- 不用：传递业务数据流与状态，用 Pinia 或 props/emit 更可追踪。
- 不用：父子组件通信，用 `emit` / `props`。
- 不用：需要请求结果广播与订阅，改用状态库或专门的发布订阅库。

## 签名与返回值

```ts
const bus = useEventBus<Payload>('key')
const off = bus.on((payload) => {})
bus.emit(payload)
```

| 参数 / 选项         | 类型                | 说明与默认值                            |
| ------------------- | ------------------- | --------------------------------------- |
| `key`               | `string \| symbol`  | 事件名，建议用常量集中管理避免拼错      |
| `Payload`           | 泛型                | 载荷类型，`emit` 与 `on` 共用同一个泛型 |
| `bus.on(handler)`   | `(payload) => void` | 订阅，返回取消订阅函数                  |
| `bus.off(handler)`  | 同上                | 按函数引用取消订阅                      |
| `bus.once(handler)` | 同上                | 只触发一次后自动取消                    |

`on` 返回 `off` 函数（同时尽力随当前 `effectScope` 自动解绑），`bus` 本身是全局单例，不随组件销毁。

## 使用规范

1. 在 `setup` 外用 `bus.on` 时必须手动调用返回的 `off`，组件卸载后仍会收到事件并操作已销毁状态。
2. 事件名用常量或统一前缀（`app:refresh-list`），字符串拼错不会报错，只会静默收不到。
3. 同一事件多订阅者时顺序不保证，存在依赖关系要拆成不同事件或改状态流。
4. 载荷不要传组件实例或 DOM，容易造成内存泄漏，只传可序列化数据。
5. 事件总线是全局的，同一页面重复 `emit` 会触发所有历史订阅，注意文案与刷新类事件要幂等。
6. 循环 `emit` 同一事件会无限递归，触发前先判断是否已订阅自身。
7. SSR 安全：不依赖 `window`，但服务端 `emit` 不会有人接收，且全局状态会在不同请求间共享，注意清理。
8. 大量的事件名与载荷会让数据流难追踪，超过三处使用就考虑收敛为 store。

## 反例

```ts
// 错误：订阅后不取消，组件多次挂载会收到多份通知
bus.on((p) => doSomething(p))

// 错误：用事件总线同步表单状态，数据流无法追踪
const bus = useEventBus<User>('user')
bus.emit(currentUser) // 应放在 Pinia
```

## 示例

```ts
// bus.ts —— 事件集中定义，类型与事件名放在一起
import { useEventBus } from '@vueuse/core'

export interface RefreshPayload {
  scope: 'list' | 'detail'
  id?: number
}
export const refreshBus = useEventBus<RefreshPayload>('app:refresh')
```

```vue
<script setup lang="ts">
import { tryOnScopeDispose } from '@vueuse/core'
import { refreshBus } from '@/bus'

const stop = refreshBus.on(({ scope, id }) => {
  if (scope === 'list') reloadList()
  if (scope === 'detail' && id) reloadDetail(id)
})

// 在 scope 内会自动解绑，这里显式再加一层保险
onScopeDispose(stop)

// 触发刷新
function onSaved(id: number) {
  refreshBus.emit({ scope: 'detail', id })
}
</script>
```
