---
skill: ant-design-charts
title: Radar
category: 流程与指标类图表
names: [Radar]
summary: 雷达图，用多个轴展示同一对象的多维评分，维度建议 5 到 8 个
---

# `Radar`

> 返回目录：[index.md](../index.md)

## 用途

雷达图把多个维度均匀排布在一个圆周上，每个维度一根轴，同一对象在各轴上的取值连成多边形，面积与形状表达"能力轮廓"。它适合对比 2~3 个对象在多维指标上的相对强弱。前提是各维度已经归一化到可比区间（如都是 0~100 分），否则形状没有意义。

## 何时使用 / 何时不用

- 用：多维能力评估（产品在性能、易用、成本、生态等维度的对比）。
- 用：维度 5~8 个，且各维度已归一化到同一量纲。
- 用：需要"轮廓"式的整体印象，而不是单点精确值。
- 不用：维度量纲不同且未归一化（金额与百分比混在一张雷达图）。
- 不用：维度超过 10 个，轴挤在一起，多边形变成毛刺，改用 `Column` 或小多图。
- 不用：需要精确比较数值大小，改用分组 `Column`。

## 关键配置

| 配置项           | 说明与取值       | 默认值或注意事项                                                          |
| ---------------- | ---------------- | ------------------------------------------------------------------------- |
| `xField`         | 维度字段         | 维度顺序即圆周上的排列顺序，建议按业务逻辑固定                            |
| `yField`         | 数值字段         | 需要已归一化，或通过 `scale.y.domain` 统一值域                            |
| `colorField`     | 2.x 对比对象字段 | 1.x 用 `seriesField`，2.x 推荐 `colorField`，旧键兼容性以安装版本文档为准 |
| `scale.y.domain` | 统一值域         | 不统一时不同对象的面积不可比                                              |
| `area` / `style` | 是否填充与透明度 | 多对象时降低填充透明度，否则互相遮挡                                      |
| `axis`           | 轴标签与网格     | 标签过长会互相压盖，需要缩短                                              |

## 使用规范

1. 先归一化：所有维度必须落到同一区间（0~100 或 0~1），否则多边形形状被最大量纲主导。
2. 维度数控制在 5~8 个，少于 5 个用 `Column` 更直观，多于 10 个轴标签会重叠。
3. 对比对象不超过 3 个；超过后填充区域互相遮挡，改为两两对比或小多图。
4. 填充透明度控制在 0.2~0.4，只描边不填充也可以，看对象数量决定。
5. `scale.y.domain` 必须显式统一，避免不同对象各自缩放导致"看起来都很强"。
6. 维度顺序固定且标注清楚，改变顺序会改变形状，读者会误以为能力变了。
7. 2.x 用 `colorField`，1.x 用 `seriesField`；升级时这类分组键是最常见的失效点。

## 反例

错误：维度未归一化，金额维度把其他维度压成一条边。

```tsx
// 错误：金额（万元）与百分比混在同一张雷达图
const config = { data, xField: 'dimension', yField: 'value', colorField: 'product' }
```

错误：6 个对象叠在一起，谁也看不清。

```tsx
// 错误：填充区域互相遮挡
const config = { data, xField: 'dimension', yField: 'score', colorField: 'team' }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Radar } from '@ant-design/plots'

export default ({ scores }: { scores: any[] }) => {
  const config = useMemo(
    () => ({
      data: scores,
      xField: 'dimension',
      yField: 'score',
      colorField: 'product',
      // 统一值域，保证两个对象的面积可比
      scale: { y: { domain: [0, 100] } },
      // 低透明度填充，避免互相遮挡
      area: { style: { fillOpacity: 0.25 } },
      axis: { x: { title: false }, y: { title: false } },
      autoFit: true,
    }),
    [scores],
  )

  return (
    <div style={{ width: 400, height: 400 }}>
      <Radar {...config} />
    </div>
  )
}
```
