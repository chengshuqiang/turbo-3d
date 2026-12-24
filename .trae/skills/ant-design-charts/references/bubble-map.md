---
skill: ant-design-charts
title: BubbleMap
category: 地图（@ant-design/maps）
names: [BubbleMap]
summary: 经纬度点位图，气泡大小映射数量指标，用于地理分布对比
---

# `BubbleMap`

> 返回目录：[index.md](../index.md)

## 用途

`BubbleMap` 在底图上按经纬度投放气泡，气泡大小映射一个数值指标（订单量、用户数），颜色可再映射一个维度。它把"地理分布"和"量级差异"叠在一起，适合点位数量可控、需要看区域集中度的场景。数据必须是带经纬度字段的明细数组，地理底图不内置。

## 何时使用 / 何时不用

- 用：门店、网点、设备的分布与规模对比。
- 用：需要在地理位置上同时读出量级（气泡大小）与归属（颜色）。
- 用：点位数量在数百到数千，且允许先做聚合。
- 不用：只需要按省份排名，用 `Bar` 即可，不必引入底图。
- 不用：需要行政区划填色，改用 `ChoroplethMap`。
- 不用：经纬度点位超万且不做聚合，拖拽缩放会明显卡顿。

## 关键配置

| 配置项              | 说明与取值         | 默认值或注意事项                               |
| ------------------- | ------------------ | ---------------------------------------------- |
| `data`              | 带经纬度的明细数组 | 需要有 `lng` / `lat` 或等价字段                |
| `xField` / `yField` | 经度 / 纬度字段名  | 经纬度顺序写反在部分区域看起来正常，却整体偏移 |
| `sizeField`         | 气泡大小映射字段   | 必须配合 `size` 范围限制，否则极值遮挡         |
| `colorField`        | 颜色映射维度字段   | 分类数建议 ≤ 8，色板长度要与分类数匹配         |
| `size`              | 大小映射的像素范围 | 限制在合理区间（如 2~20），以安装版本为准      |
| `autoFit`           | 容器自适应         | 地图容器必须有确定宽高                         |

## 使用规范

1. 经纬度字段顺序（经度在前、纬度在后）与取值范围（经度 -180~180、纬度 -90~90）先做一次校验，反了会整体错位。
2. 气泡大小必须设上下限，否则单个巨值会把其余点位全部盖住甚至溢出屏幕。
3. 点位数上千先做网格聚合或服务端预聚合，否则缩放、拖拽掉帧严重。
4. 气泡透明度建议 0.6~0.8，重叠区域能看出密度，又不至于糊成一片。
5. 颜色分类不超过 8 类，超过改用大小单通道表达，或先做 TOP N 加"其他"。
6. 容器高度不低于 360px，给底图与图例留空间；弹窗内要给固定高度。
7. 底图与地理数据是额外网络请求，需要加载态与失败兜底，SSR 下仅客户端渲染。

## 反例

错误：`sizeField` 不设范围，一个极端值吃满全屏。

```tsx
// 错误：没有 size.range，气泡大小差异被极值拉爆
const config = { data: points, xField: 'lng', yField: 'lat', sizeField: 'orders' }
```

错误：经纬度写反，点位整体偏移到海里。

```tsx
// 错误：把纬度当经度传入
const config = {
  data: points.map((p) => ({ ...p, lng: p.lat, lat: p.lng })),
  xField: 'lng',
  yField: 'lat',
}
```

## 示例

```tsx
import { useMemo } from 'react'
import { BubbleMap } from '@ant-design/maps'

export default ({ stores }: { stores: any[] }) => {
  const config = useMemo(
    () => ({
      data: stores,
      xField: 'lng',
      yField: 'lat',
      sizeField: 'orders',
      colorField: 'region',
      // 限制气泡像素范围，保证可比性
      size: { range: [3, 18] },
      style: { fillOpacity: 0.7 },
      autoFit: true,
    }),
    [stores],
  )

  return (
    <div style={{ width: '100%', height: 480 }}>
      <BubbleMap {...config} />
    </div>
  )
}
```
