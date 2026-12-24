---
skill: ant-design-charts
title: CirclePacking
category: 占比类图表
names: [CirclePacking]
summary: 圆形打包图，用嵌套圆面积表达层级数据的占比与父子构成
---

# `CirclePacking`

> 返回目录：[index.md](../index.md)

## 用途

圆形打包图把层级数据画成一组互相嵌套的圆：父节点是包住子节点的大圆，叶子节点是内层小圆，圆的面积对应数值大小。它在有限的矩形画布内表达"两层到三层的占比构成"，视觉上比矩形树图更容易看出父子归属。

## 何时使用 / 何时不用

- 用：层级数据（品类 → 子品类 → 单品）需要同时看层级与占比。
- 用：叶子节点较多但只需读出"哪一块大"，不要求精确数值。
- 用：需要比 `Pie` 更强的层级表达，又不想用矩形的 `Treemap`。
- 不用：需要精确读数或并排比较具体数值，改用 `Column` / `Bar`。
- 不用：层级超过 3 层，内圈会小到看不见，读者无法交互。
- 不用：表达流向或转化关系，改用 `Sankey`。

## 关键配置

| 配置项                | 说明与取值                         | 默认值或注意事项                            |
| --------------------- | ---------------------------------- | ------------------------------------------- |
| `data`                | 层级数据，通常为嵌套 children 结构 | 也可用扁平数据 + 层级字段，视版本而定       |
| `colorField`          | 2.x 着色字段                       | 1.x 用 `seriesField`，不要混写              |
| `value` / `sizeField` | 面积映射的数值字段                 | 面积感知非线性，差异小于 20% 时读者分辨不出 |
| `label`               | 标签文本与显隐                     | 小圆内标签会被隐藏，需要外部 tooltip 兜底   |
| `scale.color.range`   | 固定色板                           | 同层级同色系，跨层级用深浅区分              |
| `tooltip`             | 悬浮提示                           | 承载精确数值，弥补面积不可精确读数          |

## 使用规范

1. 层级控制在 3 层内，第 4 层起圆面积过小，标签与点击都无法使用。
2. 面积不可精确比较：相差不到 20% 的叶子要给 tooltip 数值，不要指望读者从圆看差异。
3. 配色按顶层分组给色系，子层用同一色系的深浅，避免颜色与层级两套语义打架。
4. 叶子节点超过 30 个时合并尾部为"其他"，否则大量小圆变成噪点。
5. 不要用它表达流向：圆之间没有方向与连接语义，流向要用 `Sankey`。
6. 2.x 写 `colorField`，1.x 写 `seriesField`；新旧配置混写会得到单色图。
7. 容器尽可能接近正方形，长宽比过大时布局会留下大片空白。

## 反例

错误：四层嵌套，最内层圆只有几个像素。

```tsx
// 错误：层级过深，无法阅读也无法点击
const data = [
  {
    name: 'A',
    children: [{ name: 'B', children: [{ name: 'C', children: [{ name: 'D', value: 1 }] }] }],
  },
]
```

错误：用圆面积做精确占比结论。

```tsx
// 错误：44% 与 46% 的面积差异肉眼不可辨，却用来下结论
const config = { data, colorField: 'type', value: 'amount' }
```

## 示例

```tsx
import { useMemo } from 'react'
import { CirclePacking } from '@ant-design/plots'

export default ({ tree }: { tree: any[] }) => {
  const config = useMemo(
    () => ({
      data: tree,
      colorField: 'category',
      value: 'amount',
      // 小圆内标签自动隐藏，精确值交给 tooltip
      label: { text: 'name', position: 'inside' },
      legend: { position: 'bottom' },
      autoFit: true,
    }),
    [tree],
  )

  return (
    <div style={{ width: 520, height: 520 }}>
      <CirclePacking {...config} />
    </div>
  )
}
```
