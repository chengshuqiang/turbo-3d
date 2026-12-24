---
skill: echarts
title: candlestick
category: 图表类型：统计 / 金融
names: [candlestick]
summary: 用开高低收四价绘制 K 线，表达金融标的在周期内的涨跌与波动区间。
---

# `candlestick`

> ECharts（echarts）· 分类：图表类型：统计 / 金融
> 返回目录：[index.md](../index.md)

## 用途

K 线图（蜡烛图）：每个类目（一个交易周期）绘制一根蜡烛，实体表示开盘与收盘，上下影线表示最高与最低。颜色区分涨跌，是金融行情的基础形态。它必须配合类目轴（时间/交易日）与 `dataZoom`，否则数据密度会让蜡烛糊成色块。

## 何时使用 / 何时不用

- 用：股票、期货、加密货币等有开高低收四价的数据，按交易周期展示。
- 用：需要同时表达波动区间（影线）与实体涨跌（颜色）的行情图。
- 用：与 `line`（均线）、`bar`（成交量）组合成多图联动的行情面板。
- 不用：只有单一数值的时间序列（如日销售额），用 `line` 或 `bar`。
- 不用：数据点很少（<10 根），用表格或 `bar` 更直接。
- 不用：非交易日不能出现在类目轴上，不能用 `time` 轴直接画（停牌日会留空），需用 `category` 轴。

## 关键配置 / API

| 配置项 / 方法                            | 说明与取值                          | 默认值或注意事项                                       |
| ---------------------------------------- | ----------------------------------- | ------------------------------------------------------ |
| `data`                                   | 每项 `[open, close, low, high]`     | 顺序是「开、收、最低、最高」，不是 OHLC 的「开高低收」 |
| `itemStyle.color`                        | 上涨（`close >= open`）实体色       | 默认继承主题色，A 股习惯红涨                           |
| `itemStyle.color0`                       | 下跌实体色                          | A 股习惯绿跌；国际市场常互换                           |
| `itemStyle.borderColor` / `borderColor0` | 涨/跌边框色                         | 实心蜡烛应设为与填充一致                               |
| `xAxis.type`                             | `'category'`，`data` 放交易日字符串 | 用 `time` 轴会因非交易日产生空隙                       |
| `dataZoom`                               | 必须配置 `inside` + `slider`        | 不配时全量压缩，蜡烛无法辨识                           |
| `axisPointer.link`                       | 多图联动时的十字准线联动            | 与成交量图通过 `xAxisIndex: 'all'` 联动                |
| `barMaxWidth`                            | 蜡烛最大宽度                        | 数据点少时防止蜡烛过宽                                 |

## 使用规范

1. 按需注册 `CandlestickChart` + `GridComponent` + `DataZoomComponent`（含 inside/slider）、`AxisPointerComponent`、`TooltipComponent`。
2. 容器高度确定；行情面板通常上下两图（K 线 + 成交量），用两个 `grid` 并按比例分配高度。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；行情数据高频推送时只更新最后一根蜡烛，不要整体 `notMerge`。
4. `ResizeObserver` 触发 `resize()`；分栏布局下两个 `grid` 的 `left/right` 必须一致，否则十字准线错位。
5. 坑：`data` 顺序是 `[open, close, lowest, highest]`；按「开高低收」写会把最高价画在影线底部，整图失真但不报错。
6. 坑：初始 `dataZoom` 不设 `start`/`end` 时展示全量数据，长期行情会挤成一条线；应默认只显示最近 60~120 根。
7. 坑：`brush` 框选在数千根蜡烛上会明显卡顿，需要框选统计时先缩小可视区间。
8. 与 `line` 均线叠加时，均线 series 的 `xAxisIndex`/`yAxisIndex` 必须与 K 线一致，且 `showSymbol: false`。

## 反例

```ts
// 错误：按「开、高、低、收」顺序写数据，影线上下颠倒
data: [[10, 12.5, 9.8, 11.2]]
// 正确：[[open, close, low, high]] => [[10, 11.2, 9.8, 12.5]]
```

```ts
// 错误：没有 dataZoom，2000 根蜡烛压在一屏
series: [{ type: 'candlestick', data: twoThousandBars }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { CandlestickChart, LineChart } from 'echarts/charts'
import {
  AxisPointerComponent,
  DataZoomComponent,
  GridComponent,
  TooltipComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([
  CandlestickChart,
  LineChart,
  GridComponent,
  TooltipComponent,
  DataZoomComponent,
  AxisPointerComponent,
  CanvasRenderer,
])

const dates = ['2024-06-03', '2024-06-04', '2024-06-05', '2024-06-06']
const bars = [
  [10.2, 11.1, 10.0, 11.4], // [open, close, low, high]
  [11.1, 10.6, 10.3, 11.2],
  [10.6, 11.8, 10.5, 12.0],
  [11.8, 12.2, 11.5, 12.5],
]

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
  grid: { left: 56, right: 24, top: 24, bottom: 64 },
  xAxis: { type: 'category', data: dates, boundaryGap: true },
  yAxis: { type: 'value', scale: true },
  dataZoom: [
    { type: 'inside', start: 0, end: 100 },
    { type: 'slider', start: 0, end: 100, bottom: 16, height: 20 }, // 长序列必配
  ],
  series: [
    {
      name: 'K 线',
      type: 'candlestick',
      barMaxWidth: 12,
      itemStyle: {
        color: '#e5463d',
        color0: '#37a86b',
        borderColor: '#e5463d',
        borderColor0: '#37a86b',
      },
      data: bars,
    },
    {
      name: 'MA5',
      type: 'line',
      showSymbol: false,
      smooth: true,
      lineStyle: { width: 1 },
      data: [10.9, 10.8, 11.2, 12.0],
    },
  ],
}
```
