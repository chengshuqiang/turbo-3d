---
skill: echarts
title: gauge
category: 图表类型：基础（`series.type`）
names: [gauge]
summary: 用刻度盘与指针展示单个指标的完成度或健康度，常见于监控大屏。
---

# `gauge`

> ECharts（echarts）· 分类：图表类型：基础（`series.type`）
> 返回目录：[index.md](../index.md)

## 用途

把单个数值映射到一段有业务语义的弧度量程上，视觉形态是仪表盘。它回答「当前值处在什么区间」，而不是比较多个对象，因此只适合 1~3 个指标并排展示。多指针或多环时可以用多个 series 叠加。

## 何时使用 / 何时不用

- 用：单指标完成度、健康度、容量水位（CPU 使用率、达标率、库存水位）。
- 用：需要表达业务阈值分区（如 0~60 良好、60~85 预警、85~100 危险）。
- 不用：比较多个对象（各机房、各部门），改用 `bar` 或 `scatter`。
- 不用：查看历史趋势，用 `line`；仪表盘只有「此刻」。
- 不用：仅作为进度条装饰时滥用，占据大面积却只传达一个数，用数字卡片更省空间。

## 关键配置 / API

| 配置项 / 方法                        | 说明与取值                                        | 默认值或注意事项                                          |
| ------------------------------------ | ------------------------------------------------- | --------------------------------------------------------- |
| `min` / `max`                        | 量程上下限                                        | 默认 `0`/`100`；必须与业务口径一致，缺 `max` 会按数据推算 |
| `startAngle` / `endAngle`            | 起始/结束角度（度），`90` 为正上方顺时针          | 默认 `225`/`-45`，即下方留缺口的 270° 表盘                |
| `splitNumber`                        | 大刻度分段数                                      | 默认 `10`；屏幕窄时减小，否则刻度标签重叠                 |
| `axisLine.lineStyle.width`           | 表盘环宽像素                                      | 默认 `10`；与 `pointer.length` 需比例协调                 |
| `axisLine.lineStyle.color`           | 分段配色数组 `[[0.6, '#67e0a3'], [1, '#f56c6c']]` | 阈值是「比例」不是数值，需自行整除                        |
| `progress`                           | v5 的进度弧，`show`/`width`/`roundCap`            | 比手写 `axisLine` 分段更好维护                            |
| `pointer` / `axisTick` / `splitLine` | 指针、小刻度、分割线样式                          | 精简风格可只留 `progress` + `detail`                      |
| `detail`                             | 中央数值，`formatter`、`offsetCenter`、`fontSize` | 默认显示 `data[0].value`                                  |

## 使用规范

1. 按需注册 `GaugeChart`，需要 tooltip 时补 `TooltipComponent`；仪表盘不依赖 `GridComponent`。
2. 容器高度确定；表盘是正方形布局，宽扁容器里会缩小并偏上，建议容器接近正方形。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；仪表盘常用于定时刷新，务必在清理函数里 `clearInterval` 并 `dispose()`。
4. 更新数值只改 `series.data`（merge），不要 `notMerge`，否则指针每次都从 0 扫到目标位置。
5. 用 `ResizeObserver` 触发 `resize()`；多仪表盘并排时用数组形式的 `series` + `center` 定位，而不是多个实例。
6. 坑：`axisLine.lineStyle.color` 的阈值写的是 **0~1 的比例**，直接写业务数值（如 `[60, '#67e0a3']`）会导致整环只有一个颜色。
7. 坑：`min`/`max` 未显式设置时，量程按当前数据推算，数据一变指针位置就跳，跨刷新不可比。
8. 坑：多指针必须用多个 series（每个 series 一个 `data[0].value`），同一 series 里放多个 data 会画成多个重叠表盘。
9. 坑：`detail.formatter` 里不要做异步或副作用计算，它在每帧重绘时都会被调用。

## 反例

```ts
// 错误：色彩阈值写成数值，整环同色
axisLine: {
  lineStyle: {
    color: [
      [60, '#67e0a3'],
      [100, '#f56c6c'],
    ]
  }
}
// 应为 [[0.6, '#67e0a3'], [1, '#f56c6c']]
```

```ts
// 错误：多个指标塞进同一 series 的 data，渲染成多个重叠表盘
series: [{ type: 'gauge', data: [{ value: 30 }, { value: 70 }] }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { GaugeChart } from 'echarts/charts'
import { TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([GaugeChart, TooltipComponent, CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  tooltip: { formatter: '{b}: {c}%' },
  series: [
    {
      type: 'gauge',
      name: 'CPU 使用率',
      min: 0,
      max: 100, // 量程与业务口径对齐
      startAngle: 210,
      endAngle: -30,
      splitNumber: 5,
      progress: { show: true, width: 12, roundCap: true }, // v5 进度弧
      axisLine: { lineStyle: { width: 12, color: [[1, '#eef1f6']] } },
      pointer: { width: 4, length: '62%' },
      axisTick: { show: false },
      splitLine: { length: 10 },
      axisLabel: { distance: 16, fontSize: 10 },
      detail: { formatter: '{value}%', offsetCenter: [0, '72%'], fontSize: 20 },
      title: { offsetCenter: [0, '94%'], fontSize: 12, color: '#8892a6' },
      data: [{ value: 72, name: 'CPU' }],
    },
  ],
}
```
