---
skill: vue3
title: onMounted
category: 生命周期
names: [onMounted]
summary: 组件挂载完成后触发，此时可访问 DOM 并初始化依赖元素的逻辑
---

# `onMounted`

> 返回目录：[index.md](../index.md)

## 用途

在组件首次挂载到 DOM 之后执行，此时模板引用已就绪，可以安全访问真实元素。
属于生命周期钩子，是最常用的初始化入口，用于第三方库初始化、首次请求与焦点管理。

## 何时使用 / 何时不用

- 用：初始化图表、编辑器、地图等需要真实容器的第三方库。
- 用：首屏数据请求，且依赖 DOM 尺寸或用户可见状态。
- 用：聚焦输入框、滚动到指定位置。
- 不用：数据请求不依赖 DOM，可在 `setup` 顶层直接发起，减少等待。
- 不用：缓存页面的刷新逻辑，用 `onActivated`。

## 签名与返回值

```ts
onMounted(hook: () => void, target?: ComponentInternalInstance): void
```

无返回值；只在首次挂载后执行一次，更新与重新激活都不会触发。

| 参数 / 选项 | 类型                        | 说明与默认值       |
| ----------- | --------------------------- | ------------------ |
| `hook`      | `() => void`                | 挂载后执行的回调   |
| `target`    | `ComponentInternalInstance` | 一般省略           |
| 执行顺序    | 子组件先于父组件            | 跨组件初始化需注意 |

## 使用规范

1. SSR 中不会执行，服务端不要依赖它；首屏数据请用 `onServerPrefetch`。
2. 只能在 `setup` 同步阶段注册，`await` 之后注册会漏掉本次挂载。
3. 子组件的 `onMounted` 先于父组件，父子都要操作同一元素时注意顺序。
4. 异步回调要判断组件是否已卸载，或使用 `AbortController` 取消请求。
5. 第三方实例初始化后必须在 `onBeforeUnmount` 中销毁，避免内存泄漏。
6. 大量组件集中在这里发请求会造成请求瀑布，能合并的请求应上提。
7. 模板引用可能为 `null`（`v-if` 条件未满足），访问前必须判空。

## 反例

```ts
// 错误：await 之后才注册，挂载阶段已过，钩子不会执行
onMounted(async () => {
  await load()
  onMounted(() => initChart())
})

// 错误：不判空直接使用模板引用
onMounted(() => input.value.focus())
```

## 示例

```ts
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import * as echarts from 'echarts'

const box = useTemplateRef<HTMLDivElement>('box')
let chart: echarts.ECharts | null = null

onMounted(() => {
  const el = box.value
  if (!el) return // v-if 场景下可能尚未渲染
  chart = markRaw(echarts.init(el))
  chart.setOption({ series: [] })
})

// 实例必须对称销毁
onBeforeUnmount(() => chart?.dispose())
```
