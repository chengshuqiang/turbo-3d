---
skill: echarts
title: lines
category: 图表类型：关系 / 层级 / 地理
names: [lines]
summary: 在地理或直角坐标系上画起点到终点的连线，表达航线、迁徙与流向强度。
---

# `lines`

> ECharts（echarts）· 分类：图表类型：关系 / 层级 / 地理
> 返回目录：[index.md](../index.md)

## 用途

线图系列：每条数据是「起点坐标 → 终点坐标」的连线，可用弯曲度、颜色、宽度与流动特效表达方向与强度。它是迁徙图、航线图、调用链地图的核心类型，坐标顺序为 `[经度, 纬度]`。视觉上强调「从哪到哪」，不强调中间路径。

## 何时使用 / 何时不用

- 用：地理迁徙/物流航线（城市 → 城市），配合 `geo` 底图。
- 用：需要方向流动感（`effect` 拖尾），如实时订单流向大屏。
- 用：节点数有限（<100 端点）、连线数几十到几百的流量示意。
- 不用：有明确层级与流量守恒的分配关系，用 `sankey`。
- 不用：仅需两点之间的直线连接，用 `graph` 的边或 `custom`。
- 不用：连线超过 2000 条，`effect` 会严重掉帧，改用 `scatter` 密度或聚合后的粗线。

## 关键配置 / API

| 配置项 / 方法                   | 说明与取值                                | 默认值或注意事项                                |
| ------------------------------- | ----------------------------------------- | ----------------------------------------------- |
| `coordinateSystem`              | `'geo'`（默认）/`'cartesian2d'`/`'none'`  | 用 `geo` 前必须先 `registerMap` 并写 `geo` 配置 |
| `data[].coords`                 | `[[lng1, lat1], [lng2, lat2]]` 或折线多点 | 顺序是经度在前；写反会让线跑到南极附近          |
| `lineStyle.curveness`           | 弯曲度 0~1                                | 默认 `0`；迁徙图常用 0.2~0.4 避免重叠           |
| `lineStyle.width`               | 线宽，可回调按流量映射                    | 线宽无上限，需做 log 或分段映射                 |
| `effect.show`                   | 流动特效开关                              | 数量多时关闭，或只给 Top N 开                   |
| `effect.period` / `trailLength` | 流动周期（秒）/ 拖尾长度 0~1              | `period` 3~6 秒视觉最稳                         |
| `effect.symbol` / `symbolSize`  | 流动光点的符号与大小                      | 光点过大盖住线，建议 ≤4                         |
| `polyline`                      | 是否把 `coords` 当折线（多段）            | 默认 `false`，只取首尾两点                      |
| `large` / `progressive`         | 大数据渲染优化                            | 数千条线时开启并关闭 `effect`                   |

## 使用规范

1. 按需注册 `LinesChart` + `GeoComponent`（地理）/`GridComponent`（直角坐标）；漏 `GeoComponent` 时 `coords` 无法解析，图面空白。
2. 地图必须先 `echarts.registerMap(name, geoJson)` 再 `init`，且 `geo.map` 与注册名一致；未注册时底图空白、线段也不画。
3. 容器高度确定；地图类容器需给 `geo` 留足 `layoutSize`，否则线会溢出画布。
4. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；流动特效是持续动画，不销毁会一直耗 CPU。
5. `ResizeObserver` 触发 `resize()`；地图缩放（`roam`）与容器 resize 是两件事，两者都要处理。
6. 坑：`coords` 经纬度顺序写反（`[lat, lng]`）时线条会跑到地图外或聚集在南极，最难排查的一类「图突然没线」。
7. 坑：`effect` 打开的线数超过几百条时帧率骤降，正确做法是「按流量取 Top N 开特效，其余用普通线」。
8. 坑：同一对端点若有往返两条数据，不设 `curveness` 会完全重叠，看不出双向。
9. 大数据（数千条）时开 `large: true`、`progressive` 并关闭 `animation` 与 `effect`。

## 反例

```ts
// 错误：经纬度顺序写反，线全部跑到地图外
data: [
  {
    coords: [
      [39.9, 116.4],
      [31.2, 121.5],
    ],
  },
] // 应为 [lng, lat]
```

```ts
// 错误：3000 条线全开流动特效，动画卡死
series: [{ type: 'lines', effect: { show: true, period: 2 }, data: threeThousandLines }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { LinesChart, EffectScatterChart } from 'echarts/charts'
import { GeoComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([LinesChart, EffectScatterChart, GeoComponent, TooltipComponent, CanvasRenderer])

// 先注册地图（此处省略 geoJson 引入）
// echarts.registerMap('china', geoJson as any);

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item' },
  geo: {
    map: 'china',
    roam: true,
    zoom: 1.1,
    itemStyle: { areaColor: '#eef3fb', borderColor: '#c9d6e8' },
    emphasis: { itemStyle: { areaColor: '#dbe7f8' } },
  },
  series: [
    {
      type: 'lines',
      coordinateSystem: 'geo', // 明确绑定地理坐标系
      polyline: false,
      lineStyle: { width: 1.2, curveness: 0.3, opacity: 0.6 },
      effect: { show: true, period: 5, trailLength: 0.2, symbolSize: 3 }, // 线数少才开
      data: [
        {
          coords: [
            [116.4, 39.9],
            [121.5, 31.2],
          ],
        }, // [经度, 纬度]
        {
          coords: [
            [113.3, 23.1],
            [104.1, 30.7],
          ],
        },
      ],
    },
    {
      type: 'effectScatter',
      coordinateSystem: 'geo',
      symbolSize: 6,
      effect: { brushType: 'stroke', scale: 2 },
      data: [
        { name: '北京', value: [116.4, 39.9, 100] },
        { name: '上海', value: [121.5, 31.2, 90] },
      ],
    },
  ],
}
```
