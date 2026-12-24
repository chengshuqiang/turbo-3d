---
skill: ant-design-charts
title: Heatmap
category: 地图（@ant-design/maps）
names: [Heatmap]
summary: 经纬度热力地图，用颜色密度表达点位聚集程度，需要坐标明细
---

# `Heatmap`

> 返回目录：[index.md](../index.md)

## 用途

（本页对应 `@ant-design/maps` 的热力地图。）组件在地图底图上按经纬度把大量点位渲染成热力密度层，颜色越亮表示该区域点位越密集。它与矩阵热力图同名但完全无关：这里需要的是带经纬度的明细数据，输出的是空间聚集，而不是二维交叉表。

## 何时使用 / 何时不用

- 用：需要看人群/订单/设备在地理空间上的聚集与稀疏。
- 用：点位量大（数千到十万），逐点气泡已无法阅读。
- 用：关注"哪里热"，不关注单个点的精确值。
- 不用：需要精确数值对比，用 `Bar` 或表格。
- 不用：只需要看少数几个点的位置，改用 `BubbleMap`。
- 不用：需要行政区划填色，改用 `ChoroplethMap`。

## 关键配置

| 配置项                  | 说明与取值             | 默认值或注意事项                                 |
| ----------------------- | ---------------------- | ------------------------------------------------ |
| `data`                  | 带经纬度的明细数组     | 需要 `lng` / `lat` 或等价字段                    |
| `xField` / `yField`     | 经度 / 纬度字段名      | 顺序写反会导致整体偏移                           |
| `colorField` / 权重字段 | 参与密度计算的字段     | 不传则每个点权重相同                             |
| 半径与模糊              | 热力半径、边缘模糊参数 | 半径过大会糊成一片，过小则像散点，以安装版本为准 |
| `scale.color.range`     | 热力色阶               | 建议用单色系或经典热力渐变，并给图例             |
| `autoFit`               | 容器自适应             | 容器必须有确定宽高                               |

## 使用规范

1. 与 plots 的矩阵 `Heatmap` 是同名不同物，导入来源不同，不要互相替换（会得到空白或报错）。
2. 经纬度范围先校验（经度 -180~180、纬度 -90~90），越界点会让热力中心错位。
3. 点位过密时不要靠调大半径来"变好看"，那会掩盖真实分布，应先做网格聚合。
4. 热力半径要配合地图缩放级别：放大后半径显得过大，需要按 zoom 调整。
5. 色阶必须给图例并说明是"密度"而不是绝对值，避免读者误读为某个城市的精确指标。
6. 移动端注意手势冲突：地图缩放与页面滚动容易打架，必要时锁定地图缩放。
7. 底图与热力图都是额外运行时依赖，需处理加载失败，SSR 下仅客户端渲染。

## 反例

错误：把经纬度数据喂给 plots 的矩阵热力图。

```tsx
// 错误：导入来源错了，字段语义也不匹配
import { Heatmap } from '@ant-design/plots'
const config = { data: points, xField: 'lng', yField: 'lat' }
```

错误：靠放大热力半径掩盖点位过密。

```tsx
// 错误：半径过大，整张图变成一团色斑，失去分布信息
const config = { data: points, xField: 'lng', yField: 'lat', radius: 80 }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Heatmap } from '@ant-design/maps'

export default ({ tracks }: { tracks: any[] }) => {
  const config = useMemo(
    () => ({
      data: tracks,
      xField: 'lng',
      yField: 'lat',
      // 用订单量作为热力权重，缺省则等权
      colorField: 'orders',
      // 单色系热力，避免彩虹色阶误导
      scale: { color: { range: ['#E6F0FF', '#5B8FF9', '#B37FEB', '#F5222D'] } },
      legend: { position: 'bottom' },
      autoFit: true,
    }),
    [tracks],
  )

  return (
    <div style={{ width: '100%', height: 480 }}>
      <Heatmap {...config} />
    </div>
  )
}
```
