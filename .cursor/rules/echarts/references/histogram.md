---
skill: echarts
title: histogram
category: 图表类型：统计 / 金融
names: [histogram]
summary: 把连续样本分桶统计频数，用柱高展示分布形态，需 bar 加 transform 组合。
---

# `histogram`

> ECharts（echarts）· 分类：图表类型：统计 / 金融
> 返回目录：[index.md](../index.md)

## 用途

直方图：把连续型样本按区间分桶，用柱高表示落入每个区间的样本数，用于观察分布形态（单峰/双峰、偏态、长尾）。ECharts 没有独立的 `histogram` 系列类型，标准做法是 `bar` 系列 + `dataset.transform` 计算分桶；视觉上与柱状图一致，但横轴是**连续区间**而非离散类目。

## 何时使用 / 何时不用

- 用：查看单变量连续数据的分布形态，样本量数百以上，需要判断偏态与尾部。
- 用：对比两组样本的分布差异（两组半透明柱叠加）。
- 用：需要在大屏上快速判断「是否正态、是否有异常聚集」。
- 不用：只需要看统计量（中位数、四分位），用 `boxplot` 更紧凑。
- 不用：类目型数据（渠道、机型计数），直接用 `bar` 即可。
- 不用：需要看两变量关系，用 `scatter` 或 `heatmap`。

## 关键配置 / API

| 配置项 / 方法            | 说明与取值                               | 默认值或注意事项                           |
| ------------------------ | ---------------------------------------- | ------------------------------------------ |
| `dataset.transform.type` | `'ecStat:histogram'`                     | 依赖 `echarts-stat` 扩展，需单独安装并注册 |
| `config.bins`            | 分桶数量                                 | 未指定时按样本量自动推算，长尾数据常偏粗   |
| `config.method`          | 分桶策略，如 `'squareRoot'`/`'scott'` 等 | 不同策略柱宽不同，跨报表需固定             |
| `config.outputType`      | 输出维度形态                             | 以安装版本为准                             |
| `series.type`            | 固定 `'bar'`（消费 transform 结果）      | 柱宽由桶宽决定，不要再设 `barWidth`        |
| `xAxis.type`             | `'category'`，标签为区间字符串           | 区间标签较长时旋转或抽样显示               |
| `yAxis.type`             | `'value'`，含义是「频数」                | 轴名写「频数/样本数」，避免误读为原始值    |
| `barGap`                 | 两组分布对比时的柱间距                   | 设 `'-100%'` 让两组柱重叠，便于比较形状    |

## 使用规范

1. 按需注册 `BarChart`、`GridComponent`、`DatasetComponent`、`TransformComponent`、`TooltipComponent`，transform 缺一不可，否则分桶结果为空、图面只剩空坐标轴。
2. 容器高度确定；直方图需要足够高度才能看出峰形，建议 ≥240px。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；样本整体替换时用 `notMerge: true`。
4. `ResizeObserver` 触发 `resize()`；区间标签在窄容器会重叠，用 `axisLabel.interval: 'auto'` 或减少 `bins`。
5. 坑：`bins` 过少（如 5）会把双峰抹成单峰，过多（如 200）则每桶只有 1~2 个样本，柱子高低随机跳动；建议按样本量的平方根起步并人工验证峰形。
6. 坑：分桶是在**前端**计算的，原始样本需要全量传给浏览器；样本超过 10 万时应由后端聚合后直接给「区间 + 频数」，前端只用 `bar`。
7. 坑：`ecStat` 为额外依赖，未安装时 `transform` 会静默失败（数据为空）而不报错，需在接入时验证 `dataset` 输出。
8. 坑：同一份数据里 `null`/`NaN` 会参与分桶边界计算，清洗应在 `filter` transform 中先做。

## 反例

```ts
// 错误：只注册 BarChart，漏 Transform/Dataset，分桶不生效，图面空白
echarts.use([BarChart, GridComponent, CanvasRenderer])
```

```ts
// 错误：bins 固定为 4，双峰分布被抹成单峰
dataset: { source, transform: { type: 'ecStat:histogram', config: { bins: 4 } } }
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { BarChart } from 'echarts/charts'
import {
  DatasetComponent,
  GridComponent,
  TooltipComponent,
  TransformComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import 'echarts-stat' // 提供 ecStat:* 的 transform，以安装版本为准

echarts.use([
  BarChart,
  GridComponent,
  TooltipComponent,
  DatasetComponent,
  TransformComponent,
  CanvasRenderer,
])

// 原始样本：一列连续值
const source = Array.from({ length: 2000 }, () => [Math.random() * 100 + Math.random() * 20])

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'axis' },
  grid: { left: 56, right: 24, top: 32, bottom: 48 },
  dataset: {
    source,
    transform: {
      type: 'ecStat:histogram',
      config: { bins: 20, method: 'squareRoot' }, // 桶数按平方根起步再校验峰形
    },
  },
  xAxis: { type: 'category', axisLabel: { rotate: 30 } },
  yAxis: { type: 'value', name: '频数' },
  series: [{ type: 'bar', barCategoryGap: '10%' }],
}
```
