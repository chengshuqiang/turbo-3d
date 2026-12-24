---
skill: ant-design-charts
title: shapeField
category: G2 配置项：数据与图形映射
names: [shapeField, sizeField]
summary: 把字段映射到形状与大小通道，用于散点与气泡区分类目和量级
---

# `shapeField` / `sizeField`

> 返回目录：[index.md](../index.md)

## 用途

`shapeField` 把字段映射到图形形状（圆、方、三角），`sizeField` 把字段映射到图形大小。两者都是散点、气泡类图表的辅助通道，用来在位置之外再携带一到两个维度：形状区分类目归属，大小表达量级。它们在 config 里属于"补充编码"，不能替代 x/y 的主编码。

## 何时使用 / 何时不用

- 用：散点图里除了颜色还要区分第三类信息（如"是否新客"用形状表示）。
- 用：气泡图用大小表达量级（订单量、用户数）。
- 用：大小需要连续表达，形状需要离散表达，两者分工明确。
- 不用：同一维度既用 `colorField` 又用 `shapeField`，图例重复且信息冗余。
- 不用：柱状/折线图里用 `shapeField` 区分系列，直接用颜色更易懂。
- 不用：用大小表达数值时未设上下限，读者无法换算面积对应的量级。

## 关键配置

| 配置项        | 说明与取值                   | 默认值或注意事项                            |
| ------------- | ---------------------------- | ------------------------------------------- |
| `shapeField`  | 映射形状的字段（应离散）     | 形状种类建议 ≤ 5，超过后无法分辨            |
| `sizeField`   | 映射大小的字段（连续）       | 必须配 `size.range` 限制像素范围            |
| `size.range`  | 大小像素范围，如 `[2, 20]`   | 面积感知非线性，差异小时不可辨              |
| `scale.shape` | 形状取值映射                 | 可指定具体形状，如圆形/方形，以安装版本为准 |
| `legend`      | 形状/大小图例                | 两个通道同时用会给两个图例，注意页面空间    |
| 1.x 对应写法  | `shape`、`size` 直接写字段名 | 2.x 用 `*Field` 结尾的键，旧键不生效        |

## 使用规范

1. 形状种类控制在 5 个以内，超过后形状差异肉眼难辨，改用颜色。
2. 大小必须设 `range` 上下限，否则极值点会盖住整片画布，也失去可比性。
3. 不要用两个通道表达同一维度：`colorField` 与 `shapeField` 指向同一字段时，图例会重复。
4. 大小映射的是数值，读者应该能通过图例换算出大致量级，建议配 tooltip 给精确值。
5. 形状与颜色都用于分类时，优先保留颜色（人眼对颜色最敏感），形状作为辅助。
6. 2.x 用 `shapeField` / `sizeField`，1.x 直接在 `shape` / `size` 写字段名，升级时逐项改。

## 反例

错误：同一维度同时映射颜色和形状，图例重复。

```tsx
// 错误：channel 既上色又改形状，信息冗余
const config = {
  data,
  xField: 'price',
  yField: 'sales',
  colorField: 'channel',
  shapeField: 'channel',
}
```

错误：大小不设范围，一个极值点吃掉整个画布。

```tsx
// 错误：没有 size.range
const config = { data, xField: 'price', yField: 'sales', sizeField: 'orders' }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Scatter } from '@ant-design/plots'

export default ({ points }: { points: any[] }) => {
  const config = useMemo(
    () => ({
      data: points,
      xField: 'price',
      yField: 'conversion',
      // 颜色表达类目，形状表达是否新客（两个不同维度）
      colorField: 'category',
      shapeField: 'isNewCustomer',
      // 大小表达订单量，必须限制像素范围
      sizeField: 'orders',
      size: { range: [3, 18] },
      legend: { position: 'top' },
      autoFit: true,
    }),
    [points],
  )

  return (
    <div style={{ width: '100%', height: 360 }}>
      <Scatter {...config} />
    </div>
  )
}
```
