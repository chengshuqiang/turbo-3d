---
skill: ant-design-charts
title: @ant-design/maps
category: 包选择
names: [@ant-design/maps]
summary: 地理分布、轨迹与区域热力专用包，需要行政区划或经纬度数据支撑
---

# `@ant-design/maps`

> 返回目录：[index.md](../index.md)

## 用途

`@ant-design/maps` 基于 L7 封装地图类图表，提供 `ChoroplethMap`（行政区划分级）、`BubbleMap`（点位气泡）、`Heatmap`（经纬度热力）、`PathMap`（轨迹路线）等组件。它不内置地理数据：要么传带经纬度的明细数据，要么传 GeoJSON 并保证数据的区域字段与 GeoJSON 属性可 join。组件负责投影、缩放与图层绘制。

## 何时使用 / 何时不用

- 用：指标需要落到地理空间上才有意义（区域销售、门店分布、物流轨迹）。
- 用：需要底图、缩放、平移等地图交互，`@ant-design/plots` 无法提供。
- 用：经纬度明细 → 热力密度、点位气泡这类点位聚合展示。
- 不用：只是「按省份排个名」，用 `Bar` / `Column`，不需要底图。
- 不用：没有地理数据、也不想引入底图资源，纯色块矩阵用 plots 的 `Heatmap` 即可。
- 不用：只需要一个省的静态示意图，直接放设计导出的图片成本更低。

## 关键配置

| 配置项              | 说明与取值                 | 默认值或注意事项                                       |
| ------------------- | -------------------------- | ------------------------------------------------------ |
| `data`              | 明细数组或 GeoJSON 数据    | 地图不内置地理数据，需业务侧准备                       |
| `xField` / `yField` | 经度 / 纬度字段名          | `ChoroplethMap` 用区域字段 join，不读经纬度            |
| `colorField`        | 颜色映射字段               | 分级设色必须给 `scale.color.range` 或分段阈值          |
| `sizeField`         | 气泡/点位大小映射          | 仅 `BubbleMap` 等点位图使用                            |
| `source` / `joinBy` | GeoJSON 与业务数据的关联键 | 键名要与 GeoJSON `properties` 完全一致，以安装版本为准 |
| `autoFit`           | 容器自适应                 | 地图容器必须有明确宽高，缩小时标签会重叠               |

## 使用规范

1. 地理数据要单独准备并对齐：GeoJSON 的 `properties.name` 与业务字段（如 `province`）必须先做一次名称清洗（"北京" 与 "北京市" 是两个值）。
2. 区域字段 join 失败通常不报错，只得到空白或全灰地图，联调时先打印 join 命中率。
3. 点位数据量大（上万）先做网格聚合或服务端聚合，否则拖拽、缩放明显卡顿。
4. 气泡大小要设上限，避免个别极值把其他点全部盖住。
5. 地图容器高度建议 ≥ 360px；在弹窗、侧边抽屉里要给固定高度，`autoFit` 才能拿到尺寸。
6. 地图与 plots 的 `Heatmap` 同名不同物，不要在同一个模块里互相替换导入名。
7. 底图资源、GeoJSON 都是额外网络请求，需要处理加载失败与超时，并在 SSR 中仅客户端渲染。

## 反例

错误：区域名与 GeoJSON 属性不一致，得到空白地图。

```tsx
// 错误：数据写"北京"，GeoJSON 里是"北京市"，join 静默失败
const config = { data: [{ province: '北京', value: 120 }], colorField: 'value' }
```

错误：容器无高度，地图被压成 0。

```tsx
// 错误：地图需要确定的画布高度
<div>
  <BubbleMap {...config} autoFit />
</div>
```

## 示例

```tsx
import { useMemo } from 'react'
import { BubbleMap } from '@ant-design/maps'

export default ({ points }: { points: any[] }) => {
  const config = useMemo(
    () => ({
      data: points,
      // 经纬度字段必须在数据里真实存在
      xField: 'lng',
      yField: 'lat',
      sizeField: 'orders',
      colorField: 'city',
      // 限制气泡大小范围，避免极值遮挡
      size: { range: [2, 20] },
      autoFit: true,
    }),
    [points],
  )

  return (
    <div style={{ width: '100%', height: 480 }}>
      <BubbleMap {...config} />
    </div>
  )
}
```
