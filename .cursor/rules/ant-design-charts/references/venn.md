---
skill: ant-design-charts
title: Venn
category: 占比类图表
names: [Venn]
summary: 韦恩图，展示 2 到 3 个集合之间的交集与并集大小关系
---

# `Venn`

> 返回目录：[index.md](../index.md)

## 用途

韦恩图用相互重叠的圆表示集合关系：圆面积表示集合大小，重叠区域表示交集。它适合回答"两类用户有多少重叠""三个标签体系的重合度"。数据是若干集合的定义与交集数值，通常只有 2~3 个集合才能保持可读。

## 何时使用 / 何时不用

- 用：两个或三个集合的交集/并集对比（新老客重叠、多渠道触达重合）。
- 用：需要直观呈现"重合度"这一概念，文字描述太抽象。
- 用：交集数值来自真实统计（用户 ID 去重后计算）。
- 不用：集合超过 3 个，区域数量爆炸且无法阅读。
- 不用：只关心各集合大小而无交集，用 `Bar`。

## 关键配置

| 配置项              | 说明与取值       | 默认值或注意事项                         |
| ------------------- | ---------------- | ---------------------------------------- |
| `data`              | 集合与交集的数值 | 交集值必须来自真实去重统计               |
| `sets` / 集合字段   | 各集合标识       | 2~3 个集合是合理上限                     |
| `colorField`        | 2.x 集合着色字段 | 1.x 用 `seriesField`，不要混写           |
| `label`             | 区域数值文本     | 交集区域小的时候标签会重叠，需要外置说明 |
| `scale.color.range` | 集合色板与透明度 | 需要半透明填充，重叠区才能显色           |

## 使用规范

1. 集合数不超过 3 个：4 个以上区域数量达 15 个，没有可读性。
2. 交集数值必须来自真实统计（按用户 ID 去重），不能用估算或示意图代替。
3. 圆面积表达集合大小，读者会默认面积成比例，因此必须用真实数值驱动半径。
4. 填充必须半透明，否则重叠区域被上层圆完全遮挡。
5. 交集数值要单独标注或放在图注里，小区域内的标签往往放不下。
6. 集合命名与业务口径一致（"30 天活跃"而不是"活跃"），否则交集含义会变。
7. 2.x 用 `colorField`，1.x 用 `seriesField`；升级时这类键是高频失效点。

## 反例

错误：四个集合塞进一张韦恩图，区域无法辨认。

```tsx
// 错误：集合数超过 3，交叉区域数量爆炸
const config = { data: fourSets, colorField: 'set' }
```

错误：交集数值是估的，图上却当成统计结论。

```tsx
// 错误：交集必须真实去重统计
const data = { sets: ['A', 'B'], intersection: 3000 } // 3000 是拍的
```

## 示例

```tsx
import { useMemo } from 'react'
import { Venn } from '@ant-design/plots'

export default ({ sets, intersection }: { sets: any[]; intersection: number }) => {
  const config = useMemo(
    () => ({
      // 仅两个集合：A、B 与交集，数值全部来自真实去重统计
      data: [
        { set: '30 天活跃', value: sets[0].value },
        { set: '已下单', value: sets[1].value },
        { set: '两者交集', value: intersection },
      ],
      colorField: 'set',
      // 半透明填充，交集区域才能看出叠加色
      style: { fillOpacity: 0.5 },
      label: { text: 'value' },
      legend: { position: 'bottom' },
      autoFit: true,
    }),
    [sets, intersection],
  )

  return (
    <div style={{ width: 380, height: 320 }}>
      <Venn {...config} />
    </div>
  )
}
```
