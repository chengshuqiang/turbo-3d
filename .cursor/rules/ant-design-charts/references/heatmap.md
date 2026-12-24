---
skill: ant-design-charts
title: Heatmap
category: 分布类图表
names: [Heatmap]
summary: 二维矩阵热力图，用颜色深浅表达两个维度交叉处的数值密度
---

# `Heatmap`

> 返回目录：[index.md](../index.md)

## 用途

（本页对应 `@ant-design/plots` 的矩阵热力图。）热力图把两个离散维度铺成网格，每个格子的颜色深浅表示第三个数值字段的大小，适合在有限的矩形里扫描"哪一片区域最密集"。典型数据是"时间 × 星期"、"指标 × 维度"这类交叉表，`xField` / `yField` 给两个维度，`colorField` 给数值。

## 何时使用 / 何时不用

- 用：两个维度交叉、需要快速发现热点区域（几点、星期几最忙）。
- 用：格子数量较多（几十到几百），用柱状图会挤成一排细线。
- 用：只需要看相对高低，不需要精确读数。
- 不用：需要精确比较数值，改用 `Column` 或表格。
- 不用：地理空间上的热力（经纬度密度），那是 `@ant-design/maps` 的 `Heatmap`，同名不同物。
- 不用：只有一个维度，用 `Bar` 更直接。

## 关键配置

| 配置项              | 说明与取值             | 默认值或注意事项                                        |
| ------------------- | ---------------------- | ------------------------------------------------------- |
| `xField` / `yField` | 两个离散维度字段       | 都是类目轴；连续值需先分箱（可用 `transform` 的 `bin`） |
| `colorField`        | 数值字段，映射颜色深浅 | 不写会退化成单色方块图                                  |
| `scale.color.range` | 色阶数组               | 必须显式给，默认色阶在深色主题下不可读                  |
| `axis`              | 两个维度的标签         | 2.x 统一轴配置；1.x 用 `xAxis` / `yAxis`                |
| `label`             | 格内数值文本           | 格子小于 24px 时不要显示，会糊成一片                    |

## 使用规范

1. 明确区分两个 `Heatmap`：本页来自 `@ant-design/plots`（矩阵），`@ant-design/maps` 的是经纬度热力，导入名相同但包不同，不要互相替换。
2. `scale.color.range` 必须显式给，且用单色系由浅到深；彩虹色阶会让读者误判大小顺序。
3. 连续数值维度先分箱，否则每个唯一值变成一个格子，网格会碎成噪点。
4. 缺失值要与 0 值区分：缺失用灰色或空白，0 用色阶最低档。
5. 格子尺寸小于 24px 时关闭 `label`，改由 tooltip 提供精确值。
6. 行列标签多时旋转或抽样显示，全量标签会互相压盖。
7. 大矩阵（上千格）注意渲染性能，必要时先聚合到较粗的粒度。

## 反例

错误：把 maps 的热力图配置搬过来，包与数据结构都不匹配。

```tsx
// 错误：经纬度数据不能喂给矩阵热力图
const config = { data: points, xField: 'lng', yField: 'lat', colorField: 'value' }
```

错误：用彩虹色阶表达单向量值，大小顺序不可读。

```tsx
// 错误：色相变化会让读者无法判断"谁更大"
const config = {
  data,
  xField: 'hour',
  yField: 'weekday',
  colorField: 'count',
  scale: { color: { range: ['#5B8FF9', '#F6BD16', '#E8684A'] } },
}
```

## 示例

```tsx
import { useMemo } from 'react'
import { Heatmap } from '@ant-design/plots'

export default ({ matrix }: { matrix: any[] }) => {
  const config = useMemo(
    () => ({
      data: matrix,
      xField: 'hour',
      yField: 'weekday',
      colorField: 'count',
      // 单色系由浅到深，顺序语义明确
      scale: { color: { range: ['#EEF3FF', '#5B8FF9', '#1D39C4'] } },
      // 格子小的时候关闭文本
      label: false,
      style: { stroke: '#fff', lineWidth: 1 },
      legend: { position: 'right' },
      autoFit: true,
    }),
    [matrix],
  )

  return (
    <div style={{ width: '100%', height: 360 }}>
      <Heatmap {...config} />
    </div>
  )
}
```
