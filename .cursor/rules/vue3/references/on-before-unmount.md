---
skill: vue3
title: onBeforeUnmount
category: 生命周期
names: [onBeforeUnmount]
summary: 组件卸载前触发，此时实例与 DOM 仍可用，是释放资源的主入口
---

# `onBeforeUnmount`

> 返回目录：[index.md](../index.md)

## 用途

在组件实例即将被卸载、但尚未销毁时执行，此时组件仍完全可用，DOM 也还在。
属于生命周期钩子，是清理定时器、事件监听、观察器与第三方实例的推荐时机。

## 何时使用 / 何时不用

- 用：清理 `setInterval`、`addEventListener`、`ResizeObserver`。
- 用：销毁图表、编辑器、地图等第三方实例。
- 用：取消未完成的请求，避免回调写入已卸载组件。
- 不用：composable 需要在 `effectScope` 中复用，改用 `onScopeDispose`。
- 不用：只是从缓存中切走但仍保留实例，用 `onDeactivated`。

## 签名与返回值

```ts
onBeforeUnmount(hook: () => void, target?: ComponentInternalInstance): void
```

无返回值；同步执行，此时 `this` 与模板引用仍有效。

| 参数 / 选项 | 类型                        | 说明与默认值     |
| ----------- | --------------------------- | ---------------- |
| `hook`      | `() => void`                | 卸载前执行的回调 |
| `target`    | `ComponentInternalInstance` | 一般省略         |
| DOM 状态    | 仍存在                      | 之后才被移除     |

## 使用规范

1. 所有外部副作用都要在这里对称释放：定时器、监听、观察器、实例。
2. 清理必须幂等，避免与其他清理路径重复执行导致报错。
3. 不要在钩子里修改响应式状态，卸载过程中会触发无意义更新并可能告警。
4. 取消请求用 `AbortController`，不要只依赖标志位判断。
5. 第三方实例的 `dispose` 需要传原始实例，`shallowRef` + `markRaw` 场景直接从 `.value` 取。
6. 只在 `setup` 同步阶段注册；异步注册会在组件销毁后漏掉。
7. 服务端渲染中不会执行，服务端申请的资源要自行收尾。

## 反例

```ts
// 错误：注册监听时用了匿名函数，卸载时无法移除
onMounted(() => window.addEventListener('resize', () => sync()))
onBeforeUnmount(() => window.removeEventListener('resize', () => sync()))

// 错误：在卸载钩子里改状态触发额外渲染
onBeforeUnmount(() => (visible.value = false))
```

## 示例

```ts
import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import * as echarts from 'echarts'

const chart = shallowRef<echarts.ECharts | null>(null)
const el = useTemplateRef<HTMLDivElement>('box')
let timer: number | undefined

const onResize = () => chart.value?.resize()

onMounted(() => {
  chart.value = markRaw(echarts.init(el.value!))
  window.addEventListener('resize', onResize) // 用具名函数便于移除
  timer = window.setInterval(() => chart.value?.resize(), 5000)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  window.clearInterval(timer)
  chart.value?.dispose() // 释放第三方实例
})
```
