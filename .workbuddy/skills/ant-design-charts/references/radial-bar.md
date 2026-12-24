---
skill: ant-design-charts
title: RadialBar
category: 对比类图表
names: [RadialBar]
summary: 玉玦图，用同心圆弧长度对比类目大小，兼具排名与占比语义
---

# `RadialBar`

> 返回目录：[index.md](../index.md)

## 用途

玉玦图（Radial Bar）把柱状图弯成同心圆弧：每个类目一段弧，弧长表示数值大小，通常按大小排序后从内到外排布。它同时带有"排名"和"占整体比例"的暗示，视觉上比普通条形图更紧凑，适合放在卡片或仪表盘角落做紧凑排名。

## 何时使用 / 何时不用

- 用：类目数量 5~10 个的紧凑排名展示。
- 用：需要一屏内既看排名又看相对比例。
- 用：设计稿强调圆形/环形视觉语言的仪表盘。
- 不用：类目超过 10 个，弧段太细无法比较，改用 `Bar`。
- 不用：需要精确比较相邻两项，弧长比条长更难分辨。
- 不用：表达时间趋势，环形没有"连续"的时间轴语义。

## 关键配置

| 配置项                     | 说明与取值       | 默认值或注意事项                         |
| -------------------------- | ---------------- | ---------------------------------------- |
| `xField`                   | 类目字段         | 顺序由数据决定，建议先按数值排序         |
| `yField`                   | 数值字段         | 弧长即该值，需统一值域                   |
| `colorField`               | 2.x 分类着色字段 | 1.x 用 `seriesField`，不要混写           |
| `innerRadius` / `maxAngle` | 内半径与最大角度 | 内圈留空可放标题或总量                   |
| `scale.y.domain`           | 锁定值域         | 不锁定时不同筛选下弧长比例变化，排名失真 |
| `label`                    | 弧上文本         | 类目多时只显示 Top 3 的标签              |

## 使用规范

1. 先在数据侧按数值降序排列，玉玦图的排名语义来自顺序，不来自角度大小。
2. 类目控制在 10 个以内；超过后每段弧不足 3°，肉眼无法比较。
3. 值域必须显式锁定，否则筛选后弧长比例整体缩放，读者会误判变化。
4. 内圈留白用于标题或总量文字，不要塞第二组数据，会导致双重环形难读。
5. 弧长与角度都不是精确读数工具，必须配 label 或 tooltip 给出数值。
6. 2.x 用 `colorField` + `scale.color`，1.x 用 `seriesField`；混写会得到单色圆环。
7. 容器接近正方形，宽扁容器会把圆弧压成椭圆，比例失真。

## 反例

错误：类目 20 多个，弧段细到看不清。

```tsx
// 错误：应改 Bar 或只保留 Top 10
const config = { data: allCategories, xField: 'name', yField: 'value' }
```

错误：不排序直接传入，读者按弧长顺序找不到名次。

```tsx
// 错误：顺序即排名语义，必须先排序
const config = { data: rawFromApi, xField: 'name', yField: 'value' }
```

## 示例

```tsx
import { useMemo } from 'react'
import { RadialBar } from '@ant-design/plots'

export default ({ data }: { data: any[] }) => {
  const config = useMemo(() => {
    // 先按数值降序，再取前 10，保证弧段可读
    const sorted = [...data].sort((a, b) => b.value - a.value).slice(0, 10)
    return {
      data: sorted,
      xField: 'name',
      yField: 'value',
      colorField: 'name',
      // 锁定值域，筛选后比例不漂移
      scale: { y: { domain: [0, 1000] } },
      innerRadius: 0.2,
      legend: false,
      autoFit: true,
    }
  }, [data])

  return (
    <div style={{ width: 400, height: 400 }}>
      <RadialBar {...config} />
    </div>
  )
}
```
