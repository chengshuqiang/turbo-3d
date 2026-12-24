---
skill: echarts
title: bar
category: 图表类型：基础（`series.type`）
names: [bar]
summary: 以矩形长度对比离散类目数值，支持分组、堆叠、横向条形与双轴。
---

# `bar`

> ECharts（echarts）· 分类：图表类型：基础（`series.type`）
> 返回目录：[index.md](../index.md)

## 用途

用于「若干离散类目 + 一个数值维度」的比较，视觉形态是等宽矩形，长度编码数值。类目数量适中（≤30）时最易读；类目多或名称长时把类目轴放到 `yAxis`，变成横向条形图。堆叠可表达「总量 + 构成」，但会削弱类目间的直接比较。

## 何时使用 / 何时不用

- 用：类目型数据（部门、渠道、机型、月份）之间比较大小或排名。
- 用：需要堆叠展示「总量由哪几部分构成」，且关注的是总量。
- 用：横向条形图展示长文案类目（如问卷选项），避免轴标签斜排。
- 不用：连续时间趋势（>12 个时间点）改用 `line`，柱体太密会退化成色块。
- 不用：构成占比是唯一目的时用 `pie` 或百分比堆叠条形，比绝对值堆叠直观。
- 不用：两个数值维度的相关性分析用 `scatter`，柱状图无法表达分布。

## 关键配置 / API

| 配置项 / 方法               | 说明与取值                                                        | 默认值或注意事项                                          |
| --------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------- |
| `type`                      | 固定 `'bar'`；横向条形不是新类型，而是让 `yAxis.type: 'category'` | 与 `xAxis`/`yAxis` 的 `type` 组合决定方向                 |
| `stack`                     | 字符串分组名，同名字段才会堆叠在一起                              | 默认不堆叠；名字写错会变成并排而不是堆叠                  |
| `barWidth` / `barMaxWidth`  | 柱宽像素值，或百分比字符串；`barMaxWidth` 只设上限                | 留空由类目宽度和系列数自动分配，通常只设 `barMaxWidth`    |
| `barGap` / `barCategoryGap` | 同类别内系列间距、不同类别间间距，百分比或像素                    | `barGap: '-100%'` 可做重叠柱（背景柱 + 前景柱）           |
| `label`                     | `show`、`position: 'top'/'inside'`、`formatter`                   | 类目多时会重叠，配合 `axisLabel.hideOverlap` 或只标注极值 |
| `itemStyle.borderRadius`    | 圆角像素数组，如 `[4, 4, 0, 0]`                                   | 堆叠时中间段不要设圆角，会露出缺口                        |
| `large` / `largeThreshold`  | 大数据量渲染优化开关与阈值                                        | 仅在柱数极大时有意义，开启后部分交互样式失效              |
| `yAxisIndex`                | 使用第几个 `yAxis`，配合多轴                                      | 双轴必须两侧量纲可比，否则误导读者                        |

## 使用规范

1. 按需注册：`import { BarChart } from 'echarts/charts'`，并注册 `GridComponent`；用 tooltip/legend 时补 `TooltipComponent`、`LegendComponent`，漏注册就是静默空白。
2. 容器必须有确定高度（如 `height: 320px`），`init` 前确认 `clientHeight > 0`；柱状图对高度尤其敏感，高度为 0 时只剩一条轴线。
3. 实例存于 `shallowRef`/`useRef`，不要放进深度响应式对象；卸载时 `dispose()` 并置空引用。
4. 用 `ResizeObserver` 监听容器而不是只监听 `window`，侧栏折叠、Tab 切换后要 `resize()`。
5. 系列数量或 `stack` 分组变化时 `setOption(option, { notMerge: true })`，否则旧系列会残留在图例里。
6. 单系列柱数超过数千时开 `large: true` 并关闭 `animation`，同时用 `dataZoom` 限定可视区间，而不是把全部类目压进一屏。
7. 坑：`barWidth` 固定值 + `dataZoom` 缩放会导致柱体在放大后变得极宽，替代方案是只设 `barMaxWidth`。
8. 坑：堆叠系列与非堆叠系列混排时，同一类目下柱宽按参与并排的系列数重新分配，视觉宽度会不一致，需分组拆成两个 `grid` 或统一堆叠。
9. 双轴时 `yAxisIndex` 必须与 `yAxis` 数组下标严格对应，两个轴的 `min`/`max`/`splitNumber` 建议对齐，避免网格线错位。

## 反例

```ts
// 错误：stack 名不一致，本意堆叠却渲染成并排
series: [
  { type: 'bar', name: '线上', stack: 'total', data: [120, 132] },
  { type: 'bar', name: '线下', stack: 'sum', data: [60, 72] },
]
```

```tsx
// 错误：容器高度为 auto，初始化后图表高度为 0
<div id="chart" style={{ width: '100%', height: 'auto' }} />
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([BarChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, // 柱图用 shadow 指示器
  legend: { top: 0 },
  grid: { left: 48, right: 16, top: 48, bottom: 32 },
  xAxis: { type: 'category', data: ['Q1', 'Q2', 'Q3', 'Q4'] },
  yAxis: { type: 'value', name: '万元' },
  series: [
    {
      name: '线上',
      type: 'bar',
      stack: 'total',
      barMaxWidth: 32,
      itemStyle: { borderRadius: [4, 4, 0, 0] },
      data: [120, 132, 101, 134],
    },
    {
      name: '线下',
      type: 'bar',
      stack: 'total',
      barMaxWidth: 32,
      data: [60, 72, 71, 74], // 中间段不设圆角，避免堆叠处露白
    },
  ],
}

const chart = echarts.init(document.getElementById('chart')!, undefined, { renderer: 'canvas' })
chart.setOption(option)
```
