---
skill: echarts
title: echarts.use
category: 实例 API
names: [echarts.use, echarts.dispose, echarts.graphic]
summary: 按需注册图表、组件与渲染器，配合全局销毁与 graphic 工具构造渐变等图元。
---

# `echarts.use` / `echarts.dispose` / `echarts.graphic`

> ECharts（echarts）· 分类：实例 API
> 返回目录：[index.md](../index.md)

## 用途

`echarts.use([...])` 是 `echarts/core` 按需引入的注册入口：把用到的图表（`BarChart`）、组件（`GridComponent`/`TooltipComponent`）与渲染器（`CanvasRenderer`）挂到核心包上。`echarts.dispose(domOrInstance)` 是不持有实例引用时的全局销毁兜底。`echarts.graphic` 提供 `LinearGradient`/`RadialGradient`/`extendShape` 等图元工具，用于渐变填充与自定义图形。

## 何时使用 / 何时不用

- 用：生产代码使用 `echarts/core`，必须显式注册所有图表、坐标系与组件。
- 用：容器由第三方控制、拿不到实例引用时，用 `echarts.dispose(dom)` 兜底清理。
- 用：需要渐变填充（柱体渐变、面积渐变）时用 `graphic.LinearGradient`。
- 不用：原型脚本或一次性 demo，可直接 `import * as echarts from 'echarts'`（全量包体积大）。
- 不用：已经用全量包 `echarts`，再逐个 `use` 属于重复注册，没有收益。
- 不用：只需要常量颜色，直接写色值即可，不必构造渐变对象。

## 关键配置 / API

| 方法                                                       | 说明与取值               | 默认值或注意事项             |
| ---------------------------------------------------------- | ------------------------ | ---------------------------- |
| `echarts.use([...])`                                       | 注册图表/组件/渲染器数组 | 必须在任何 `init` 之前完成   |
| `echarts.dispose(target)`                                  | 传 DOM 或实例，全局销毁  | 找不到实例时静默返回         |
| `echarts.graphic.LinearGradient(x, y, x2, y2, colorStops)` | 线性渐变                 | 坐标为 0~1 的相对值          |
| `echarts.graphic.RadialGradient(x, y, r, colorStops)`      | 径向渐变                 | 适合饼图/热力光晕            |
| `echarts.graphic.extendShape({...})`                       | 自定义图形类             | 用于 `custom` 系列的高级绘制 |
| `echarts.graphic.registerShape(...)`                       | 注册图形供 `custom` 使用 | 以版本支持为准               |

## 使用规范

1. 一个 `use` 调用可传数组，集中在一处注册便于审计；分散注册最容易出现「某个页面漏注册某个组件」。
2. 容器高度确定；`use` 与尺寸无关，但漏注册的表现往往是「空白」，容易与容器尺寸问题混淆，先查注册再查尺寸。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；用 `echarts.dispose(dom)` 兜底时同样要把业务引用置空。
4. `ResizeObserver` 触发 `resize()`；注册是一次性的全局行为，重复注册不会报错但也没有意义。
5. 坑：`echarts/core` 下漏注册图表或组件不会报错，只会静默空白/部分不显示，必须按清单逐项核对。
6. 坑：图表与组件来自两个不同入口（`echarts/charts` 与 `echarts/components`），`radar` 这类既是图表又需要坐标系组件的场景，两个都要注册。
7. 坑：多个 bundle 或微前端子应用各自注册同一模块，可能产生实例不共享、体积翻倍的隐性问题。
8. 坑：`graphic.LinearGradient` 的坐标是 0~1 相对值，写像素值会让渐变完全不可见。

## 反例

```ts
// 错误：先 init 后 use，当前实例不生效
const chart = echarts.init(dom)
echarts.use([BarChart])
```

```ts
// 错误：渐变坐标写像素值，渐变不可见
color: new echarts.graphic.LinearGradient(0, 0, 100, 0, [...])
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { BarChart, LineChart, PieChart } from 'echarts/charts'
import {
  GridComponent,
  LegendComponent,
  TitleComponent,
  TooltipComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

// 所有注册在 init 之前集中完成
echarts.use([
  BarChart,
  LineChart,
  PieChart,
  GridComponent,
  LegendComponent,
  TitleComponent,
  TooltipComponent,
  CanvasRenderer,
])

// graphic 工具：构造渐变填充（坐标 0~1 为相对值）
const barGradient = new echarts.graphic.LinearGradient(0, 0, 0, 1, [
  { offset: 0, color: '#5b9bff' },
  { offset: 1, color: '#1f5fd6' },
])

const chart = echarts.init(document.getElementById('chart')!, 'brand', { renderer: 'canvas' })
chart.setOption({
  xAxis: { type: 'category', data: ['A', 'B', 'C'] },
  yAxis: { type: 'value' },
  series: [{ type: 'bar', itemStyle: { color: barGradient }, data: [12, 18, 9] }],
})

// 全局销毁兜底（拿不到实例引用时）
function disposeByDom(dom: HTMLElement) {
  echarts.dispose(dom)
}
```
