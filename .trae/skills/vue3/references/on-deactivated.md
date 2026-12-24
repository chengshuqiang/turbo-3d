---
skill: vue3
title: onDeactivated
category: 生命周期
names: [onDeactivated]
summary: 被 KeepAlive 缓存的组件切走时触发，用于暂停轮询与动画
---

# `onDeactivated`

> 返回目录：[index.md](../index.md)

## 用途

在组件被 `KeepAlive` 移出视图但保留实例时执行，与 `onActivated` 配对。
属于生命周期钩子，用于暂停后台任务，避免缓存页面继续消耗资源。

## 何时使用 / 何时不用

- 用：离开缓存页时暂停轮询、动画、WebSocket 心跳。
- 用：记录离开时的滚动位置，返回时恢复。
- 用：清理临时的高频监听，返回时再绑定。
- 不用：组件会真正销毁，清理逻辑放 `onBeforeUnmount`。
- 不用：组件未被 `KeepAlive` 包裹，该钩子不会触发。

## 签名与返回值

```ts
onDeactivated(hook: () => void, target?: ComponentInternalInstance): void
```

无返回值；实例仍存活，只是从 DOM 中移除。

| 参数 / 选项 | 类型                        | 说明与默认值               |
| ----------- | --------------------------- | -------------------------- |
| `hook`      | `() => void`                | 失活时执行的回调           |
| `target`    | `ComponentInternalInstance` | 一般省略                   |
| 与卸载区别  | 实例保留                    | DOM 被移除但状态仍在内存中 |

## 使用规范

1. 只暂停可恢复的任务，不要在钩子里释放需要重新初始化的资源。
2. 与 `onActivated` 必须成对，暂停的任务要有对应的恢复逻辑。
3. 缓存实例仍在内存中，其内部 `watch` 与计算属性依然存活，注意数据引用。
4. 定时器在这里 `clear` 后要把变量置空，避免恢复时重复创建。
5. 该钩子不替代 `onBeforeUnmount`，真正销毁时的资源释放仍需单独处理。
6. SSR 中不会触发，服务端不要依赖它做清理。

## 反例

```ts
// 错误：只暂停不恢复，返回页面后轮询再也不工作
onDeactivated(() => clearInterval(timer))

// 错误：在失活时销毁图表实例，返回页面时一片空白
onDeactivated(() => chart.value?.dispose())
```

## 示例

```ts
import { onActivated, onDeactivated, ref } from 'vue'

const timer = ref<number | null>(null)
const playing = ref(false)

function tick() {
  // 省略：拉取最新数据
}

// 进入页面时启动轮询
onActivated(() => {
  if (timer.value === null) timer.value = window.setInterval(tick, 30_000)
})

// 切走时暂停，并置空句柄方便下次重建
onDeactivated(() => {
  if (timer.value !== null) {
    window.clearInterval(timer.value)
    timer.value = null
  }
  playing.value = false
})
```
