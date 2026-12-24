---
skill: echarts
title: parallel
category: option 组件：坐标系与布局
names: [parallel, parallelAxis]
summary: 声明平行坐标系与各维度轴，决定高维样本的轴顺序、间距与轴展开行为。
---

# `parallel` / `parallelAxis`

> ECharts（echarts）· 分类：option 组件：坐标系与布局
> 返回目录：[index.md](../index.md)

## 用途

顶层 `parallel` 是平行坐标系的容器，`parallelAxis` 数组声明每一条竖轴（一个维度）。轴的数量、顺序、`dim` 绑定与布局边距都在这里决定，`series.type: 'parallel'` 只是往这套坐标系里画折线。因此「维度说清楚」的责任在 `parallelAxis`，不在系列。

## 何时使用 / 何时不用

- 用：5 维以上的多指标样本对比，需要同时观察多个变量的联合分布。
- 用：需要 `axisExpandable` 轴展开，让读者聚焦相邻的少数维度。
- 用：配合 `visualMap` 按某一维着色，找出高亮样本在各维的画像。
- 不用：维度 ≤4，`radar` 或分组 `bar` 更直观。
- 不用：样本上千，折线会糊成一片，改用 `scatter` 矩阵或先聚类。
- 不用：需要精确读数，改用表格或小倍数图。

## 关键配置 / API

| 配置项 / 方法                    | 说明与取值                              | 默认值或注意事项                       |
| -------------------------------- | --------------------------------------- | -------------------------------------- |
| `parallel.left/right/top/bottom` | 坐标系边距                              | 需为轴名留出上下空间，否则维度名被裁   |
| `parallel.layout`                | `'horizontal'`/`'vertical'`             | 默认 `'horizontal'`（竖轴并排）        |
| `parallel.axisExpandable`        | 是否开启轴展开                          | 维度 >10 时建议开启                    |
| `parallel.axisExpandCount`       | 展开区域同时显示的轴数                  | 默认 3；太小失去上下文                 |
| `parallel.axisExpandWidth`       | 展开区域宽度                            | 与容器宽度配合，过大会压缩折叠区       |
| `parallelAxis.dim`               | 该轴绑定的维度索引或名称                | 不写按顺序绑定，字段顺序变了就整体错位 |
| `parallelAxis.name`              | 轴名（维度名）                          | 建议与后端字段名保持可读映射           |
| `parallelAxis.min/max`           | 该轴量程                                | 不统一时折线分布会严重偏斜             |
| `parallelAxis.type`              | `'value'`/`'category'`/`'log'`/`'time'` | 类目维度需提供 `data`                  |
| `parallelAxis.areaSelectStyle`   | 轴上的框选区间样式                      | 需配合 `brush` 使用                    |

## 使用规范

1. 按需注册 `ParallelComponent`（坐标系 + 轴）与 `ParallelChart`（系列），两处缺一即空白。
2. 容器宽度优先：竖轴并排需要水平空间，宽度 <600px 时维度名几乎必然重叠。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；维度数量变化时用 `notMerge: true`。
4. `ResizeObserver` 触发 `resize()`；轴展开状态下容器变窄会让展开区被裁切，需同步调 `axisExpandWidth`。
5. 坑：`parallelAxis` 数量与数据每项长度不一致时，多余维度被静默丢弃，图上完全看不出问题。
6. 坑：不给 `dim` 时按数组顺序绑定，后端字段顺序调整会让所有轴语义错位，务必显式声明 `dim` 与 `name`。
7. 坑：各轴量纲差异大时必须设 `min`/`max` 或先归一化，否则大数量纲维度会把折线全部压到底部。
8. 坑：`axisExpandable` 开启后默认只展开 3 条轴，其余维度被折叠，读者可能误以为数据缺失。

## 反例

```ts
// 错误：5 维数据只声明 3 条轴，后两维被静默丢弃
parallelAxis: [{ dim: 0, name: '价格' }, { dim: 1, name: '油耗' }, { dim: 2, name: '马力' }],
series: [{ type: 'parallel', data: [[62, 78, 55, 70, 82]] }]
```

```ts
// 错误：各轴量程未统一，销量维度把折线压成一条直线
parallelAxis: [{ name: '销量' }, { name: '满意度' }]
```

## 示例

```ts
const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item' },
  parallel: {
    left: 64,
    right: 64,
    top: 48,
    bottom: 48,
    axisExpandable: true,
    axisExpandCount: 4, // 展开区显示 4 条轴
    axisExpandWidth: 120,
  },
  parallelAxis: [
    { dim: 0, name: '价格', min: 0, max: 100 }, // 显式 dim 与统一量程
    { dim: 1, name: '油耗', min: 0, max: 100 },
    { dim: 2, name: '马力', min: 0, max: 100 },
    { dim: 3, name: '空间', min: 0, max: 100 },
    { dim: 4, name: '保值率', min: 0, max: 100 },
  ],
  series: [
    {
      type: 'parallel',
      lineStyle: { width: 2, opacity: 0.35 },
      emphasis: { lineStyle: { width: 3, opacity: 1 } },
      data: [
        [62, 78, 55, 70, 82],
        [88, 64, 90, 60, 58],
      ],
    },
  ],
}
```
