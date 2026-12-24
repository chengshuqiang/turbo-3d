---
skill: echarts
title: heatmap
category: 图表类型：关系 / 层级 / 地理
names: [heatmap]
summary: 用颜色深浅表达二维网格或地图上的数值密度，必须配合 visualMap 使用。
---

# `heatmap`

> ECharts（echarts）· 分类：图表类型：关系 / 层级 / 地理
> 返回目录：[index.md](../index.md)

## 用途

热力图：在二维网格（直角坐标、日历、地理）上，用颜色编码第三维数值，快速暴露热点与空白区。它是「密度/强度分布」的标准表达，适合发现规律（时段 vs 星期的访问高峰）而不是精确读单点值。颜色通道必须由 `visualMap` 提供映射，缺它则整图同色。

## 何时使用 / 何时不用

- 用：两个离散维度 + 一个强度值（星期 × 小时 × 访问量），网格数 ≤400。
- 用：日历视图上的每日数据（打卡、提交、活跃度），配 `calendar`。
- 用：地图上的密度（人口、门店数），配 `geo` + 经纬度或行政区划。
- 不用：需要精确比较单个格子的数值，用 `bar` 或表格。
- 不用：两个维度都是连续量且样本是散点，用 `scatter` 或 2D 密度。
- 不用：只有一维类别，用 `bar`；热力图会浪费一个维度。

## 关键配置 / API

| 配置项 / 方法               | 说明与取值                                                                         | 默认值或注意事项                          |
| --------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------- |
| `coordinateSystem`          | `'cartesian2d'`（默认）/`'calendar'`/`'geo'`/`'none'`                              | 用 `geo` 时必须显式写，否则按直角坐标解析 |
| `data`                      | 直角坐标 `[xIndex, yIndex, value]`；日历 `[date, value]`；地理 `[lng, lat, value]` | 格式随坐标系变化，混用会整图空白          |
| `pointSize` / `blurSize`    | 地理/散点热力的点半径与模糊半径                                                    | 只在非直角坐标系下有效                    |
| `xAxis.type` / `yAxis.type` | 直角坐标下两者都必须是 `'category'`                                                | 用 `'value'` 时不会按网格铺色             |
| `visualMap.min` / `max`     | 颜色映射区间                                                                       | 不设时按数据极值自动推断，跨图不可比      |
| `visualMap.inRange.color`   | 渐变色阶                                                                           | 建议 2~5 段，段数过多无法分辨             |
| `itemStyle.borderWidth`     | 格子描边                                                                           | 设 1~2px 白边可强化网格感                 |
| `label.show`                | 是否显示格内数值                                                                   | 网格密集时会糊成一片                      |

## 使用规范

1. 按需注册 `HeatmapChart` + `VisualMapComponent` + `GridComponent`（直角坐标）/`CalendarComponent`（日历）/`GeoComponent`（地图）。
2. 容器高度确定；热力图格子尺寸由容器与网格数共同决定，容器过小时格子内的 label 会溢出。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；网格维度变化（如周数增加）用 `notMerge: true`。
4. `ResizeObserver` 触发 `resize()`；日历热力图在小屏上会自动换行，需给 `calendar` 留足高度。
5. 坑：缺少 `visualMap` 时所有格子保持默认色，看起来像「图没渲染」；这是最常见的误判，先检查注册与配置。
6. 坑：直角坐标热力图的两个轴必须是 `category`，且 `data` 用**索引**而非类目名；写成类目名时格子不显示。
7. 坑：用 `geo` 时必须写 `coordinateSystem: 'geo'` 并在 `series` 上给 `geoIndex`，否则会按直角坐标解析经纬度导致空白。
8. 坑：日历热力图的 `data` 日期格式必须与 `calendar.range` 的口径一致（`'2024-06-01'` vs `'2024-06'`），不一致时点上没有数据但不报错。
9. 数据量大的日历/地热图关 `animation`，避免首屏出现大面积渐显延迟。

## 反例

```ts
// 错误：data 用了类目名而不是索引，直角坐标热力图整片空白
xAxis: { type: 'category', data: ['周一', '周二'] },
yAxis: { type: 'category', data: ['上午', '下午'] },
series: [{ type: 'heatmap', data: [['周一', '上午', 5]] }]
```

```ts
// 错误：map 上用 heatmap 却没指定坐标系，按直角坐标解析经纬度
series: [{ type: 'heatmap', data: [[116.4, 39.9, 10]] }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { HeatmapChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, VisualMapComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([HeatmapChart, GridComponent, TooltipComponent, VisualMapComponent, CanvasRenderer])

const days = ['周一', '周二', '周三', '周四', '周五']
const hours = ['9', '12', '15', '18', '21']
// 直角坐标：[x 索引, y 索引, 值]
const data: [number, number, number][] = []
days.forEach((_, x) => hours.forEach((__, y) => data.push([x, y, Math.round(Math.random() * 100)])))

const option: echarts.EChartsCoreOption = {
  tooltip: { position: 'top' },
  grid: { left: 56, right: 88, top: 24, bottom: 48 },
  xAxis: { type: 'category', data: days, splitArea: { show: true } },
  yAxis: { type: 'category', data: hours, splitArea: { show: true } }, // 两轴都必须 category
  visualMap: {
    min: 0,
    max: 100,
    calculable: true,
    orient: 'vertical',
    right: 8,
    top: 'center',
    inRange: { color: ['#e8f1ff', '#3f7ef7'] }, // 缺它整图同色
  },
  series: [
    {
      type: 'heatmap',
      data,
      label: { show: false },
      itemStyle: { borderColor: '#fff', borderWidth: 1 },
      emphasis: { itemStyle: { shadowBlur: 8, shadowColor: 'rgba(0,0,0,.3)' } },
    },
  ],
}
```
