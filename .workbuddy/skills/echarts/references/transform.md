---
skill: echarts
title: transform
category: option 组件：数据与交互
names: [transform, filter, sort, boxplot, ecStat:regression, ecStat:histogram]
summary: 在 dataset 上声明式地过滤、排序、分桶与回归，把数据加工从手写循环里拿出来。
---

# `transform` / `filter` / `sort` / `boxplot` / `ecStat:regression` / `ecStat:histogram`

> ECharts（echarts）· 分类：option 组件：数据与交互
> 返回目录：[index.md](../index.md)

## 用途

`transform` 挂在 `dataset` 上，对 `source` 做声明式加工：`filter` 过滤行、`sort` 排序、`boxplot` 计算五数概括、`ecStat:regression` 拟合趋势线、`ecStat:histogram` 分桶统计。加工结果仍是一个 dataset，可被多个系列或多个 `fromDatasetIndex` 的 transform 复用，避免在业务层手写数据管道。

## 何时使用 / 何时不用

- 用：需要剔除异常值/空值后再作图（`filter`）。
- 用：需要按某维排序后取 Top N，或做排名图（`sort` + `filter` 组合）。
- 用：箱线图与直方图这类需要统计计算的图，用对应 transform 保证口径一致。
- 用：需要在散点图上叠加回归趋势线（`ecStat:regression`）。
- 不用：业务口径复杂（多表关联、窗口函数）时，仍应在服务端完成。
- 不用：只需一行 `map` 就能完成的简单映射，用 transform 反而增加理解成本。

## 关键配置 / API

| 配置项 / 方法                              | 说明与取值                                                                 | 默认值或注意事项                     |
| ------------------------------------------ | -------------------------------------------------------------------------- | ------------------------------------ |
| `transform.type`                           | `'filter'`/`'sort'`/`'boxplot'`/`'ecStat:regression'`/`'ecStat:histogram'` | `ecStat:*` 需额外安装 echarts-stat   |
| `filter.config.dimension`                  | 参与过滤的维度索引或名称                                                   | 与 `dimensions` 顺序不一致会过滤错列 |
| `filter.config.gte/lte/gt/lt/eq/ne`        | 比较条件                                                                   | 多个条件默认「与」关系（以版本为准） |
| `filter.config.and` / `or`                 | 组合多个条件                                                               | 复杂条件必须显式嵌套                 |
| `sort.config.dimension` / `order`          | 排序维度与方向 `'asc'`/`'desc'`                                            | 排序结果供下游 transform 或系列使用  |
| `boxplot`                                  | 输出 `[min, Q1, median, Q3, max]`                                          | 与手算口径可能不同，统一用它         |
| `ecStat:regression.config.method`          | 如 `'linear'`/`'polynomial'`/`'exponential'`                               | 方法选择影响趋势线可信度             |
| `fromDatasetIndex` / `fromTransformResult` | 引用其他 dataset 或其某个 transform 结果                                   | 多级加工链靠它串起来                 |

## 使用规范

1. 按需注册 `TransformComponent` 与 `DatasetComponent`；`ecStat:*` 还需引入 `echarts-stat`，漏装时 transform 结果为 empty，图面空白但不报错。
2. 容器高度确定与 transform 无关，但加工后的数据量变化会改变轴范围，需检查 `yAxis.scale`/`min`/`max`。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`source` 整体替换时用 `notMerge: true` 更稳。
4. `ResizeObserver` 触发 `resize()`；transform 只在 `setOption` 时重算，resize 不会重跑，数据变了必须重新 setOption。
5. 坑：`dimension` 用索引时，`source` 第一行是否为表头、列顺序是否变化都会导致过滤错列，优先用维度名。
6. 坑：多级加工链（过滤后再回归）必须用 `fromDatasetIndex`/`fromTransformResult` 串联，直接在同一个 dataset 里堆多个 transform 只保证顺序执行，依赖关系容易弄错。
7. 坑：`ecStat:regression` 输出的结果需要专门的系列消费（如 `line` + `dataset` 引用），直接挂 `bar` 会画出无意义图形。
8. 坑：复杂业务计算（同比、累计）不要硬塞进 transform，前端加工会随数据全量下载，服务端预聚合更合理。

## 反例

```ts
// 错误：装了 transform 却漏注册 TransformComponent，加工不生效
echarts.use([BarChart, GridComponent, DatasetComponent, CanvasRenderer])
```

```ts
// 错误：用维度索引过滤，后端调整列顺序后开始过滤错列
dataset: { source, transform: { type: 'filter', config: { dimension: 2, gte: 0 } } }
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { LineChart, ScatterChart } from 'echarts/charts'
import {
  DatasetComponent,
  GridComponent,
  TooltipComponent,
  TransformComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import 'echarts-stat' // 提供 ecStat:*，以安装版本为准

echarts.use([
  ScatterChart,
  LineChart,
  GridComponent,
  TooltipComponent,
  DatasetComponent,
  TransformComponent,
  CanvasRenderer,
])

// 原始数据：[面积, 单价, 成交量]
const raw: number[][] = [
  [62, 38000, 12],
  [88, 42000, 30],
  [120, 51000, 8],
  [45, 30000, -3],
]

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item' },
  grid: { left: 64, right: 24, top: 24, bottom: 48 },
  dataset: [
    { id: 'raw', source: raw, dimensions: ['面积', '单价', '成交量'] },
    {
      id: 'clean',
      fromDatasetId: 'raw',
      transform: {
        type: 'filter',
        config: { dimension: '成交量', gte: 0 }, // 用维度名过滤异常值
      },
    },
    {
      id: 'trend',
      fromDatasetId: 'clean',
      transform: { type: 'ecStat:regression', config: { method: 'linear' } },
    },
  ],
  xAxis: { type: 'value', name: '面积', scale: true },
  yAxis: { type: 'value', name: '单价', scale: true },
  series: [
    { type: 'scatter', datasetId: 'clean', encode: { x: '面积', y: '单价' } },
    {
      type: 'line',
      datasetId: 'trend',
      symbol: 'none',
      encode: { x: 'data', y: 'data' },
      lineStyle: { type: 'dashed' },
    },
  ],
}
```
