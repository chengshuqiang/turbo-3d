---
skill: echarts
title: timeline
category: option 组件：数据与交互
names: [timeline]
summary: 在同一图表上按时间轴播放多帧快照，用一套坐标系对比不同时刻的数据。
---

# `timeline`

> ECharts（echarts）· 分类：option 组件：数据与交互
> ECharts（echarts）· 分类：option 组件：数据与交互
> 返回目录：[index.md](../index.md)

## 用途

`timeline` 是「同一张图的多帧播放器」：`timeline.data` 给出时间刻度，`options` 数组给出每一帧的配置，用户可以拖动、点击或自动播放。它让「结构相同的多时点数据」复用一套坐标系与图例，避免堆成十几张并排小图。

## 何时使用 / 何时不用

- 用：多个时点、同一套指标与类目（各季度构成、各月排名），需要在同一位置切换。
- 用：需要自动播放形成「演变动画」的大屏叙事。
- 用：逐帧差异明显但结构一致（排名变化、构成迁移）。
- 不用：只有两三个时点，直接并排多图或加 `line` 对比更清楚。
- 不用：各帧结构差异大（类目数量、维度都变），`options` 难以维护，改用多实例。
- 不用：需要精确逐点对比两个时点，`line` 双系列更直观。

## 关键配置 / API

| 配置项 / 方法                        | 说明与取值                          | 默认值或注意事项                        |
| ------------------------------------ | ----------------------------------- | --------------------------------------- |
| `timeline.data`                      | 时间刻度数组，如 `['Q1','Q2','Q3']` | 与 `options` 一一对应，数量不等会错位   |
| `timeline.axisType`                  | `'category'`/`'time'`               | 时间型刻度便于等距展示                  |
| `timeline.currentIndex`              | 当前帧索引（从 0 开始）             | 受控时每次 `setOption` 都要回传         |
| `timeline.autoPlay` / `playInterval` | 自动播放与间隔（毫秒）              | 默认 `false`/`1000`；大屏常用 2000~3000 |
| `timeline.loop`                      | 是否循环播放                        | 默认 `true`                             |
| `timeline.controlPosition`           | `'left'`/`'right'`/`'none'`         | 播放按钮位置                            |
| `timeline.left`/`right`/`bottom`     | 时间轴位置                          | 需给 `grid.bottom` 留出空间             |
| `baseOption` + `options`             | 基础配置与各帧覆盖                  | 优先用 `baseOption` 减少重复            |
| `timeline.label.formatter`           | 刻度文案模板                        | 可加单位或季度说明                      |

## 使用规范

1. 按需注册 `TimelineComponent`，各帧用到的图表与组件同样要注册；漏 `TimelineComponent` 时只渲染第一帧，没有时间轴。
2. 容器高度确定；时间轴会占用底部 40~60px，需在 `grid.bottom` 中预留。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`currentIndex` 变化通过 `setOption` 或 `dispatchAction({ type: 'timelineChange' })` 控制。
4. `ResizeObserver` 触发 `resize()`；时间轴刻度多时在窄容器会重叠，用 `label.interval` 或 `'auto'`。
5. 坑：`timeline.data` 与 `options` 长度不一致时，多出的帧或刻度会被静默丢弃，表现为「拖到最后是空图」。
6. 坑：各帧的坐标系范围（`yAxis.max` 等）不统一时，播放过程中柱子高度会跳变，读者会误读为数据突变。
7. 坑：用 `baseOption` + `options` 时，`options` 内不要重复写 `xAxis.data`，否则部分版本下会与基础配置互相覆盖。
8. 坑：`autoPlay` 与数据刷新（轮询 `setOption`）同时存在时，播放会被打断并跳回第一帧，需在刷新时保留 `currentIndex`。

## 反例

```ts
// 错误：timeline.data 有 4 项，options 只有 3 帧，最后一项落到空帧
timeline: { data: ['Q1', 'Q2', 'Q3', 'Q4'] },
options: [opt1, opt2, opt3]
```

```ts
// 错误：各帧 yAxis 各自自适应，播放时柱高跳变
options: frames.map((f) => ({ yAxis: { type: 'value' }, series: [{ type: 'bar', data: f }] }))
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, TimelineComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([BarChart, GridComponent, TimelineComponent, TooltipComponent, CanvasRenderer])

const quarters = ['2024Q1', '2024Q2', '2024Q3', '2024Q4']

const option: echarts.EChartsCoreOption = {
  baseOption: {
    tooltip: { trigger: 'axis' },
    grid: { left: 56, right: 24, top: 32, bottom: 88 }, // 给时间轴留空间
    xAxis: { type: 'category', data: ['渠道 A', '渠道 B', '渠道 C', '渠道 D'] },
    yAxis: { type: 'value', max: 400 }, // 各帧统一量程，避免柱高跳变
    series: [{ name: '销量', type: 'bar', barMaxWidth: 36 }],
  },
  timeline: {
    axisType: 'category',
    data: quarters, // 与 options 一一对应
    currentIndex: 0,
    autoPlay: true,
    loop: true,
    playInterval: 2500,
    left: 48,
    right: 24,
    bottom: 24,
    label: { fontSize: 11 },
  },
  options: [
    { series: [{ data: [320, 210, 150, 90] }] },
    { series: [{ data: [280, 240, 180, 110] }] },
    { series: [{ data: [240, 260, 210, 140] }] },
    { series: [{ data: [200, 280, 250, 170] }] },
  ],
}
```
