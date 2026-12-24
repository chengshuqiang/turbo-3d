---
skill: echarts
title: visualMap
category: option 组件：数据与交互
names: [visualMap, continuous, piecewise]
summary: 把数值维度映射为颜色、大小或透明度，为热力图与地图提供色阶语义。
---

# `visualMap` / `continuous` / `piecewise`

> ECharts（echarts）· 分类：option 组件：数据与交互
> 返回目录：[index.md](../index.md)

## 用途

`visualMap` 是「数值 → 视觉通道」的映射器：把数据某一维（`dimension`）映射为颜色、符号大小或透明度，并渲染一个可交互的图例条。`continuous` 是连续色阶（可拖拽筛选区间），`piecewise` 是分段色阶（按业务阈值分档）。热力图与分级地图离不开它，散点也常用它编码第三维。

## 何时使用 / 何时不用

- 用：`heatmap` 与 `map` 着色（缺它整图同色，是最常见的「图没渲染」误判来源）。
- 用：散点图用颜色/大小编码第三维（体量、密度）。
- 用：需要按业务阈值分档着色（`piecewise` + 自定义 `pieces`）。
- 用：需要让用户拖拽区间过滤数据（`calculable: true`）。
- 不用：只有一两个系列、颜色已由系列名区分的简单图。
- 不用：颜色语义不可解释（如无序类目），用 `legend` 或 `itemStyle` 直接指定。

## 关键配置 / API

| 配置项 / 方法                   | 说明与取值                            | 默认值或注意事项                          |
| ------------------------------- | ------------------------------------- | ----------------------------------------- |
| `type`                          | `'continuous'`/`'piecewise'`          | 分段需要显式给 `pieces` 或 `splitNumber`  |
| `dimension`                     | 参与映射的维度索引或名称              | 不写时默认最后一维，data 结构一变就绑错列 |
| `min` / `max`                   | 色阶上下限                            | 不设按数据推断，跨图对比时会误导          |
| `inRange.color`                 | 渐变色数组（低 → 高）                 | 建议 2~5 段，段数过多无法分辨             |
| `inRange.symbolSize`            | 符号大小映射区间 `[min, max]`         | 与 `dimension` 共用时要确认映射的是同一维 |
| `outOfRange`                    | 超出范围的样式（如置灰）              | 需要「异常值置灰」时配置                  |
| `pieces`                        | 分段定义 `{ min, max, label, color }` | `piecewise` 专用，边界取业务阈值          |
| `calculable`                    | 是否显示拖拽手柄                      | 仅 `continuous` 有效                      |
| `orient` / `itemWidth` / `text` | 图例条方向、宽度、两端文案            | 地图上常用 `bottom` + 横排                |

## 使用规范

1. 按需注册 `VisualMapComponent`（或分别用 `VisualMapContinuousComponent`/`VisualMapPiecewiseComponent`）；漏注册时热力图/地图全部同色，且无报错。
2. 容器高度确定；`visualMap` 是容器内的独立元素，会占位，需与 `grid`/`geo` 的边距协调，避免压住图形。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；阈值变更 merge 即可，但 `type` 切换要 `notMerge: true`。
4. `ResizeObserver` 触发 `resize()`；横排 `visualMap` 在窄容器会撑不开，必要时改为 `orient: 'vertical'`。
5. 坑：`dimension` 不写或写错，会把「系列名/类目」当成数值参与映射，颜色语义彻底错乱。
6. 坑：不设 `min`/`max` 时色阶按当前数据自动推断，切换数据源后同一颜色代表不同量级，跨图对比会得出错误结论。
7. 坑：`piecewise` 的 `pieces` 区间必须连续且不重叠，留空档会出现「某些值没有任何颜色」。
8. 坑：`inRange.symbolSize` 与 `itemStyle.color` 同时受 `visualMap` 控制时，两处映射的维度要一致，否则大小与颜色表达的不是同一个变量。

## 反例

```ts
// 错误：热力图没有 visualMap，所有格子同色，看起来像没渲染
series: [{ type: 'heatmap', data: cells }]
```

```ts
// 错误：piecewise 区间有空档，部分值拿不到颜色
pieces: [{ lt: 20 }, { gte: 40 }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { HeatmapChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, VisualMapComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([HeatmapChart, GridComponent, TooltipComponent, VisualMapComponent, CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  tooltip: { position: 'top' },
  grid: { left: 56, right: 96, top: 24, bottom: 48 },
  xAxis: { type: 'category', data: ['周一', '周二', '周三'], splitArea: { show: true } },
  yAxis: { type: 'category', data: ['上午', '下午'], splitArea: { show: true } },
  visualMap: {
    type: 'piecewise', // 分段色阶，边界对齐业务阈值
    dimension: 2, // 明确绑定数值维度
    min: 0,
    max: 100,
    right: 8,
    top: 'center',
    pieces: [
      { min: 0, max: 30, label: '低', color: '#dbeafe' },
      { min: 30, max: 70, label: '中', color: '#7fb0f8' },
      { min: 70, max: 100, label: '高', color: '#1f5fd6' },
    ],
    outOfRange: { color: '#f2f5fa' }, // 超范围置灰
  },
  series: [
    {
      type: 'heatmap',
      data: [
        [0, 0, 12],
        [1, 0, 55],
        [2, 0, 88],
        [0, 1, 40],
        [1, 1, 72],
        [2, 1, 96],
      ],
      itemStyle: { borderColor: '#fff', borderWidth: 1 },
    },
  ],
}
```
