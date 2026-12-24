---
skill: echarts
title: tooltip
category: option 组件：数据与交互
names: [tooltip]
summary: 提供悬停或点击时的详细读数浮层，是图表从概览进入具体数值的主要通道。
---

# `tooltip`

> ECharts（echarts）· 分类：option 组件：数据与交互
> 返回目录：[index.md](../index.md)

## 用途

`tooltip` 是交互读数浮层：鼠标悬停（或点击）时显示该数据项/该类目的具体数值与系列名。它弥补了图形只能表达量级的局限，是「趋势图看结论、tooltip 看数字」的标配。触发方式由 `trigger` 决定：`'axis'` 聚合同一类目的所有系列，`'item'` 只显示单个图形元素。

## 何时使用 / 何时不用

- 用：几乎所有含数值的图表，都需要一个精确读数的入口。
- 用：多系列趋势对比，`trigger: 'axis'` 一次读出同一时点的全部系列。
- 用：地图/散点需要展示附加字段（名称、坐标、排名），用 `formatter` 定制。
- 不用：纯装饰图或数值不重要的示意图。
- 不用：移动端以滑动浏览为主时，改用常驻标注（`label`）或点击触发的详情面板。
- 不用：需要多行表格排版的复杂读数，用外部联动面板承载。

## 关键配置 / API

| 配置项 / 方法                | 说明与取值                                              | 默认值或注意事项                                 |
| ---------------------------- | ------------------------------------------------------- | ------------------------------------------------ |
| `trigger`                    | `'item'`/`'axis'`/`'none'`                              | 直角坐标趋势用 `'axis'`，`pie`/`map` 用 `'item'` |
| `axisPointer.type`           | `'line'`/`'shadow'`/`'cross'`                           | 柱图用 `'shadow'`，K 线/散点用 `'cross'`         |
| `formatter`                  | 字符串模板或回调函数                                    | 回调返回 HTML 时注意转义，防 XSS                 |
| `valueFormatter`             | 统一数值格式化（如加单位）                              | v5 后推荐用它替代在 `formatter` 里拼单位         |
| `confine`                    | 限制在容器内显示                                        | 小容器必开，否则浮层被裁                         |
| `appendToBody`               | 挂到 `body` 上避免被父级 `overflow` 裁剪                | 与 `confine` 二选一                              |
| `triggerOn`                  | `'mousemove'`/`'click'`/`'mousemove\|click'`            | 移动端建议 `'click'`                             |
| `enterable`                  | 浮层可进入（可点击里面内容）                            | 默认 `false`，需要复制/跳转链接时开启            |
| `order`                      | `'seriesAsc'`/`'seriesDesc'`/`'valueAsc'`/`'valueDesc'` | 多系列排序，便于读数                             |
| `className` / `extraCssText` | 自定义样式类与内联样式                                  | 样式在 canvas 外的浮层 DOM 上生效                |

## 使用规范

1. 按需注册 `TooltipComponent`；联动准线还需 `AxisPointerComponent`，漏注册时浮层不出现（且无报错）。
2. 容器高度确定；浮层是容器内的 DOM，容器 `overflow: hidden` 且没开 `confine`/`appendToBody` 时会被裁掉。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；不要在每次 `setOption` 后重复 `on('showTip')` 之类的绑定。
4. `ResizeObserver` 触发 `resize()`；`confine` 模式下浮层位置依赖容器尺寸，resize 后自动重算。
5. 坑：`trigger: 'axis'` 在无坐标系的图表（`pie`/`funnel`）上不生效，必须用 `'item'`。
6. 坑：`formatter` 里拼 HTML 时若数据来自用户输入，存在 XSS 风险，必须转义或改用 `valueFormatter`。
7. 坑：`formatter` 每次移动都会调用，里面不要做重计算或发请求，否则悬停即卡顿。
8. 坑：大数据（上万点）保持 `trigger: 'axis'` 并关闭 `axisPointer` 的动画，逐点 `'item'` 命中在大数据下开销更高。
9. 坑：`appendToBody: true` 时浮层脱离容器坐标系，容器滚动/弹窗关闭后可能残留，需配合页面结构评估。

## 反例

```ts
// 错误：饼图用 axis 触发，浮层永远不出现
tooltip: { trigger: 'axis' },
series: [{ type: 'pie', data: [{ value: 1, name: 'A' }] }]
```

```ts
// 错误：直接把用户输入拼进 HTML，存在 XSS 风险
formatter: (p) => `<b>${p.name}</b>: ${p.value}`
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { AxisPointerComponent, GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([LineChart, GridComponent, TooltipComponent, AxisPointerComponent, CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'cross', label: { show: false } },
    confine: true, // 小容器内不被裁切
    order: 'valueDesc', // 多系列按数值降序，便于读数
    valueFormatter: (v) => (typeof v === 'number' ? `${v} 件` : String(v)), // 统一单位
    extraCssText: 'box-shadow: 0 2px 8px rgba(0,0,0,.12); border-radius: 6px;',
  },
  grid: { left: 56, right: 24, top: 32, bottom: 40 },
  xAxis: { type: 'category', data: ['6-01', '6-02', '6-03', '6-04'] },
  yAxis: { type: 'value' },
  series: [
    { name: '线上', type: 'line', smooth: true, data: [120, 132, 101, 134] },
    { name: '线下', type: 'line', smooth: true, data: [60, 72, 71, 74] },
  ],
}
```
