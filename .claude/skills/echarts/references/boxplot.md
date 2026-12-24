---
skill: echarts
title: boxplot
category: 图表类型：统计 / 金融
names: [boxplot]
summary: 用五数概括对比多组样本的分布形态与离群值，数据为五元组或 transform 结果。
---

# `boxplot`

> ECharts（echarts）· 分类：图表类型：统计 / 金融
> 返回目录：[index.md](../index.md)

## 用途

箱线图：用最小/下四分位/中位数/上四分位/最大五个统计量概括一组样本的分布。视觉形态是箱体加须线，可同时对比多组数据的中位数差异、离散程度与离群点。它依赖统计量而非原始样本，因此样本量与计算口径必须可靠。

## 何时使用 / 何时不用

- 用：多组样本的分布对比（各机型响应耗时、各班次质检值），组数 3~15。
- 用：需要同时看中位数（中心）与箱体高度（离散度）、离群点。
- 用：样本量足够（每组 ≥30）且需要压缩展示，避免把几千个点画成散点。
- 不用：样本量太小（<10），四分位没有统计意义，改用 `scatter` 或原始点图。
- 不用：只需要均值对比，用 `bar`；箱线图的中位数和均值不是一回事。
- 不用：需要看分布形状细节（双峰、偏态），用 `histogram` 或小提琴图。

## 关键配置 / API

| 配置项 / 方法                           | 说明与取值                                         | 默认值或注意事项                                      |
| --------------------------------------- | -------------------------------------------------- | ----------------------------------------------------- |
| `data`                                  | 每项五元组 `[min, Q1, median, Q3, max]`            | 顺序固定，写错不会报错但图形完全失真                  |
| `transform`                             | `{ type: 'boxplot' }`，从 `dataset` 原始值计算五数 | 需同时注册 `DatasetComponent` 与 `TransformComponent` |
| `boxWidth`                              | 箱体宽度：`[7, 50]` 或百分比                       | 默认 `[7, 50]`，按类目宽度自适应                      |
| `itemStyle.color`                       | 箱体填充色                                         | 默认半透明，多组对比时用同色更公平                    |
| `itemStyle.borderColor` / `borderWidth` | 箱体边框                                           | 深色底上需显式设置，否则看不清                        |
| `xAxis.type`                            | 通常 `'category'`，每组类目对应一个箱体            | 类目名建议带样本量，如 `A(n=120)`                     |
| `yAxis.scale`                           | 是否脱离 0 基线                                    | 分布集中在高位时设 `true`，否则箱体被压扁             |
| `dataset.dimensions`                    | 声明列含义（如 `['样本组', '值']`）                | 用 transform 时维度顺序决定分组方式                   |

## 使用规范

1. 按需注册 `BoxplotChart` + `GridComponent`；用 transform 时补 `DatasetComponent`、`TransformComponent`。
2. 容器高度确定；箱线图需要垂直空间展示须线，高度 <180px 时须线与离群点会粘在一起。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；切换分组数量时用 `notMerge: true`。
4. `ResizeObserver` 触发 `resize()`；`boxWidth` 用百分比时随类目宽度变化，窄屏下需减小。
5. 坑：手算四分位时插值方法（线性/最近秩）与后端统计口径不一致，箱体与报表数字常年对不上——优先让后端给五元组，或用 `transform: 'boxplot'` 统一在前端算。
6. 坑：五元组顺序必须是 `[min, Q1, median, Q3, max]`，不是 `[min, max, Q1, Q3, median]`，顺序错位时箱体可能倒置但不报错。
7. 坑：离群点会被自动画出，但不会替你过滤；数据清洗应在 `dataset` 的 `transform: { type: 'filter' }` 中完成。
8. 大数据时关闭 `animation`，箱线图的数据项虽少，但离群点数量可能上千。

## 反例

```ts
// 错误：五元组顺序写成 [min, max, Q1, Q3, median]
data: [[12, 98, 30, 70, 52]]
```

```ts
// 错误：用 transform 却没注册 Dataset/Transform 组件，箱体空白
echarts.use([BoxplotChart, GridComponent, CanvasRenderer])
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { BoxplotChart } from 'echarts/charts'
import {
  DatasetComponent,
  GridComponent,
  TooltipComponent,
  TransformComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([
  BoxplotChart,
  GridComponent,
  TooltipComponent,
  DatasetComponent,
  TransformComponent,
  CanvasRenderer,
])

// 原始样本：第一列分组名，第二列数值；交给 transform 计算五数
const source: (string | number)[][] = [['维度', '耗时']]
;['A 组', 'B 组', 'C 组'].forEach((g, gi) => {
  for (let i = 0; i < 40; i += 1) source.push([g, 40 + gi * 10 + Math.random() * 30])
})

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item' },
  grid: { left: 56, right: 24, top: 24, bottom: 40 },
  dataset: { source, transform: { type: 'boxplot' } }, // 计算五数概括
  xAxis: { type: 'category', boundaryGap: true },
  yAxis: { type: 'value', name: 'ms', scale: true },
  series: [{ type: 'boxplot', boxWidth: ['20%', '50%'], itemStyle: { borderWidth: 1 } }],
}
```
