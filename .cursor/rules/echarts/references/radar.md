---
skill: echarts
title: radar
category: 图表类型：基础（`series.type`）
names: [radar]
summary: 在雷达坐标系上对比多个对象的多维评分，维度控制在 8 个以内。
---

# `radar`

> ECharts（echarts）· 分类：图表类型：基础（`series.type`）
> 返回目录：[index.md](../index.md)

## 用途

把一个对象的多个指标缩放到同一个雷达坐标系中，形成一个多边形轮廓，用形状差异对比多个对象的能力画像。视觉上是「形状相似度」而非精确数值比较，维度必须已经归一化或至少量纲相近。它是 `radar` 坐标系组件的数据承载者。

## 何时使用 / 何时不用

- 用：3~8 个同量纲或已归一化的指标做多对象画像对比（能力模型、产品评分）。
- 用：需要「形状」直觉判断优劣结构（偏科、均衡）的展示场景。
- 用：少量对象（≤4）叠在一起对比，数量再多样式无法区分。
- 不用：指标量纲差异大且无法归一化，改用 `bar` 分组对比或 `parallel`。
- 不用：维度超过 8 个，轴标签会重叠，改用 `parallel` 或表格。
- 不用：需要精确读数的场景，雷达的多边形顶点不便于读数。

## 关键配置 / API

| 配置项 / 方法           | 说明与取值                                  | 默认值或注意事项                          |
| ----------------------- | ------------------------------------------- | ----------------------------------------- |
| `type`                  | 固定 `'radar'`                              | 必须配合顶层 `radar` 组件（详见 radar-1） |
| `radarIndex`            | 使用第几个 `radar` 坐标系                   | 多雷达并列时必填                          |
| `data[].value`          | 数值数组，顺序必须与 `radar.indicator` 一致 | 顺序错位会画出完全错误的形状              |
| `data[].name`           | 对象名，与 `legend.data` 对应               | 缺 `name` 时图例无法开关                  |
| `symbol` / `symbolSize` | 顶点符号与大小                              | 多对象叠加时用 `'none'` 减少噪点          |
| `lineStyle.width`       | 轮廓线宽                                    | 叠加对比时建议 2，过细会看不清            |
| `areaStyle.opacity`     | 区域填充不透明度                            | ≤0.3，多个对象时用 0.1~0.2                |
| `label.show`            | 是否显示顶点数值                            | 维度多时会互相压叠，默认关闭              |

## 使用规范

1. 按需注册 `RadarChart` 与 `RadarComponent`（两个入口都要），只注册其中一个会空白且无报错。
2. 容器高度确定且接近正方形；雷达按最小边计算半径，宽扁容器会让图形缩在中间。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；不要每次数据刷新都重建实例。
4. `ResizeObserver` 触发 `resize()`；轴标签长度随容器变化，必要时在 `radar.axisName.formatter` 中截断。
5. 对象数量变化用 `notMerge: true`；仅数值变化直接 merge，避免动画抖动。
6. 坑：`data[].value` 的数组长度必须等于 `indicator` 长度，缺失维度不会报错但会画出残缺多边形。
7. 坑：每个 `indicator` 必须显式给 `max`（必要时 `min`），否则每个维度各自按数据推算，两个对象不可比。
8. 坑：维度量纲不同（金额 vs 百分比）时必须先归一化到同一 0~1 或 0~100 区间，否则大数量纲的维度完全主导形状。

## 反例

```ts
// 错误：indicator 有 6 维，data.value 只有 5 个，图形缺角且无报错
radar: { indicator: sixIndicators },
series: [{ type: 'radar', data: [{ value: [80, 60, 70, 90, 50], name: 'A' }] }]
```

```ts
// 错误：不设 max，各维度按自身数据推算，两组数据不可比
radar: {
  indicator: [{ name: '销售额' }, { name: '满意度' }]
}
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { RadarChart } from 'echarts/charts'
import { LegendComponent, RadarComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([RadarChart, RadarComponent, LegendComponent, TooltipComponent, CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item' },
  legend: { bottom: 0 },
  radar: {
    center: ['50%', '48%'],
    radius: '62%',
    indicator: [
      // 6 维，量纲已统一为 0~100 分
      { name: '性能', max: 100 },
      { name: '易用', max: 100 },
      { name: '稳定', max: 100 },
      { name: '成本', max: 100 },
      { name: '生态', max: 100 },
      { name: '支持', max: 100 },
    ],
    axisName: { fontSize: 11, color: '#5b6478' },
    splitArea: { areaStyle: { opacity: 0.2 } },
  },
  series: [
    {
      type: 'radar',
      symbol: 'circle',
      symbolSize: 4,
      lineStyle: { width: 2 },
      areaStyle: { opacity: 0.15 },
      data: [
        { name: '方案 A', value: [85, 70, 78, 60, 72, 66] },
        { name: '方案 B', value: [68, 82, 74, 80, 65, 74] },
      ],
    },
  ],
}
```
