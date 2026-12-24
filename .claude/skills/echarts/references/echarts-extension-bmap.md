---
skill: echarts
title: echarts-extension-bmap
category: 图表类型：扩展包
names: [echarts-extension-bmap, echarts-extension-amap]
summary: 把 ECharts 系列叠加到百度/高德真实底图上，提供路网、卫星与街道级细节。
---

# `echarts-extension-bmap` / `echarts-extension-amap`

> ECharts（echarts）· 分类：图表类型：扩展包
> 返回目录：[index.md](../index.md)

## 用途

官方 `geo` 只有行政区划面，没有街道与路网。bmap/amap 扩展把第三方地图 JS SDK 的底图接入 ECharts，作为新的坐标系（`coordinateSystem: 'bmap'`/`'amap'`），让 `scatter`、`lines`、`effectScatter`、`heatmap` 等系列可以画在真实底图之上。视觉形态是「底图 + 叠加层」，适合城市级、街道级的点位分析。

## 何时使用 / 何时不用

- 用：需要路网、POI、卫星影像等真实底图的城市级分析（门店选址、配送路径）。
- 用：需要与已有地图 SDK 能力结合（地图控件、地点搜索）。
- 用：点位需要精确定位到街道/建筑级别。
- 不用：仅展示省级行政区着色，用内置 `map`/`geo` 即可，没必要引入外部 SDK。
- 不用：内网或离线环境、无法加载厂商 JS 与瓦片时，改用 `geo` + GeoJSON。
- 不用：数据只需相对位置关系（拓扑而非地理），用 `graph`。

## 关键配置 / API

| 配置项 / 方法                     | 说明与取值                                       | 默认值或注意事项                                 |
| --------------------------------- | ------------------------------------------------ | ------------------------------------------------ |
| `bmap` / `amap` 选项              | 顶层配置块，`center`、`zoom`、`roam`、`mapStyle` | 需与 `series.coordinateSystem` 对应              |
| `coordinateSystem`                | `'bmap'` 或 `'amap'`                             | 与所装扩展必须一致，写错则叠加层不显示           |
| `bmap.key` / `amap.key`           | 厂商开放平台申请的密钥                           | 通常由 SDK 初始化时配置，以扩展版本为准          |
| `bmap.mapStyle`                   | 底图样式对象或预设样式 id                        | 需要厂商控制台配置样式后引用                     |
| `zoom` / `center`                 | 初始缩放级别与中心点                             | 与 SDK 原生地图一致，可在 `on('georoam')` 中同步 |
| `series.data[].value`             | `[lng, lat, 值]`                                 | 坐标顺序是经度在前，与 `geo` 一致                |
| `echarts.extendComponentModel` 等 | 扩展内部注册机制                                 | 使用扩展时不要手工改动，版本不匹配会报错         |

## 使用规范

1. 扩展需单独安装并在 `use()`/引入顺序中注册，且在 `init` 之前完成；漏注册时 `coordinateSystem: 'bmap'` 会让系列静默不渲染。
2. 容器高度确定；第三方 SDK 需要容器可见且有尺寸才能初始化瓦片，隐藏容器中初始化会得到空白底图。
3. 实例存 `shallowRef`/`useRef`，卸载时先移除 SDK 实例再 `dispose()`，否则会残留 DOM 与事件监听。
4. 用 `ResizeObserver` 触发 `resize()`；同时要把 resize 通知给 SDK 底图，否则底图与叠加层会错位。
5. 坑：依赖联网与厂商密钥，内网/离线环境完全不可用；上线前确认域名白名单与配额，否则底图会是灰块。
6. 坑：第三方底图坐标系（BD-09/GCJ-02）与 `geo` 用的经纬度（WGS-84）不同，同一批坐标直接混用会出现数百米偏移，必须做坐标转换。
7. 坑：同一张图里不要既用 `geo` 又用 `bmap` 坐标系，两套投影叠加会出现明显错位。
8. 坑：SDK 是异步加载的，`init` 时必须保证 SDK 已就绪，否则扩展注册失败但不报错。

## 反例

```ts
// 错误：用了 bmap 坐标系但没引入扩展，叠加层完全不显示
series: [{ type: 'scatter', coordinateSystem: 'bmap', data: points }]
```

```ts
// 错误：WGS-84 坐标直接画在 BD-09 底图上，整体偏移几百米
series: [{ type: 'scatter', coordinateSystem: 'bmap', data: rawGpsPoints }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { EffectScatterChart } from 'echarts/charts'
import { TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import 'echarts-extension-bmap' // 需额外安装，注册顺序在 init 之前

echarts.use([EffectScatterChart, TooltipComponent, CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item' },
  bmap: {
    // 顶层配置块，与 coordinateSystem 对应
    center: [116.404, 39.915],
    zoom: 12,
    roam: true,
    mapStyle: { styleJson: [] }, // 厂商样式，通常由控制台生成
  },
  series: [
    {
      type: 'effectScatter',
      coordinateSystem: 'bmap', // 与扩展注册的坐标系名一致
      symbolSize: 10,
      effect: { brushType: 'stroke', scale: 2 },
      data: [
        { name: '门店 A', value: [116.404, 39.915, 120] }, // [经度, 纬度, 值]
        { name: '门店 B', value: [116.434, 39.908, 80] },
      ],
    },
  ],
}
```
