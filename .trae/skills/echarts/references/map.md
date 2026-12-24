---
skill: echarts
title: map
category: 图表类型：关系 / 层级 / 地理
names: [map]
summary: 用行政区划填色表达区域指标差异，需先注册 GeoJSON 并提供同名地图。
---

# `map`

> ECharts（echarts）· 分类：图表类型：关系 / 层级 / 地理
> 返回目录：[index.md](../index.md)

## 用途

地图系列：按行政区划把区域画成面，用填充色编码该区域的指标值，形成分级统计图（choropleth）。视觉上读者先看到「哪片区域深」，因此编码的必须是可比的绝对量或率。地图本身只是容器，数据才是主角，必须配 `visualMap` 才有色阶语义。

## 何时使用 / 何时不用

- 用：省级/市级行政区划的指标对比（销量、渗透率、门店数）。
- 用：与 `scatter`、`lines` 叠加，在同一底图上做「面 + 点 + 线」的组合。
- 用：区域数量适中（≤40），色阶级差清晰。
- 不用：区域面积差异极大且数值绝对量对比（面积本身会放大视觉权重），改用 `bar` 排名。
- 不用：需要街道级/建筑级细节，用 `bmap`/`amap` 扩展或瓦片地图。
- 不用：只有 3~5 个区域，用 `bar` 更精确，地图此时只是装饰。

## 关键配置 / API

| 配置项 / 方法           | 说明与取值                        | 默认值或注意事项                                       |
| ----------------------- | --------------------------------- | ------------------------------------------------------ |
| `map`                   | 已注册的地图名，如 `'china'`      | 必须与 `registerMap` 的名字完全一致，否则空白          |
| `data`                  | `[{ name: '广东', value: 120 }]`  | `name` 必须与 GeoJSON 的行政区名逐字一致               |
| `roam`                  | `true` 或 `{ scaleLimit: {...} }` | 开启后支持缩放平移；大屏常设 `true`                    |
| `zoom` / `center`       | 初始缩放与中心点                  | 聚焦某区域时用 `center: [lng, lat]`                    |
| `label.show`            | 是否显示区域名                    | 小区域会重叠，可用 `label.fontSize` 与 `emphasis` 控制 |
| `itemStyle.areaColor`   | 区域默认填充色                    | 无数据的区域应给浅灰，避免与「值为 0」混淆             |
| `visualMap.min` / `max` | 色阶区间                          | 跨图对比时必须显式统一，否则色深不可比                 |
| `geoIndex`              | 绑定已存在的 `geo`（组合模式）    | 与 `geo` 组合时用它，避免地图被画两遍                  |
| `selectedMode`          | 区域是否可点选                    | 需要下钻时开启，并监听 `click`/`mapselectchanged`      |

## 使用规范

1. 按需注册 `MapChart` + `VisualMapComponent` + `TooltipComponent`；用 `geo` 组合时还要 `GeoComponent`，漏注册是「地图一片空白」的第一嫌疑。
2. 地图数据必须先 `echarts.registerMap(name, geoJson)` 且在 `init` 之前或至少 `setOption` 之前完成；重复注册同名地图会覆盖并可能引发警告。
3. 容器高度确定；中国地图的长宽比固定，容器过宽会留大片空白，建议用 `layoutCenter`/`layoutSize` 或限制最大宽度。
4. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；地图 GeoJSON 体积大，切换页面不销毁会一直占用内存。
5. 数据整体替换时用 `notMerge: true`，尤其从「全国 → 某省」换地图（`map` 变更）时，merge 会残留上一份区域。
6. 坑：`series.map` 与 `geo.map` 同时渲染同一张地图会形成双图层，点击/高亮/配色都会互相干扰；组合模式只保留 `geo` 底图 + `geoIndex`。
7. 坑：`data[].name` 与 GeoJSON 的行政区名不一致（如「内蒙古」vs「内蒙古自治区」）时该区域不着色，且没有任何报错；接入时先打印 `getMap` 后核对名称。
8. 坑：GeoJSON 未精简（含大量坐标点）会让首屏渲染明显变慢，建议在构建期用简化版本。
9. 坑：`visualMap` 未设 `min`/`max` 时按当前数据推断，切换省份后同一颜色代表不同量级。

## 反例

```ts
// 错误：注册名与 series.map 不一致，地图空白
echarts.registerMap('china-map', geoJson)
series: [{ type: 'map', map: 'china' }]
```

```ts
// 错误：map 与 geo 同时铺同一张地图，双图层互相干扰
geo: { map: 'china' },
series: [{ type: 'map', map: 'china' }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { MapChart } from 'echarts/charts'
import { TooltipComponent, VisualMapComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([MapChart, TooltipComponent, VisualMapComponent, CanvasRenderer])

// GeoJSON 需按需引入，注册名与 series.map 严格一致
echarts.registerMap('china', geoJson as any)

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item', formatter: '{b}: {c}' },
  visualMap: {
    min: 0,
    max: 1000,
    left: 16,
    bottom: 16,
    calculable: true,
    inRange: { color: ['#eaf1ff', '#1f5fd6'] },
    text: ['高', '低'],
  },
  series: [
    {
      type: 'map',
      map: 'china', // 与 registerMap 的名字一致
      roam: true,
      zoom: 1.1,
      label: { show: false },
      itemStyle: { areaColor: '#f2f5fa', borderColor: '#c9d6e8' }, // 无数据区给浅灰
      emphasis: { label: { show: true }, itemStyle: { areaColor: '#ffe6a8' } },
      data: [
        { name: '广东', value: 920 },
        { name: '江苏', value: 810 },
        { name: '浙江', value: 660 },
        { name: '内蒙古', value: 120 }, // 名称必须与 GeoJSON 逐字一致
      ],
    },
  ],
}
```
