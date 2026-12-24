---
skill: echarts
title: dataset
category: option 组件：数据与交互
names: [dataset]
summary: 把数据源与系列配置解耦，用 source 加 encode 声明维度映射，多图共用一份数据。
---

# `dataset`

> ECharts（echarts）· 分类：option 组件：数据与交互
> 返回目录：[index.md](../index.md)

## 用途

`dataset` 是数据与配置分离的官方方案：`source` 放二维数组或对象数组，`dimensions` 声明列含义，系列用 `encode` 声明「哪一列当 x、哪一列当 y、哪一列当系列名」。好处是同一份数据可以被多个图复用、`transform` 能挂在数据上做声明式加工，业务层不必反复 reshape 数组。

## 何时使用 / 何时不用

- 用：同一份数据要同时驱动多张图（趋势 + 构成 + 明细）。
- 用：需要配合 `transform`（`filter`/`sort`/`boxplot`/`ecStat:*`）做声明式加工。
- 用：列数多、维度含义容易混淆，需要用维度名而不是索引来绑定。
- 不用：只有一列数据、结构极简，直接写 `series.data` 更直观。
- 不用：需要复杂的前端计算（同比、累计、关联），用业务层或服务端算好再传入。
- 不用：每个系列的数据长度不一致，`dataset` 的按列共享语义反而添乱。

## 关键配置 / API

| 配置项 / 方法                            | 说明与取值                                             | 默认值或注意事项                                             |
| ---------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------ |
| `source`                                 | 二维数组或对象数组                                     | 二维数组首行是否为表头取决于结构写法，需与 `dimensions` 一致 |
| `dimensions`                             | 列名数组，按列顺序对应                                 | 与 `source` 列数不一致会错列                                 |
| `seriesLayoutBy`                         | `'column'`（默认，每列一系列）/`'row'`                 | `'row'` 时每行是一个系列                                     |
| `series.encode`                          | `{ x, y, seriesName, itemName, tooltip, itemGroupId }` | 用维度名或索引，名称方式更安全                               |
| `series.datasetIndex`                    | 系列绑定第几个 dataset                                 | 多个 dataset 时必填，默认 0                                  |
| `transform`                              | 数据加工链（见 transform 文档）                        | 需注册 `TransformComponent`                                  |
| `fromDatasetIndex`/`fromTransformResult` | 引用其他 dataset 或计算结果                            | 多级加工靠它串联                                             |
| `id`                                     | dataset 标识                                           | 供 `fromDatasetId` 与系列引用                                |

## 使用规范

1. 按需注册 `DatasetComponent`（用 transform 时再加 `TransformComponent`）；漏注册时 `dataset` 被忽略、图面空白。
2. 容器高度确定；`dataset` 不改变布局，但数据量变化会改变轴范围，需检查 `yAxis.scale`。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`source` 整体替换时用 `notMerge: true` 更稳，避免旧列残留。
4. `ResizeObserver` 触发 `resize()`；`dataset` 变更必须通过 `setOption` 触发重算，resize 不会重跑。
5. 坑：`dataset` 与 `series.data` 同时存在时，`series.data` 会覆盖 dataset 的映射，表现为「改了数据没反应」。
6. 坑：`dimensions` 与对象数组的键不一致（拼写、大小写）时列会错位，且不报错；用对象数组时建议写全 `dimensions`。
7. 坑：`seriesLayoutBy: 'row'` 时 `encode.seriesName` 指向「第一列的行名」，写错会让所有系列共用一个名字。
8. 坑：二维数组首行是否作为表头取决于写法（配 `dimensions` 与 seriesLayoutBy），混用会出现「第一行数据被当作列名」。

## 反例

```ts
// 错误：同时写 dataset 与 series.data，后者覆盖前者，改数据看不到效果
dataset: { source: rows },
series: [{ type: 'bar', data: [1, 2, 3] }]
```

```ts
// 错误：dimensions 名字与对象键不一致，encode 取不到列
dataset: { source: [{ city: 'A', sales: 10 }], dimensions: ['城市', '销量'] }
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { BarChart, LineChart } from 'echarts/charts'
import {
  DatasetComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  TransformComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([
  BarChart,
  LineChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DatasetComponent,
  TransformComponent,
  CanvasRenderer,
])

// 对象数组：列名即维度名，可读性最好
const source = [
  { month: '1月', online: 120, offline: 60 },
  { month: '2月', online: 132, offline: 72 },
  { month: '3月', online: 101, offline: 71 },
]

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'axis' },
  legend: { top: 0 },
  grid: { left: 48, right: 24, top: 40, bottom: 32 },
  dataset: {
    id: 'sales',
    source,
    dimensions: ['month', 'online', 'offline'], // 与对象键严格一致
  },
  xAxis: { type: 'category', boundaryGap: true },
  yAxis: { type: 'value' },
  series: [
    {
      name: '线上',
      type: 'bar',
      stack: 'total',
      encode: { x: 'month', y: 'online', itemName: 'month' },
    },
    {
      name: '线下',
      type: 'bar',
      stack: 'total',
      encode: { x: 'month', y: 'offline', itemName: 'month' },
    },
  ],
}
```
