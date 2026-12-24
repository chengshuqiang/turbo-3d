---
skill: echarts
title: dispose()
category: 实例 API
names: [dispose()]
summary: 销毁图表实例，释放 canvas、事件监听、动画定时器与内存，卸载时必须调用。
---

# `dispose()`

> ECharts（echarts）· 分类：实例 API
> 返回目录：[index.md](../index.md)

## 用途

`dispose()` 彻底销毁一个图表实例：移除 canvas/SVG 节点、解绑内部事件、停止动画与定时器、释放实例持有的数据。它是 ECharts 生命周期里唯一不可省的清理动作；组件卸载、路由离开、主题切换、地图切换时都必须调用，否则内存持续上涨、事件回调重复触发。

## 何时使用 / 何时不用

- 用：组件卸载 / 路由跳转 / 弹窗关闭时。
- 用：切换主题（`init` 的 `theme` 不可变）时先 `dispose` 再重建。
- 用：同一 DOM 上要换渲染器（`canvas` ↔ `svg`）或换地图时。
- 不用：只是数据或配置变化，用 `setOption`；重建实例代价高且会丢交互状态。
- 不用：想只清空内容，用 `clear()`（保留实例）而不是 `dispose`。
- 不用：容器要移到别处时，销毁重建比直接改 DOM 更稳妥，但要注意保存用户视角状态。

## 关键配置 / API

| 方法                            | 说明与取值               | 默认值或注意事项                                   |
| ------------------------------- | ------------------------ | -------------------------------------------------- |
| `chart.dispose()`               | 销毁实例                 | 之后调用任何实例方法都会报错                       |
| `echarts.dispose(dom)`          | 按容器销毁实例           | 适合拿不到实例引用时兜底                           |
| `chart.clear()`                 | 清空图表内容但保留实例   | 之后可继续 `setOption`，不需要重新 `init`          |
| `echarts.getInstanceByDom(dom)` | 销毁前先确认是否已有实例 | 避免重复 `init` 导致告警与内存泄漏                 |
| `chart.isDisposed()`            | 判断是否已销毁           | 在异步回调里调用前建议先判断                       |
| `chart.off(event, handler)`     | 解绑业务注册的事件       | `dispose` 会解绑内部事件，但业务闭包引用需自己释放 |
| `ResizeObserver.disconnect()`   | 断开尺寸监听             | 不属于实例内部，必须自己清理                       |

## 使用规范

1. 按需注册的模块与 `dispose` 无关，但务必保证「一次 `init` 对应一次 `dispose`」，成对出现是排查内存泄漏的第一原则。
2. 容器高度确定；销毁后容器 DOM 仍在，若外部逻辑还要复用该容器，重新 `init` 前先确认 `clientHeight > 0`。
3. 实例存 `shallowRef`/`useRef`，`dispose()` 后立即把引用置空（`null`），防止后续异步回调误用已销毁实例。
4. 清理顺序：断开 `ResizeObserver` → 解绑业务事件 → `dispose()` → 置空引用。顺序反了可能在回调里访问已销毁实例。
5. 坑：`dispose` 后再调用 `setOption`/`resize`/`dispatchAction` 会直接抛错，异步请求返回时组件可能已卸载，必须先判空。
6. 坑：对同一 DOM 重复 `init` 而不 `dispose`，ECharts 会告警并保留旧实例，导致「改配置无效」「内存翻倍」这类难查问题。
7. 坑：切换主题只能「销毁 + 重建」，改 `init` 后无法变更主题；重建时要重新 `registerTheme` 之前的状态。
8. 坑：地图/三维实例占用显存或大体积 GeoJSON，不 `dispose` 的表现是页面切几次后明显变卡，甚至 WebGL 上下文丢失。

## 反例

```ts
// 错误：卸载时只清空 DOM，没有 dispose，实例与定时器仍在
useEffect(
  () => () => {
    domRef.current!.innerHTML = ''
  },
  [],
)
```

```ts
// 错误：异步数据返回时组件已卸载，仍调用 setOption
const res = await fetchData()
chart.setOption({ series: [{ data: res }] }) // 应判断 isDisposed 或已置空
```

## 示例

```ts
import { onBeforeUnmount, ref, watch } from 'vue'
import * as echarts from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer])

const domRef = ref<HTMLDivElement | null>(null)
const chart = ref<echarts.ECharts | null>(null) // shallowRef 亦可，不要用深层响应式
let observer: ResizeObserver | null = null

function mount() {
  if (!domRef.current || domRef.current.clientHeight === 0) return
  chart.value = echarts.init(domRef.current)
  observer = new ResizeObserver(() => chart.value?.resize())
  observer.observe(domRef.current)
}

onBeforeUnmount(() => {
  observer?.disconnect() // 1. 先断开尺寸监听
  observer = null
  chart.value?.dispose() // 2. 销毁实例
  chart.value = null // 3. 置空引用，防异步回调误用
})
```
