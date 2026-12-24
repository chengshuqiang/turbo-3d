---
skill: echarts
title: line
category: 图表类型：基础（`series.type`）
names: [line]
summary: 用连线表达连续趋势与时间演化，可叠加面积、标记与采样。
---

# `line`

> ECharts（echarts）· 分类：图表类型：基础（`series.type`）
> 返回目录：[index.md](../index.md)

## 用途

表达一个或多个指标随时间的连续变化，视觉形态是折线，斜率即变化速率。适合时间序列、连续型横轴的监控与趋势对比；叠加 `areaStyle` 后可兼做量级强调，但会牺牲多系列之间的可读性。

## 何时使用 / 何时不用

- 用：横轴是时间或有序连续量（日期、小时、温度区间），关注趋势与转折点。
- 用：多指标同尺度对比（同比/环比、多个机房 QPS），系列数控制在 5 条以内。
- 用：需要标注阈值、极值时配合 `markLine`/`markPoint`，折线是唯一自然的载体。
- 不用：横轴是离散且无序的类目（渠道、机型）时用 `bar`，折线会暗示不存在的连续性。
- 不用：表达部分与整体构成用 `pie`/百分比堆叠，折线不适合占比。
- 不用：单系列点数过万且要看分布形态时，考虑 `scatter`/`heatmap` 或先聚合。

## 关键配置 / API

| 配置项 / 方法       | 说明与取值                                       | 默认值或注意事项                                   |
| ------------------- | ------------------------------------------------ | -------------------------------------------------- |
| `showSymbol`        | 是否显示拐点符号                                 | 默认 `true`；点数 >50 时应设 `false`               |
| `smooth`            | 平滑曲线，`true` 或 0~1 数值                     | 默认 `false`；会改变真实拐点位置，数据说话时不要开 |
| `step`              | 阶梯线，`'start'/'middle'/'end'`                 | 与 `smooth` 语义冲突，不要同时开                   |
| `areaStyle.opacity` | 面积填充不透明度                                 | 多系列叠加时用 0.1~0.2，否则互相遮挡               |
| `sampling`          | 降采样算法：`'lttb'/'average'/'max'/'min'/'sum'` | 点数过万必配，`'lttb'` 最能保留形态                |
| `connectNulls`      | 是否跨过 `null` 断点连线                         | 默认 `false`；缺失数据不应被"连起来"误导           |
| `stack`             | 堆叠字段名，配合 `areaStyle` 做总量构成          | 堆叠后不再能读单系列绝对值                         |
| `yAxis.scale`       | 是否脱离 0 基线（在 yAxis 上配置）               | 默认 `false`，波动小的数据会被压平                 |

## 使用规范

1. 按需注册 `LineChart` + `GridComponent`，需要 tooltip 联动再补 `TooltipComponent`、`AxisPointerComponent`；标记线要 `MarkLineComponent`。
2. 折线图的 `xAxis` 用 `type: 'category'` 时建议 `boundaryGap: false`，否则首尾会留白，视觉上时间被截断。
3. 容器高度确定、`init` 前尺寸非 0，实例存 `shallowRef`/`useRef`，卸载 `dispose()`。
4. 用 `ResizeObserver` 监听容器变化触发 `resize()`；折线的 `smooth` 曲线在窄容器下会变形，缩到极小宽度时应改回直线。
5. 数据粒度为「追加一个时间点」时优先 `setOption` 局部更新或 `appendData`；系列结构变化一律 `notMerge: true`。
6. 点数过万必须 `sampling: 'lttb'` 并配合 `dataZoom` 限定窗口，同时关闭 `animation`，否则交互会明显掉帧。
7. 坑：`step` 与 `smooth` 同时开启时渲染结果不可预期，选一种即可。
8. 坑：类目轴上的 `null` 在 `connectNulls: true` 下会被直接跨过，缺数与真 0 在视觉上无法区分，需在 tooltip 中显式提示。
9. 坑：`yAxis.scale: true` 只应作用于「不含 0 语义」的指标（响应时间、温度）；金额、数量类指标关掉会夸大波动。

## 反例

```ts
// 错误：2 万点全量渲染 + 动画，交互卡顿且看不出趋势
series: [{ type: 'line', showSymbol: true, smooth: true, animation: true, data: hugeArray }]
```

```ts
// 错误：既想阶梯又想平滑，语义冲突
series: [{ type: 'line', step: 'middle', smooth: 0.6, data: [1, 3, 2] }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, MarkLineComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([LineChart, GridComponent, TooltipComponent, MarkLineComponent, CanvasRenderer])

const points = Array.from({ length: 2000 }, (_, i) => [i, 40 + Math.sin(i / 12) * 8])

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'axis' },
  grid: { left: 56, right: 24, top: 32, bottom: 48 },
  xAxis: { type: 'value', name: '分钟' },
  yAxis: { type: 'value', name: 'ms', scale: true }, // 响应时间不含 0 语义，脱离 0 基线
  series: [
    {
      name: 'P95',
      type: 'line',
      showSymbol: false,
      sampling: 'lttb', // 降采样保留形态
      animation: false, // 大数据关动画
      lineStyle: { width: 1.5 },
      areaStyle: { opacity: 0.12 },
      data: points,
      markLine: { symbol: 'none', data: [{ yAxis: 80, name: 'SLA' }] },
    },
  ],
}
```
