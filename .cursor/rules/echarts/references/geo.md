---
skill: echarts
title: geo
category: option 组件：坐标系与布局
names: [geo]
summary: 纯地理坐标系，为 scatter/lines/heatmap 提供地图底图与经纬度映射。
---

# `geo`

> ECharts（echarts）· 分类：option 组件：坐标系与布局
> 返回目录：[index.md](../index.md)

## 用途

顶层 `geo` 是独立的地理坐标系：它把已注册的地图（GeoJSON）画成底图，并提供经纬度 → 屏幕像素的映射，供 `scatter`、`lines`、`effectScatter`、`heatmap`、`map`（`geoIndex`）等系列共用。与 `series.map` 的区别是：`geo` 只负责坐标系与底图，本身不承载数据，因此可以叠加多层分析。

## 何时使用 / 何时不用

- 用：需要「底图 + 多层叠加」（点 + 流向 + 热力）的组合分析。
- 用：多个系列共用一个地图视野，缩放平移同步。
- 用：需要底图样式（区域色、边界、`label`）与数据样式分离控制。
- 不用：只需要某个指标按行政区划着色，用 `series.map` + `visualMap` 更简单。
- 不用：需要真实路网/卫星底图，用 bmap/amap 扩展。
- 不用：需要街道级细节或坐标系转换，`geo` 的 GeoJSON 精度有限。

## 关键配置 / API

| 配置项 / 方法                         | 说明与取值                           | 默认值或注意事项                                      |
| ------------------------------------- | ------------------------------------ | ----------------------------------------------------- |
| `map`                                 | 已注册的地图名                       | 必须与 `registerMap` 的名字一致，否则底图空白         |
| `roam`                                | `true` 或 `'scale'`/`'move'`，或对象 | 开启缩放平移；大屏常设 `true`                         |
| `scaleLimit.min/max`                  | 缩放倍率上下限                       | 不设时缩放会失控（可缩到看不见）                      |
| `zoom` / `center`                     | 初始缩放与中心经纬度                 | 聚焦城市级时用较大 `zoom`                             |
| `aspectScale`                         | 长宽比，用于修正投影变形             | 默认约 `0.75`，中国地图常用                           |
| `layoutCenter` / `layoutSize`         | 用布局方式定位底图                   | 比 `left/top/width/height` 更稳，适配响应式           |
| `regions`                             | 对指定区域单独设置样式               | `[{ name, itemStyle, label }]`，名称需与 GeoJSON 一致 |
| `itemStyle.areaColor` / `borderColor` | 区域填充与边界色                     | 无数据区域给浅色，避免与 0 混淆                       |
| `label.show`                          | 是否显示区域名                       | 小区域会重叠，可用 `emphasis` 仅悬停显示              |
| `geoIndex`（系列侧）                  | 系列绑定第几个 geo                   | 多 geo 并存时必填，漏写绑到第一个                     |

## 使用规范

1. 按需注册 `GeoComponent`，并注册实际用到的图表（`ScatterChart`/`LinesChart`/`HeatmapChart`）；`GeoComponent` 缺失时底图与经纬度映射都不存在。
2. 地图必须先 `registerMap(name, geoJson)`，且 `geo.map` 同名；重复注册同名地图会覆盖并可能引发警告，用 `getMap` 判断是否已注册。
3. 容器高度确定；用 `layoutCenter`/`layoutSize` 配合百分比可获得稳定比例，避免容器变化时底图溢出。
4. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；GeoJSON 体积大，来回切换页面不销毁会持续占内存。
5. 与 `series.map` 混用会出现双图层：底图叠两层，点击、高亮、配色互相干扰，组合模式只保留 `geo` + 系列 `geoIndex`。
6. 坑：不设 `scaleLimit` 时用户可把地图缩到不可见或放大到只剩一个省，交互后无法恢复，需限制范围。
7. 坑：`regions[].name` 与 GeoJSON 行政区名不一致时样式不生效且无提示，先打印 `getMap` 核对名称。
8. 坑：`roam` 缩放后调用 `resize()` 不会重置视野，但与 `setOption(notMerge)` 一起用会重置，导致用户视野丢失。
9. GeoJSON 建议在构建期精简，未精简的大文件会显著拖慢首屏。

## 反例

```ts
// 错误：geo 与 series.map 同时铺同一张地图，双图层互相干扰
geo: { map: 'china' },
series: [{ type: 'map', map: 'china' }]
```

```ts
// 错误：不设 scaleLimit，用户缩放后地图消失且无法复位
geo: { map: 'china', roam: true }
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { EffectScatterChart, LinesChart } from 'echarts/charts'
import { GeoComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([EffectScatterChart, LinesChart, GeoComponent, TooltipComponent, CanvasRenderer])

echarts.registerMap('china', geoJson as any) // 名字必须与 geo.map 一致

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item' },
  geo: {
    map: 'china',
    roam: true,
    scaleLimit: { min: 0.8, max: 8 }, // 限制缩放，防失控
    layoutCenter: ['50%', '50%'],
    layoutSize: '92%',
    itemStyle: { areaColor: '#f2f5fa', borderColor: '#c9d6e8' },
    emphasis: { itemStyle: { areaColor: '#dbe7f8' }, label: { show: true, fontSize: 10 } },
    label: { show: false },
  },
  series: [
    {
      type: 'lines',
      coordinateSystem: 'geo',
      lineStyle: { curveness: 0.3, opacity: 0.5 },
      data: [
        {
          coords: [
            [116.4, 39.9],
            [121.5, 31.2],
          ],
        },
      ],
    },
    {
      type: 'effectScatter',
      coordinateSystem: 'geo',
      geoIndex: 0,
      symbolSize: 8,
      data: [{ name: '北京', value: [116.4, 39.9, 120] }],
    },
  ],
}
```
