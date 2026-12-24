---
skill: echarts
title: scatter
category: 图表类型：关系 / 层级 / 地理
names: [scatter, geo]
summary: 在 geo 底图上打点，用经纬度定位并用大小或颜色编码区域指标。
---

# `scatter` / `geo`

> ECharts（echarts）· 分类：图表类型：关系 / 层级 / 地理
> 返回目录：[index.md](../index.md)

## 用途

地图打点：以 `geo` 为底图、`scatter`（或 `effectScatter`）为数据层，把经纬度映射到地图上的点位，点的大小/颜色编码数值。它比 `map` 更强调「点位的具体位置与量级」，适合门店、设备、订单、用户分布；底图只提供地理参照。

## 何时使用 / 何时不用

- 用：需要标出具体坐标点（门店、仓库、告警设备）及其量级。
- 用：点位数量几十到几千，配合 `visualMap` 表达第三维。
- 用：与 `lines` 叠加表达「点 + 流向」的组合分析。
- 不用：只按行政区划汇总对比，用 `map` 着色更省视觉噪音。
- 不用：点位过密（>5000）且需要读密度，改用 `heatmap`（`coordinateSystem: 'geo'`）。
- 不用：需要真实路网/卫星底图，用 `bmap`/`amap` 扩展。

## 关键配置 / API

| 配置项 / 方法         | 说明与取值                 | 默认值或注意事项                            |
| --------------------- | -------------------------- | ------------------------------------------- |
| `coordinateSystem`    | 固定 `'geo'`               | 不写时会按直角坐标解析经纬度，图面空白      |
| `geoIndex`            | 绑定第几个 `geo`           | 只有 1 个 `geo` 时可省；多个必须写          |
| `data[].value`        | `[lng, lat, value]`        | 前两位是经纬度，顺序写反点会跑到地图外      |
| `symbolSize`          | 像素或回调 `(val) => size` | 原始量级差大时用开方/对数映射并设上下限     |
| `visualMap`           | 按 `dimension: 2` 着色     | 与 `symbolSize` 同时映射时注意维度一致      |
| `geo.roam`            | 底图缩放平移               | 缩放后点位自动跟随，无需重新计算            |
| `geo.zoom` / `center` | 初始视野                   | 聚焦城市级时用 `zoom: 5` 级别（以版本为准） |
| `tooltip.formatter`   | 需要展示区域名与数值       | `params.name` 来自 `data[].name`            |

## 使用规范

1. 按需注册 `ScatterChart`、`GeoComponent`、`TooltipComponent`，需要色阶补 `VisualMapComponent`；漏 `GeoComponent` 时点名全部不可见。
2. 底图必须先 `registerMap(name, geoJson)`，`geo.map` 与注册名一致；未注册时底图与点位都不出现。
3. 容器高度确定；地图类容器建议限制最大宽度，避免在超宽屏上留下大片空白。
4. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；地图 GeoJSON 常驻内存，切页必须销毁。
5. 点位数据整体替换用 `notMerge: true`；只更新数值用 merge，可保留用户当前的缩放视野。
6. 坑：`coordinateSystem: 'geo'` 忘写是最常见的「打点不显示」原因，此时经纬度被当作直角坐标，点全部落在画布外。
7. 坑：存在多个 `geo` 时漏写 `geoIndex` 会绑到第一个坐标系，点显示在错误的地图上。
8. 坑：不要同时用 `map` 系列和 `geo` 铺同一张底图，会出现双图层导致点位被盖住、点击失效。
9. 坑：`symbolSize` 回调里直接返回原始值（如订单量上万）会让单点遮住整张地图，必须映射到合理像素区间。

## 反例

```ts
// 错误：漏写 coordinateSystem，点被当作直角坐标，画布上什么都看不到
series: [{ type: 'scatter', data: [[116.4, 39.9, 12]] }]
```

```ts
// 错误：经纬度写反，点落到地图外
data: [{ name: '北京', value: [39.9, 116.4, 12] }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { EffectScatterChart, ScatterChart } from 'echarts/charts'
import { GeoComponent, TooltipComponent, VisualMapComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([
  ScatterChart,
  EffectScatterChart,
  GeoComponent,
  TooltipComponent,
  VisualMapComponent,
  CanvasRenderer,
])

// 注册底图（GeoJSON 按需引入）
echarts.registerMap('china', geoJson as any)

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item', formatter: (p: any) => `${p.name}: ${p.value[2]}` },
  geo: {
    map: 'china',
    roam: true,
    zoom: 1.15,
    itemStyle: { areaColor: '#f2f5fa', borderColor: '#c9d6e8' },
  },
  visualMap: {
    min: 0,
    max: 500,
    dimension: 2,
    calculable: true,
    right: 8,
    bottom: 8,
    inRange: { color: ['#9ecbff', '#1f5fd6'] },
  },
  series: [
    {
      type: 'scatter',
      coordinateSystem: 'geo', // 必须显式声明，否则打点不显示
      geoIndex: 0,
      symbolSize: (val: number[]) => Math.sqrt(val[2]) * 1.6, // 开方映射，避免遮图
      itemStyle: { opacity: 0.85 },
      data: [
        { name: '北京', value: [116.4, 39.9, 480] }, // [经度, 纬度, 值]
        { name: '成都', value: [104.1, 30.7, 210] },
        { name: '深圳', value: [114.1, 22.5, 320] },
      ],
    },
  ],
}
```
