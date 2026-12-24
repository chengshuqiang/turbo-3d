---
skill: echarts
title: pictorialBar
category: 图表类型：基础（`series.type`）
names: [pictorialBar]
summary: 用重复图形或自定义图形替代矩形柱，做人数、库存等形象化柱状表达。
---

# `pictorialBar`

> ECharts（echarts）· 分类：图表类型：基础（`series.type`）
> 返回目录：[index.md](../index.md)

## 用途

`bar` 的形象化变体：柱子由符号（圆形、矩形、图片、SVG path）重复叠加或拉伸而成，宽度和高度仍编码数值。常用于「用小人表示人数」「用电池格表示电量」这类需要直觉化表达的运营看板。它必须依附直角坐标系（`xAxis`/`yAxis`）。

## 何时使用 / 何时不用

- 用：需要在柱形上增加图形隐喻（人形、瓶身、电池），提升大屏可读性。
- 用：需要「部分填充」效果，配合 `symbolClip: true` 只显示目标值以内的图形。
- 用：类目少（≤8）且单柱可读性重要的展示型场景。
- 不用：类目多或数值差异大时，图形堆叠会严重失真，改用 `bar`。
- 不用：需要精确比较数值的报表场景，图形面积不是可靠的编码通道。
- 不用：纯装饰柱（无数据语义）用 `graphic` 或背景图，不必占用数据系列。

## 关键配置 / API

| 配置项 / 方法           | 说明与取值                                                                    | 默认值或注意事项                                             |
| ----------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `symbol`                | `'circle'/'rect'/'roundRect'/'triangle'/'diamond'/'path://...'/'image://url'` | 也可逐项写在 `data[].symbol`                                 |
| `symbolRepeat`          | 是否重复铺满：`true`/`false`/`'fixed'`/数字                                   | 默认 `false`；`'fixed'` 按 `symbolBoundingData` 计算重复次数 |
| `symbolRepeatDirection` | `'start'`/`'end'`，重复方向                                                   | 与 `symbolMargin` 一起控制间隙                               |
| `symbolSize`            | `[宽, 高]`；给一维时另一维按比例                                              | 图形比例失真会导致视觉误读                                   |
| `symbolMargin`          | 相邻符号间距，可负数表示重叠                                                  | 默认 `0`；负值可做连续色带效果                               |
| `symbolClip`            | 是否裁剪到当前值范围（部分填充）                                              | 需搭配 `symbolBoundingData` 才能对齐满格                     |
| `symbolBoundingData`    | 图形满格对应的数值                                                            | 不设时按数据最大值，跨系列不可比                             |
| `symbolPosition`        | `'start'`/`'end'`，图形对齐基线的一端                                         | 横向条形要设为 `'end'` 才贴住轴                              |

## 使用规范

1. 按需注册 `PictorialBarChart` + `GridComponent`；坐标轴不注册时图面完全空白且无报错。
2. 容器高度确定；图形柱依赖明确的高度，高度为 0 时 `symbolSize` 再大也看不到。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`image://` 符号是异步加载的，需在图片加载后 `setOption` 或重绘。
4. `ResizeObserver` 触发 `resize()`；`symbolSize` 用像素而非百分比，缩放容器后要按容器宽度重新计算，纯 CSS 缩放会导致图形比例失真。
5. 系列结构（图形柱 + 背景柱）变化时用 `notMerge: true`；仅数值变化 merge 即可。
6. 坑：`symbolRepeat: true` 时重复次数由柱高决定，数值差异大的类目会出现「一个类目 3 个图形、另一个 30 个」，必须保留 tooltip 精确值并考虑改用 `bar`。
7. 坑：`symbolClip` 做部分填充时，必须给「满格系列」和「填充系列」设同一个 `symbolBoundingData`，否则两者比例不一致，看起来像超过 100%。
8. 坑：`image://` 图片没有设置固定尺寸时，`symbolSize` 生效但会变形；建议用等比图并给 `symbolSize` 成比例的 `[w, h]`。

## 反例

```ts
// 错误：部分填充系列没设 symbolBoundingData，两系列比例不一致
series: [
  { type: 'pictorialBar', symbol: 'roundRect', data: [100, 200] },
  { type: 'pictorialBar', symbol: 'roundRect', symbolClip: true, data: [60, 80] },
]
```

```ts
// 错误：柱数 30 个仍用重复图形，高度不够，图形被压成色块
series: [{ type: 'pictorialBar', symbolRepeat: true, symbolSize: [10, 10], data: thirtyItems }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { PictorialBarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([PictorialBarChart, GridComponent, TooltipComponent, CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'axis' },
  grid: { left: 48, right: 24, top: 32, bottom: 32 },
  xAxis: { type: 'category', data: ['A 组', 'B 组', 'C 组'] },
  yAxis: { type: 'value', max: 100 },
  series: [
    {
      type: 'pictorialBar',
      name: '在岗',
      symbol: 'path://M0,0 h20 v10 h-20 z', // 也可换成 image://
      symbolRepeat: 'fixed',
      symbolClip: true, // 只显示数值以内的图形
      symbolBoundingData: 100, // 满格 = 100，与 yAxis.max 一致
      symbolSize: [18, 8],
      symbolMargin: 1,
      itemStyle: { color: '#3f7ef7' },
      data: [82, 64, 47],
    },
  ],
}
```
