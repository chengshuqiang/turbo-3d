---
skill: ant-design-charts
title: PathMap
category: 地图（@ant-design/maps）
names: [PathMap]
summary: 轨迹地图，按点的先后顺序连线展示路线，数据必须按时间有序
---

# `PathMap`

> 返回目录：[index.md](../index.md)

## 用途

轨迹地图把一串带经纬度的点按顺序连成路径，画在地图底图上，用于展示车辆轨迹、物流路线、用户移动路径。它依赖点的顺序而不是点之间的距离，因此数据必须先按时间（或业务顺序）排好序。视觉上是一条带方向感的折线，可配合起点/终点标记。

## 何时使用 / 何时不用

- 用：单个对象在一段时间内的移动轨迹（一辆车、一个骑手）。
- 用：需要展示路线经过的区域与整体走向。
- 用：数据点数量在几百到几千，且已按时间排序。
- 不用：需要看多个对象的分布密度，改用 `Heatmap` 或 `BubbleMap`。
- 不用：需要看区域统计，改用 `ChoroplethMap`。
- 不用：只有起终点两个点，直接画两点连线或用 `BubbleMap` 标注。

## 关键配置

| 配置项              | 说明与取值             | 默认值或注意事项                       |
| ------------------- | ---------------------- | -------------------------------------- |
| `data`              | 有序的经纬度点数组     | 顺序即路径顺序，必须按时间排序         |
| `xField` / `yField` | 经度 / 纬度字段名      | 顺序写反会整体偏移                     |
| `colorField`        | 分组字段（如车辆 ID）  | 多条轨迹时按此字段拆分                 |
| 路径线样式          | 线宽、透明度、方向箭头 | 多轨迹叠加时降低透明度，以安装版本为准 |
| 起点/终点标记       | 首尾点样式             | 帮助读者判断方向                       |
| `autoFit`           | 容器自适应             | 容器需固定宽高                         |

## 使用规范

1. 传入前必须按时间升序排序；乱序会让轨迹来回跳跃，画出完全错误的路线。
2. 经纬度合法性先校验：缺失点或 `(0, 0)` 脏数据会造成一条横跨地图的直线。
3. 跨 ±180° 经度（跨日期变更线）的轨迹需要先分段，否则会出现绕地球一圈的假路径。
4. 多条轨迹叠加时按对象分组着色并降低透明度，超过 20 条轨迹建议改为热力密度。
5. 采样点过密（每秒一个点）时先抽稀（Douglas-Peucker 一类），否则渲染与拖拽都卡。
6. 起终点要单独标记，否则读者无法判断轨迹方向。
7. 地图容器高度 ≥ 400px，并在缩放时保持线宽可读，不要用极细线。

## 反例

错误：数据未按时间排序，轨迹来回交叉。

```tsx
// 错误：接口返回顺序不等于时间顺序
const config = { data: raw, xField: 'lng', yField: 'lat' }
```

## 示例

```tsx
import { useMemo } from 'react'
import { PathMap } from '@ant-design/maps'

export default ({ track }: { track: any[] }) => {
  const data = useMemo(
    () =>
      [...track]
        // 关键：按时间排序，过滤无效坐标
        .filter((p) => p.lng && p.lat)
        .sort((a, b) => a.ts - b.ts)
        .map((p) => ({ lng: p.lng, lat: p.lat, ts: p.ts })),
    [track],
  )

  const config = useMemo(
    () => ({
      data,
      xField: 'lng',
      yField: 'lat',
      // 轨迹线半透明，避免与底图路网冲突
      style: { lineWidth: 2, opacity: 0.8 },
      autoFit: true,
    }),
    [data],
  )

  return (
    <div style={{ width: '100%', height: 520 }}>
      <PathMap {...config} />
    </div>
  )
}
```
