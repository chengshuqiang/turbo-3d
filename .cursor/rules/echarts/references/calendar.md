---
skill: echarts
title: calendar
category: option 组件：坐标系与布局
names: [calendar]
summary: 提供日历坐标系，用格子承载每日数据，常与 heatmap 组成日历热力图。
---

# `calendar`

> ECharts（echarts）· 分类：option 组件：坐标系与布局
> 返回目录：[index.md](../index.md)

## 用途

顶层 `calendar` 把一段时间按天铺成格子（周 × 星期），提供日期 → 格子的坐标映射。它本身不画数据，只提供坐标系，由 `heatmap`（最常见）、`scatter`、`effectScatter` 等系列往格子里填值。视觉结果是「一年/一月一屏」的日历热力图，适合打卡、提交量、活跃度这类按天的指标。

## 何时使用 / 何时不用

- 用：按天记录的指标，需要一眼看出连续的活跃期与空档期。
- 用：展示一个月到一年的完整周期（周内规律、月初月末效应）。
- 用：配合 `visualMap` 做色阶，读者按颜色深浅估量。
- 不用：需要精确比较每日数值，用 `line`/`bar`（格子面积小、色阶分辨率低）。
- 不用：数据是小时/分钟级别，日历只能到天，改用 `heatmap`（直角坐标时 × 时）。
- 不用：时间跨度超过一年，格子会过密，按年拆成多图。

## 关键配置 / API

| 配置项 / 方法                           | 说明与取值                                                           | 默认值或注意事项                      |
| --------------------------------------- | -------------------------------------------------------------------- | ------------------------------------- |
| `range`                                 | 年份 `'2024'`、月份 `'2024-06'`、区间 `['2024-01-01', '2024-06-30']` | 格式与数据日期字符串必须一致          |
| `cellSize`                              | 单元格尺寸，`number` 或 `'auto'`                                     | `'auto'` 按容器自适应；固定值容易溢出 |
| `orient`                                | `'horizontal'`/`'vertical'`                                          | 竖向布局适合窄高容器                  |
| `left`/`top`/`right`/`bottom`           | 日历块位置                                                           | 需为年月标签留空间                    |
| `dayLabel` / `monthLabel` / `yearLabel` | 星期、月份、年份标签样式与位置                                       | 容器小可只留 `monthLabel`             |
| `splitLine`                             | 月份/年份分割线                                                      | 多月份时用分割线区分                  |
| `itemStyle.color` / `borderColor`       | 空格子底色与边框                                                     | 无数据日应给浅灰，避免与 0 混淆       |
| `coordinateSystem`（系列侧）            | `'calendar'` 且配合 `calendarIndex`                                  | 漏写时按直角坐标解析日期，图面空白    |

## 使用规范

1. 按需注册 `CalendarComponent` + `HeatmapChart` + `VisualMapComponent`；三者缺一都会表现为「日历是空白的」。
2. 容器高度确定；`cellSize: 'auto'` 需要容器有明确宽高，否则格子退化为 0 或溢出。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；切换年份（`range` 变化）用 `notMerge: true`。
4. `ResizeObserver` 触发 `resize()`；`cellSize` 固定时容器缩小会溢出，建议用 `'auto'` 或按容器宽度重算。
5. 坑：系列里必须写 `coordinateSystem: 'calendar'`，漏写时 `[date, value]` 会被当作直角坐标数值，整图空白。
6. 坑：`range` 与 `data` 的日期格式必须一致（`'2024-06'` 与 `'2024-06-01'` 不是一回事），不一致时格子全空且无报错。
7. 坑：日历只能承载 `heatmap`/`scatter` 一类按点绘制的系列，`line`/`bar` 无法在日历上表达。
8. 坑：`range` 跨多年时行数激增，容器高度不足会挤压到无法点击，按年拆分多张图更稳。

## 反例

```ts
// 错误：系列漏写 coordinateSystem，日期被当数值解析，整图空白
series: [{ type: 'heatmap', data: [['2024-06-01', 5]] }]
```

```ts
// 错误：range 用月份格式，data 用完整日期，格子全空
calendar: { range: '2024-06' },
series: [{ type: 'heatmap', coordinateSystem: 'calendar', data: [['2024-06-01', 5]] }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { HeatmapChart } from 'echarts/charts'
import { CalendarComponent, TooltipComponent, VisualMapComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([HeatmapChart, CalendarComponent, TooltipComponent, VisualMapComponent, CanvasRenderer])

// 数据格式：[日期字符串, 值]，与 range 口径一致
const data: [string, number][] = []
for (let d = 1; d <= 30; d += 1) {
  const day = `2024-06-${String(d).padStart(2, '0')}`
  data.push([day, Math.round(Math.random() * 100)])
}

const option: echarts.EChartsCoreOption = {
  tooltip: { formatter: (p: any) => `${p.value[0]}: ${p.value[1]}` },
  visualMap: {
    min: 0,
    max: 100,
    orient: 'horizontal',
    left: 'center',
    bottom: 8,
    calculable: true,
    inRange: { color: ['#eaf1ff', '#1f5fd6'] },
  },
  calendar: {
    range: '2024-06', // 与 data 的日期格式保持一致
    cellSize: 'auto', // 自适应容器，避免固定值溢出
    top: 24,
    left: 40,
    right: 24,
    bottom: 72,
    orient: 'horizontal',
    splitLine: { show: true, lineStyle: { color: '#dde3ee' } },
    itemStyle: { color: '#f7f9fc', borderColor: '#e4e9f2', borderWidth: 1 },
    dayLabel: { firstDay: 1, fontSize: 11 }, // 周一为一周起始
    monthLabel: { fontSize: 12 },
    yearLabel: { show: false },
  },
  series: [
    {
      type: 'heatmap',
      coordinateSystem: 'calendar', // 漏写会整图空白
      data,
      label: { show: false },
    },
  ],
}
```
