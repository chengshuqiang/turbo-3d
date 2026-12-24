---
skill: echarts
title: parallel
category: 图表类型：统计 / 金融
names: [parallel, parallelAxis]
summary: 用平行坐标对比高维样本，每条折线是一个样本，每一维是一条竖轴。
---

# `parallel` / `parallelAxis`

> ECharts（echarts）· 分类：图表类型：统计 / 金融
> 返回目录：[index.md](../index.md)

## 用途

平行坐标图：把 5 维以上的样本画成一条穿过所有维度的折线，每条竖轴是一个维度，折线的走向表达该样本在各维上的高低。它适合筛选与聚类观察（哪类样本在所有维上都偏优），不适合精确读数。数据通常来自 `dataset`，用 `encode` 绑定各维。

## 何时使用 / 何时不用

- 用：维度 ≥5、样本数几十到几百的多指标对比（车型参数、服务器规格）。
- 用：需要与 `visualMap` 配合按某一维着色，快速看出高亮样本的画像。
- 用：需要 `axisExpandable` 轴展开，让读者聚焦某几个相邻维度。
- 不用：维度 ≤4，用 `radar` 或分组 `bar`/`scatter` 更直观。
- 不用：样本量过千，折线互相覆盖成一片，改用 `scatter` 矩阵或先聚类。
- 不用：需要精确读某个样本的所有值，用表格。

## 关键配置 / API

| 配置项 / 方法                       | 说明与取值                         | 默认值或注意事项                          |
| ----------------------------------- | ---------------------------------- | ----------------------------------------- |
| `type`                              | 固定 `'parallel'`                  | 需顶层 `parallel` 与多条 `parallelAxis`   |
| `parallelIndex`                     | 绑定第几个 `parallel` 坐标系       | 多平行坐标并列时必填                      |
| `data`                              | 数组，每项一条样本（数组或对象）   | 用对象时键名即维度名，可读性更好          |
| `lineStyle.width` / `opacity`       | 折线宽度与透明度                   | 样本多时用 0.1~0.3 透明度，避免糊成实心块 |
| `inactiveOpacity` / `activeOpacity` | 未高亮/高亮样本的不透明度          | 配合 `emphasis` 做筛选高亮                |
| `smooth`                            | 折线是否平滑                       | 平行坐标不推荐平滑，会掩盖维度间的拐点    |
| `parallelAxis.dim`                  | 该轴绑定的维度索引或维度名         | 不写时按顺序绑定，字段顺序一变就错位      |
| `parallel.axisExpandable`           | 是否开启轴展开（只显示相邻若干轴） | 维度 >10 时建议开启                       |

## 使用规范

1. 按需注册 `ParallelChart` 与 `ParallelComponent`，需要着色再补 `VisualMapComponent`；两处漏一个都会空白。
2. 容器高度确定且偏宽：每条竖轴需要水平空间，宽度 <600px 时维度标签会重叠。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；样本整体替换时用 `notMerge: true`。
4. `ResizeObserver` 触发 `resize()`；轴展开状态下容器变窄会导致展开区域被裁切。
5. 坑：各维量纲未归一化时，金额维度会把折线全部压到底部，整图失去信息——先做 min-max 或 z-score 归一化，或在 `parallelAxis` 中设 `min`/`max` 统一尺度。
6. 坑：`parallelAxis` 数量与 `data` 每项长度必须一致；少了轴不会报错，但多出的维度被静默丢弃。
7. 坑：`parallelAxis` 未写 `dim` 时按数组顺序绑定，一旦后端字段顺序调整，所有轴的语义整体错位——始终显式写 `name` 与 `dim`。
8. 坑：`visualMap.dimension` 要指向真正参与着色的那一维，在 `parallel` 中使用时容易与轴索引混淆。

## 反例

```ts
// 错误：三个维度量纲差异巨大且未归一化，折线全压在底部
parallelAxis: [{ name: '销量' }, { name: '满意度' }, { name: '价格' }],
series: [{ type: 'parallel', data: [[120000, 4.2, 199]] }]
```

```ts
// 错误：parallelAxis 只写了 3 条，data 每项有 5 个值，后两维被丢弃
series: [{ type: 'parallel', data: [[1, 2, 3, 4, 5]] }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { ParallelChart } from 'echarts/charts'
import { ParallelComponent, TooltipComponent, VisualMapComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([
  ParallelChart,
  ParallelComponent,
  TooltipComponent,
  VisualMapComponent,
  CanvasRenderer,
])

// 每项：[价格, 油耗, 马力, 空间, 保值率]，前四列已归一化到 0~100
const cars = [
  [62, 78, 55, 70, 82],
  [88, 64, 90, 60, 58],
  [45, 86, 40, 84, 74],
]

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item' },
  parallel: {
    left: 56,
    right: 56,
    top: 40,
    bottom: 40,
    axisExpandable: true,
    axisExpandCount: 4, // 维度多时轴展开
  },
  parallelAxis: [
    { dim: 0, name: '价格' },
    { dim: 1, name: '油耗' },
    { dim: 2, name: '马力' },
    { dim: 3, name: '空间' },
    { dim: 4, name: '保值率' },
  ],
  visualMap: {
    min: 0,
    max: 100,
    dimension: 4,
    inRange: { color: ['#9ecbff', '#1f5fd6'] },
    right: 8,
    top: 8,
  },
  series: [
    {
      type: 'parallel',
      lineStyle: { width: 2, opacity: 0.4 }, // 样本多时降透明度
      emphasis: { lineStyle: { width: 3, opacity: 1 } },
      data: cars,
    },
  ],
}
```
