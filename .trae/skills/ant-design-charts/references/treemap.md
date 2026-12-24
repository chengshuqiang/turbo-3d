---
skill: ant-design-charts
title: Treemap
category: 占比类图表
names: [Treemap]
summary: 矩形树图，用面积表达占比并支持层级，适合类目多且带层级的数据
---

# `Treemap`

> 返回目录：[index.md](../index.md)

## 用途

矩形树图把整体面积切成矩形块，块的面积对应数值占比，支持按层级嵌套（父块内再切子块）。相比饼图，它能在同样的画布内塞下更多类目，并且矩形面积比扇形角度更容易比较。适合类目较多（10~50 个）或有两层结构的占比分析。

## 何时使用 / 何时不用

- 用：类目较多（超过 8 个）且需要看各自的占比。
- 用：两层结构（品类 → 子品类）需要在同一张图里铺开。
- 用：希望空间利用率高，不留大片空白（相比饼图）。
- 不用：需要精确比较数值，改用 `Column` / `Bar`（面积感知仍不够精确）。
- 不用：只有 3~6 个类目，`Pie` 更符合读者习惯。
- 不用：需要看趋势或流向，改用 `Line` / `Sankey`。

## 关键配置

| 配置项                | 说明与取值              | 默认值或注意事项                      |
| --------------------- | ----------------------- | ------------------------------------- |
| `data`                | 层级数据（含 children） | 也支持扁平数据 + 层级字段，视版本而定 |
| `colorField`          | 2.x 着色字段            | 1.x 用 `seriesField`，不要混写        |
| `value` / `sizeField` | 面积映射的数值字段      | 父级值应等于子级之和                  |
| `label`               | 块内标签与显隐          | 小块会自动隐藏，需要 tooltip 兜底     |
| `scale.color.range`   | 固定色板                | 按一级分类给色，子级用同色系深浅      |
| `tooltip`             | 精确数值                | 面积只做相对比较，读数交给提示框      |

## 使用规范

1. 叶子节点超过 30 个时合并尾部为"其他"，小块过多会让整图变成噪点。
2. 父级值必须等于子级之和，否则块面积与占比不一致，视觉上出现错位。
3. 配色按一级分类分色系，子级用同色系深浅，避免颜色与层级两套语义冲突。
4. 块内标签只显示能放下的部分，长文本截断，完整名称交给 tooltip。
5. 需要精确比较时配一个并排的表格或 `Bar`，不要指望读者从面积里读出让 1% 的差异。
6. 2.x 写 `colorField`，1.x 写 `seriesField`；混写会得到单色块。
7. 容器尽量接近正方形或 4:3，极端长宽比会让小块变得细长、不可点击。

## 反例

错误：叶子节点上百个，全图变成碎块。

```tsx
// 错误：应先合并为"其他"
const data = { name: 'root', children: hundredSkus.map((s) => ({ name: s.name, value: s.amount })) }
```

错误：父级值与子级之和不一致，块面积错乱。

```tsx
// 错误：children 合计 120，父级写 100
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

## 示例

```tsx
import { useMemo } from 'react'
import { Treemap } from '@ant-design/plots'

export default ({ tree }: { tree: any[] }) => {
  const config = useMemo(
    () => ({
      data: tree,
      colorField: 'category',
      value: 'amount',
      // 小块标签自动隐藏，精确值交给 tooltip
      label: { text: 'name' },
      legend: { position: 'bottom' },
      autoFit: true,
    }),
    [tree],
  )

  return (
    <div style={{ width: '100%', height: 400 }}>
      <Treemap {...config} />
    </div>
  )
}
```
