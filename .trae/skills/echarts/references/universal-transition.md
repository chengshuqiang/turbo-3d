---
skill: echarts
title: universalTransition
category: option 组件：数据与交互
names: [universalTransition]
summary: 让饼图、柱状、散点等不同系列之间做形变过渡，用动画串起数据的不同视角。
---

# `universalTransition`

> ECharts（echarts）· 分类：option 组件：数据与交互
> 返回目录：[index.md](../index.md)

## 用途

`universalTransition`（通用过渡）让同一批数据在「不同图表形态」之间平滑变形：饼图的一个扇形展开成柱状图的一根柱子，散点聚成柱体。它在 `series` 上开启 `enabled`，并通过 `seriesKey`/`dataGroupId`/数据项 `id` 告诉 ECharts「哪些图形是同一个数据项」，从而建立动画映射。

## 何时使用 / 何时不用

- 用：需要在两种视角间切换以讲清同一个结论（构成 → 绝对量、分布 → 分组）。
- 用：数据项在两套图里能一一对应（同名同类目）。
- 用：大屏演示/汇报，动画本身就是叙事手段。
- 不用：两套图的数据项无法对应（维度或类目数量变化大），过渡会错乱。
- 不用：首屏性能敏感或低端设备，过渡动画会明显掉帧。
- 不用：用户主要任务是精确读数，动画只会干扰。

## 关键配置 / API

| 配置项 / 方法                                     | 说明与取值               | 默认值或注意事项                             |
| ------------------------------------------------- | ------------------------ | -------------------------------------------- |
| `series.universalTransition.enabled`              | 是否开启过渡             | 需在切换前后的 option 上都开启               |
| `series.universalTransition.seriesKey`            | 系列级匹配键             | 用于多个系列之间建立对应关系                 |
| `series.universalTransition.divideShape`          | `'split'`/`'clone'`      | 一对多关系时用 `'split'`，多对一用 `'clone'` |
| `data[].id` / `dataGroupId`                       | 数据项匹配键与分组键     | 切换前后必须保持一致，否则无法匹配           |
| `animationDurationUpdate`                         | 过渡时长（毫秒）         | 建议 500~1000，过长会显得拖沓                |
| `animationEasingUpdate`                           | 缓动函数                 | 常用 `'cubicOut'`                            |
| `setOption(option, { replaceMerge: ['series'] })` | 切换系列类型时的更新方式 | 用 `notMerge` 会丢失过渡上下文               |

## 使用规范

1. 无需专门组件注册（属于系列能力），但切换涉及的所有图表类型（`PieChart`/`BarChart`/`ScatterChart` 等）都必须已 `use`，否则过渡目标不渲染。
2. 容器高度确定；过渡期间图形会跨坐标系移动，容器过小会让动画看起来「挤成一团」。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；**必须复用同一个实例**做 `setOption` 切换，重建实例等于没有过渡。
4. `ResizeObserver` 触发 `resize()`；过渡进行中 resize 会打断动画，必要时等 `finished` 事件后再 resize。
5. 坑：切换前后数据项 `id`/`name` 不一致时不会报错，只是动画退化为普通淡入淡出，看起来「没有形变效果」。
6. 坑：用 `notMerge: true` 切换系列会让旧图形直接销毁，过渡无法建立；应使用 `replaceMerge: ['series']` 或精细 merge。
7. 坑：一对多关系（一个饼图扇区 → 多根柱子）必须 `divideShape: 'split'`，多对一则用 `'clone'`，方向写反动画会错乱。
8. 坑：过渡期间 tooltip 与 `dispatchAction` 的高亮可能指向旧图形，交互逻辑应等 `finished` 后再执行。

## 反例

```ts
// 错误：切换时用 notMerge 重建系列，过渡完全失效
chart.setOption(barOption, { notMerge: true })
```

```ts
// 错误：两套数据项 name 不一致，动画退化为淡入淡出
pieData.map((d) => ({ name: `${d.name}-占比`, value: d.value }))
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { BarChart, PieChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([PieChart, BarChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer])

const chart = echarts.init(document.getElementById('chart')!)
const rows = [
  { id: 'a', name: '线上', value: 420 },
  { id: 'b', name: '门店', value: 260 },
  { id: 'c', name: '代理', value: 180 },
]

const pieOption: echarts.EChartsCoreOption = {
  series: [
    {
      type: 'pie',
      universalTransition: { enabled: true, divideShape: 'split' }, // 一 → 多：split
      data: rows.map((r) => ({ id: r.id, name: r.name, value: r.value })), // id 必须稳定
    },
  ],
}

const barOption: echarts.EChartsCoreOption = {
  grid: { left: 56, right: 24, top: 24, bottom: 40 },
  xAxis: { type: 'category', data: rows.map((r) => r.name) },
  yAxis: { type: 'value' },
  series: [
    {
      type: 'bar',
      universalTransition: { enabled: true, divideShape: 'split' },
      animationDurationUpdate: 800,
      data: rows.map((r) => ({ id: r.id, value: r.value })), // 同一 id 才能匹配
    },
  ],
}

chart.setOption(pieOption)
// 切换：复用同一实例 + replaceMerge，保留过渡上下文
chart.setOption(barOption, { replaceMerge: ['series'] })
```
