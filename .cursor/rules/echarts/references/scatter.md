---
skill: echarts
title: scatter
category: 图表类型：基础（`series.type`）
names: [scatter]
summary: 用二维点位呈现两个数值维度的相关性，可用大小与颜色编码第三维。
---

# `scatter`

> ECharts（echarts）· 分类：图表类型：基础（`series.type`）
> 返回目录：[index.md](../index.md)

## 用途

表达两个数值维度之间的相关性与分布，视觉形态是散点云。点位密集处即高密度区，适合发现离群点、聚类与相关性方向；第三、第四维可用 `symbolSize` 与 `itemStyle.color`（或 `visualMap`）继续编码。

## 何时使用 / 何时不用

- 用：两个连续数值变量的关系探查（客单价 vs 复购率、面积 vs 价格）。
- 用：需要同时编码 3~4 维（x、y、大小、颜色）的多变量分析。
- 用：点数在数百到数万之间，关注分布而非逐个读数。
- 不用：横轴是离散无序类目时用 `bar`，散点在类目轴上会挤成竖条。
- 不用：只看单变量分布用 `histogram`（柱状频数），散点无法直接读出频数。
- 不用：需要精确比较具体数值时用表格或条形图，散点只给趋势。

## 关键配置 / API

| 配置项 / 方法               | 说明与取值                                                              | 默认值或注意事项                                                     |
| --------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `symbolSize`                | 数字、数组 `[w, h]` 或回调 `(val) => number`                            | 回调里 `val` 是整条数据项，可用 `val[2]` 映射第三维                  |
| `large` / `largeThreshold`  | 大数据量渲染开关与阈值                                                  | `largeThreshold` 默认 `2000`；开启后 `symbolSize` 回调等部分特性受限 |
| `symbol`                    | `'circle'/'rect'/'triangle'/'diamond'/'pin'/'arrow'` 或 `'image://url'` | 点数多时用 `'circle'`，异形符号开销更大                              |
| `xAxis.type` / `yAxis.type` | 通常都为 `'value'`，可设 `scale: true`                                  | 默认从 0 起，聚类被压缩在角落时关掉 0 基线                           |
| `itemStyle.opacity`         | 点的不透明度                                                            | 点重叠严重时用 0.4~0.6 或改 `heatmap`                                |
| `emphasis.scale`            | 悬停放大倍数或 `false`                                                  | 大数据下建议 `false`，避免逐点重绘                                   |
| `data`                      | `[[x, y], [x, y, extra]]` 或对象数组                                    | 第三位以后不会被自动使用，需在回调/`visualMap` 中读取                |

## 使用规范

1. 按需注册 `ScatterChart` + `GridComponent` + `TooltipComponent`；漏 `GridComponent` 时直角坐标系不渲染，图面空白。
2. 容器高度确定、`init` 前尺寸非 0；散点图常与相关系数文字同屏，`grid` 要为文字预留空间。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；不要在渲染函数里每次 `init`。
4. 用 `ResizeObserver` 触发 `resize()`，散点图在窄容器里点会互相遮挡，必要时减少点数或改 `heatmap`。
5. 系列分组变化（如按类别拆多系列）用 `notMerge: true`；仅数据变化直接 merge 即可保留 zoom 状态。
6. 点数过万开 `large: true`、关闭 `animation`，并配合 `dataZoom`/`visualMap` 缩窗；否则交互明显卡顿。
7. 坑：不要为每个点建一个 series（图例爆炸、性能骤降），分类用 `visualMap` 或 `dataset` 的 `seriesLayoutBy` 分组。
8. 坑：`symbolSize` 回调返回 0 时点不可见也不可点击，不要用 0 表示缺值，用 `null` 数据项。
9. 坑：`large: true` 后自定义 `symbol`、`itemStyle` 逐项样式会失效或降级，需要逐点样式时不要开。

## 反例

```ts
// 错误：每个点一个 series，图例上百项且无法交互
points.map((p, i) => ({ type: 'scatter', name: `p${i}`, data: [[p.x, p.y]] }))
```

```ts
// 错误：y 轴保留 0 基线，聚类被压成一条线
yAxis: {
  type: 'value'
}
// 应改为 yAxis: { type: 'value', scale: true }
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { ScatterChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, VisualMapComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([ScatterChart, GridComponent, TooltipComponent, VisualMapComponent, CanvasRenderer])

// 每项：[面积(㎡), 单价(元), 成交量]
const data = Array.from({ length: 800 }, () => [
  Math.round(40 + Math.random() * 160),
  Math.round(30000 + Math.random() * 60000),
  Math.round(Math.random() * 100),
])

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item' },
  grid: { left: 64, right: 24, top: 32, bottom: 48 },
  xAxis: { type: 'value', name: '面积', scale: true },
  yAxis: { type: 'value', name: '单价', scale: true },
  visualMap: {
    dimension: 2,
    min: 0,
    max: 100,
    calculable: true,
    inRange: { symbolSize: [4, 18], color: ['#a6c8ff', '#1f5fd6'] },
    right: 8,
    bottom: 8,
  },
  series: [
    {
      type: 'scatter',
      large: true,
      largeThreshold: 500,
      animation: false, // 大数据关动画
      itemStyle: { opacity: 0.7 },
      data,
    },
  ],
}
```
