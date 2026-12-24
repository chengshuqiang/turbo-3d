---
skill: vue3
title: onActivated
category: 生命周期
names: [onActivated]
summary: 被 KeepAlive 缓存的组件每次激活时触发，用于刷新数据与恢复轮询
---

# `onActivated`

> 返回目录：[index.md](../index.md)

## 用途

在组件从 `KeepAlive` 缓存中被重新插入 DOM 时执行，包括首次挂载后的激活。
属于生命周期钩子，与 `onDeactivated` 配对，用于缓存页面的刷新与状态恢复。

## 何时使用 / 何时不用

- 用：列表页从详情页返回时重新拉取数据。
- 用：恢复被 `onDeactivated` 暂停的轮询与动画。
- 用：重新计算依赖 DOM 尺寸的布局。
- 不用：组件没有放在 `KeepAlive` 内，该钩子永远不会触发。
- 不用：只关心首次渲染，用 `onMounted` 即可。

## 签名与返回值

```ts
onActivated(hook: () => void, target?: ComponentInternalInstance): void
```

无返回值；同步执行，不接收参数。

| 参数 / 选项 | 类型                        | 说明与默认值           |
| ----------- | --------------------------- | ---------------------- |
| `hook`      | `() => void`                | 激活时执行的回调       |
| `target`    | `ComponentInternalInstance` | 一般省略，指向当前实例 |
| 触发次数    | 每次激活                    | 首次挂载后也会触发一次 |

## 使用规范

1. 只能在 `setup` 同步阶段注册，且组件必须处于 `KeepAlive` 子树内。
2. 首次进入时 `onMounted` 先执行、`onActivated` 紧随其后，避免两处重复发请求。
3. 数据刷新放这里而不是只放 `onMounted`，否则返回页面时数据陈旧。
4. 激活时恢复的资源要能在 `onDeactivated` 中对称暂停，否则会叠加多份定时器。
5. 不要在钩子里直接改父级状态，容易与路由切换逻辑竞争。
6. SSR 中不会触发，服务端逻辑不要依赖它。

## 反例

```ts
// 错误：组件没有 KeepAlive 包裹，onActivated 永不执行
onActivated(() => refresh())

// 错误：每次激活都新建定时器却不清理，返回几次后请求翻倍
onActivated(() => setInterval(refresh, 5000))
```

## 示例

```ts
import { onActivated, onDeactivated, onMounted, ref } from 'vue'

const list = ref<Item[]>([])
let timer: number | undefined

// 首次进入：只做一次初始化
onMounted(() => loadOnce())

// 每次从缓存恢复：刷新数据并恢复轮询
onActivated(() => {
  refresh()
  timer = window.setInterval(refresh, 30_000)
})

// 离开页面：暂停轮询，避免后台空转
onDeactivated(() => {
  window.clearInterval(timer)
  timer = undefined
})
```
