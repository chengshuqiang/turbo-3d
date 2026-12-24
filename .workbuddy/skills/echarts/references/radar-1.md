---
skill: echarts
title: radar
category: option 组件：坐标系与布局
names: [radar]
summary: 定义雷达图的维度指标、量程与网格形态，是 radar 系列的坐标系容器。
---

# `radar`

> ECharts（echarts）· 分类：option 组件：坐标系与布局
> 返回目录：[index.md](../index.md)

## 用途

顶层 `radar` 是 `series.type: 'radar'` 的坐标系：它用 `indicator` 声明每个维度的名称与量程，并决定雷达的圈数、形状与位置。一个 `radar` 可以被多个 `radar` 系列共用（多对象对比），因此「量程统一」的责任落在这里，而不是系列上。

## 何时使用 / 何时不用

- 用：需要 3~8 个指标并列评估同一个对象（能力画像、质量评分）。
- 用：多个对象要画在同一套维度上做形状对比。
- 用：需要统一量程后再做归一化展示（`max` 显式给定）。
- 不用：维度超过 8 个，轴标签必然重叠，改用顶层 `parallel`。
- 不用：指标量纲差异大且无法归一化，用分组 `bar` 逐项对比。
- 不用：只有一两个指标，用 `gauge` 或 `bar` 更直接。

## 关键配置 / API

| 配置项 / 方法             | 说明与取值                                 | 默认值或注意事项                               |
| ------------------------- | ------------------------------------------ | ---------------------------------------------- |
| `indicator`               | `[{ name, max, min, color }]`              | 每项必须有 `max`，否则各维独立自适应、无法比较 |
| `shape`                   | `'polygon'`/`'circle'`                     | 默认 `'polygon'`；维度多时 `'circle'` 更柔和   |
| `splitNumber`             | 同心圈层数                                 | 默认 `5`；过少难以读数，过多视觉噪杂           |
| `center` / `radius`       | 圆心与半径                                 | 半径默认按容器较小边计算                       |
| `startAngle`              | 第一个维度的角度                           | 默认约 90（正上方），调整可控制阅读起点        |
| `axisName`                | 维度名样式，`formatter`/`color`/`fontSize` | 名称过长会溢出，建议截断并配合 tooltip         |
| `splitLine` / `splitArea` | 圈线与分区底色                             | `splitArea.areaStyle.opacity` 常用 0.1~0.2     |
| `axisLine`                | 从中心向外的轴线                           | 维度多时关掉轴线更干净                         |

## 使用规范

1. 按需注册 `RadarComponent`（顶层坐标系）与 `RadarChart`（系列），两者缺一即空白；这是最容易漏的组合之一。
2. 容器高度确定且接近正方形；`radius` 用百分比时按最小边计算，宽容器会让雷达偏小。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`indicator` 数量变化时用 `notMerge: true`，否则旧维度残留。
4. `ResizeObserver` 触发 `resize()`；`axisName` 文字长度固定，容器变窄时需减小 `fontSize` 或截断。
5. 坑：`indicator` 不给 `max` 时，每个维度会按当前数据自适应，两个对象画在同一张图上量程却不同，结论完全错误。
6. 坑：`indicator` 的顺序就是 `series.data[].value` 的顺序，调整维度顺序时必须同步调整所有数据数组。
7. 坑：`indicator` 名称重复不会报错，但 tooltip 与图例无法区分维度。
8. 坑：多个 `radar` 并存时要给系列写 `radarIndex`，漏写全部画在第一个坐标系上。

## 反例

```ts
// 错误：indicator 未给 max，各维自适应，两组数据不可比
radar: {
  indicator: [{ name: '性能' }, { name: '稳定' }]
}
```

```ts
// 错误：只注册了 RadarChart，漏 RadarComponent，图面空白
echarts.use([RadarChart, TooltipComponent, CanvasRenderer])
```

## 示例

```ts
const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item' },
  legend: { bottom: 0 },
  radar: {
    center: ['50%', '46%'],
    radius: '64%',
    shape: 'polygon',
    splitNumber: 4,
    startAngle: 90,
    indicator: [
      { name: '性能', max: 100, min: 0 }, // 显式量程，保证多对象可比
      { name: '稳定', max: 100, min: 0 },
      { name: '易用', max: 100, min: 0 },
      { name: '成本', max: 100, min: 0 },
      { name: '生态', max: 100, min: 0 },
    ],
    axisName: { fontSize: 11, color: '#5b6478' },
    splitLine: { lineStyle: { color: '#e2e8f2' } },
    splitArea: { areaStyle: { opacity: 0.15 } },
  },
  series: [
    {
      type: 'radar',
      data: [
        { name: '方案 A', value: [85, 78, 70, 60, 72] }, // 顺序与 indicator 一致
        { name: '方案 B', value: [68, 74, 82, 80, 65] },
      ],
    },
  ],
}
```
