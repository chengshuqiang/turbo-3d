---
skill: ant-design-charts
title: Sunburst
category: 占比类图表
names: [Sunburst]
summary: 旭日图，用多层同心环表达层级占比，支持逐层下钻查看
---

# `Sunburst`

> 返回目录：[index.md](../index.md)

## 用途

旭日图把层级数据画成多层同心圆环：内环是父级，外环是子级，每段弧长对应该层级的占比，圆心向外即层级向下。它在同一张图里同时呈现"总构成"与"每层内部的构成"，适合两到三层的分类占比，例如品类 → 子品类 → 单品。

## 何时使用 / 何时不用

- 用：层级 2~3 层，需要同时看父级占比与子级拆分。
- 用：类目较多但层级清晰，希望在有限画布内全部铺开。
- 用：需要点击下钻的交互式探索（放大某一段再看它的子级）。
- 不用：只需要一层的整体构成，用 `Pie` 或 `Treemap` 更简洁。
- 不用：层级超过 4 层，外环弧段宽度不足 6px，无法阅读。
- 不用：表达流向或转化，改用 `Sankey`。

## 关键配置

| 配置项                | 说明与取值              | 默认值或注意事项                           |
| --------------------- | ----------------------- | ------------------------------------------ |
| `data`                | 层级数据（含 children） | 层级深度决定环数，超过 4 层不可读          |
| `colorField`          | 2.x 着色字段            | 1.x 用 `seriesField`，不要混写             |
| `value` / `sizeField` | 弧长映射的数值字段      | 父级值应等于子级之和，不一致会画出畸形弧段 |
| `innerRadius`         | 内半径（0 时为实心饼）  | 大于 0 才能放中心标题/总量                 |
| `label`               | 弧上标签与显隐          | 外环标签会自动隐藏，需要 tooltip 兜底      |
| `interaction`         | 下钻、高亮交互          | 下钻需要在业务侧维护当前层级状态           |

## 使用规范

1. 层级控制在 3 层内，第 4 层起弧宽不足，标签与点击都失效。
2. 父级数值必须等于子级之和，否则环段宽度与占比不一致，视觉上出现裂缝。
3. 叶子节点控制在 30 个以内，超出的尾部合并为"其他"。
4. 配色按一级分类分色系，子级用同色系深浅，避免颜色与层级两套语义冲突。
5. 弧长不可精确读数，关键数值靠 tooltip 与标签给出。
6. 需要下钻时在业务侧维护"当前路径"状态，图表重建后回到根节点，不要依赖组件内部状态。
7. 容器接近正方形，宽扁容器会把圆环压成椭圆，弧宽失真。

## 反例

错误：父级值与子级之和不一致，环段宽度错乱。

```tsx
// 错误：children 加起来 120，父级却写 100
const data = [
  {
    name: 'A',
    value: 100,
    children: [
      { name: 'a1', value: 70 },
      { name: 'a2', value: 50 },
    ],
  },
]
```

错误：四层嵌套，外环只剩像素级弧段。

```tsx
// 错误：层级过深
const data = [
  {
    name: 'L1',
    children: [{ name: 'L2', children: [{ name: 'L3', children: [{ name: 'L4', value: 1 }] }] }],
  },
]
```

## 示例

```tsx
import { useMemo } from 'react'
import { Sunburst } from '@ant-design/plots'

export default ({ tree }: { tree: any[] }) => {
  const config = useMemo(
    () => ({
      data: tree,
      colorField: 'category',
      value: 'amount',
      // 内圈留空放总量，外环显示子级
      innerRadius: 0.2,
      label: { text: 'name' },
      legend: { position: 'bottom' },
      autoFit: true,
    }),
    [tree],
  )

  return (
    <div style={{ width: 520, height: 520 }}>
      <Sunburst {...config} />
    </div>
  )
}
```
