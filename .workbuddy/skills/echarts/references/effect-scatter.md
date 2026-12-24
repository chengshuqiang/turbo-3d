---
skill: echarts
title: effectScatter
category: 图表类型：基础（`series.type`）
names: [effectScatter]
summary: 在散点上加涟漪动效，用于强调告警点、实时位置等少量关键点位。
---

# `effectScatter`

> ECharts（echarts）· 分类：图表类型：基础（`series.type`）
> 返回目录：[index.md](../index.md)

## 用途

`scatter` 的动效变体：点位外圈持续扩散涟漪，用注意力机制把读者视线引到少数关键点上。它不改变数据语义，只是强调手段，因此只适合几十个以内的重点点位，不适合承载全量数据。

## 何时使用 / 何时不用

- 用：实时监控大屏上标出当前告警设备、在线车辆等需要「一眼看到」的点位。
- 用：在普通 `scatter` 之上叠加一层 `effectScatter`，只放异常点，形成对比。
- 用：需要持续吸引注意的少量 POI（配合 `geo` 打点）。
- 不用：全量数据点（上千个）都加涟漪，CPU 占用与帧率都会明显恶化。
- 不用：静态报表打印场景，动效在截图与 PDF 中会丢失甚至出现残影。
- 不用：仅需区分颜色/大小，用 `scatter` + `visualMap` 即可。

## 关键配置 / API

| 配置项 / 方法        | 说明与取值                                  | 默认值或注意事项                       |
| -------------------- | ------------------------------------------- | -------------------------------------- |
| `effect.show`        | 是否开启涟漪                                | 默认 `true`                            |
| `effect.brushType`   | `'stroke'`（描边扩散）/`'fill'`（填充扩散） | 点位密时用 `'stroke'`，视觉更轻        |
| `effect.period`      | 一次扩散的秒数，建议 2~4                    | 太小会闪，太大失去「实时」感           |
| `effect.scale`       | 扩散最大倍数                                | 默认 `2.5`，超过 4 会与其他点位粘连    |
| `effect.trailLength` | 拖尾长度 0~1                                | `'fill'` 模式下才有明显效果            |
| `symbolSize`         | 点位直径，可回调映射                        | 涟漪以符号为基准扩散，符号太小则看不清 |
| `rippleEffect`       | 旧版配置项（v4 及以前）                     | 新版本用 `effect`，混写会被忽略        |
| `coordinateSystem`   | `'cartesian2d'`（默认）/`'geo'`/`'polar'`   | 用 `geo` 时必须同时注册 `GeoComponent` |

## 使用规范

1. 按需注册 `EffectScatterChart`，直角坐标补 `GridComponent`，地图打点补 `GeoComponent` 并先 `registerMap`。
2. 容器高度确定、`init` 前尺寸非 0；大屏里容器常由 flex 撑开，务必在 `init` 前确认 `clientHeight`。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；涟漪是定时动画，不 `dispose` 会持续占用 CPU。
4. 首次 `setOption` 后立即 `chart.on('finished')` 也不代表动画结束，涟漪是无限循环的，不要依赖动画完成回调做逻辑。
5. 数据高频刷新时只更新 `series.data`（merge），不要重建实例或整体 `notMerge`，否则涟漪会从头开始闪。
6. 坑：涟漪动画数量与点位数成正比，超过 100 个点应改为「普通散点 + 只对 Top N 告警点开涟漪」。
7. 坑：`effect.period` 与 `setOption` 刷新频率接近时，涟漪会不断被打断，看起来像卡顿；刷新间隔应远大于 `period`。
8. 坑：导出图片（`getDataURL`）时动画帧不确定，截到的是某一瞬间的涟漪，静态导出建议临时关掉 `effect.show`。

## 反例

```ts
// 错误：5000 个点全部开涟漪，风扇狂转
series: [{ type: 'effectScatter', effect: { period: 2 }, data: fiveThousandPoints }]
```

```ts
// 错误：只有 1 个点时符号太小，涟漪看不出
series: [{ type: 'effectScatter', symbolSize: 2, data: [[120, 30]] }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { EffectScatterChart, ScatterChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([EffectScatterChart, ScatterChart, GridComponent, TooltipComponent, CanvasRenderer])

const normal = Array.from({ length: 300 }, () => [Math.random() * 100, Math.random() * 100])
const alarms = [
  [32, 78],
  [66, 41],
] // 只给告警点加动效

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item' },
  grid: { left: 48, right: 24, top: 24, bottom: 40 },
  xAxis: { type: 'value', scale: true },
  yAxis: { type: 'value', scale: true },
  series: [
    { type: 'scatter', symbolSize: 6, itemStyle: { opacity: 0.5 }, data: normal },
    {
      type: 'effectScatter',
      symbolSize: 12,
      z: 3,
      effect: { brushType: 'stroke', period: 3, scale: 2.2 }, // 强调少量点位
      data: alarms,
    },
  ],
}
```
