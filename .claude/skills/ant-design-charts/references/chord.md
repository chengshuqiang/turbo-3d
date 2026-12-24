---
skill: ant-design-charts
title: Chord
category: 占比类图表
names: [Chord]
summary: 弦图，用环带与弦表达多对多流向强度，适合稠密的关系矩阵
---

# `Chord`

> 返回目录：[index.md](../index.md)

## 用途

弦图把来源和目标排在同一个圆周上，圆周上的弧长表示该实体的总量，内部连线（弦）的粗细表示两者之间的流量。它擅长表达多对多的矩阵型流向：迁移、调用、资金往来。数据是"来源 / 目标 / 数值"的三元组，或者可直接展开的矩阵。

## 何时使用 / 何时不用

- 用：多个实体之间双向互流，需要看"谁流向谁、量有多大"。
- 用：矩阵稠密（大部分格子都有值），弦图能把整体结构一次呈现。
- 用：实体数量在 5~15 个之间，弧长和弦宽都还能分辨。
- 不用：数据稀疏，大量格子为 0 时满屏空白弧段，改用 `Sankey`。
- 不用：只有单层级占比（一个整体切成几块），用 `Pie` 或 `Donut`。
- 不用：实体超过 20 个，弦会交织成网，改用 `Sankey` 或热力矩阵。

## 关键配置

| 配置项                        | 说明与取值                     | 默认值或注意事项                                                   |
| ----------------------------- | ------------------------------ | ------------------------------------------------------------------ |
| `data`                        | 来源 / 目标 / 数值的三元组数组 | 键名随版本不同，常见 `source` / `target` / `value`，以安装版本为准 |
| `colorField`                  | 2.x 分类着色字段               | 1.x 用 `seriesField`，不要混写                                     |
| `sourceField` / `targetField` | 来源与目标字段名               | 与 `data` 的 key 必须完全一致                                      |
| `weightField` / `valueField`  | 流量数值字段                   | 决定弦的粗细，也是排序依据                                         |
| `scale.color.range`           | 固定色板                       | 分类数与色板长度要匹配，否则重复取色                               |
| `legend`                      | 图例位置                       | 同页多图时图例位置要统一                                           |

## 使用规范

1. 先确认矩阵稠密度：非零格子占比低于 20% 就换 `Sankey`，否则大量空白弧段反而干扰阅读。
2. 实体数控制在 15 个以内，超过后先按流量合并小实体为"其他"。
3. 同一实体在来源和目标两侧必须使用同一个名称，名称不一致会被当成两个实体。
4. 弦宽即流量，必须保证所有流量值单位一致，禁止混入比率或平均值。
5. 颜色表达实体归属即可，不要再用颜色深浅表达流量，双通道会互相干扰。
6. 2.x 写 `colorField`，1.x 写 `seriesField`；升级时这类分组键是最高频的失效点。
7. 弦图对容器尺寸敏感，给足正方形空间（宽高接近），压扁后弦会互相缠绕。

## 反例

错误：稀疏矩阵用弦图，屏幕上一半是没有弦的空弧。

```tsx
// 错误：20 个实体、只有 3 条边
const config = { data: sparse, sourceField: 'from', targetField: 'to', valueField: 'v' }
```

错误：来源与目标命名不统一，同一实体被拆成两个。

```tsx
// 错误：'北京' 与 '北京市' 被当成不同实体
const data = [{ from: '北京', to: '北京市', v: 12 }]
```

## 示例

```tsx
import { useMemo } from 'react'
import { Chord } from '@ant-design/plots'

export default ({ flows }: { flows: any[] }) => {
  const config = useMemo(
    () => ({
      data: flows,
      sourceField: 'from',
      targetField: 'to',
      valueField: 'amount',
      // 固定色板，实体颜色在不同筛选下保持一致
      scale: { color: { range: ['#5B8FF9', '#5AD8A6', '#F6BD16', '#E8684A', '#6DC8EC'] } },
      legend: { position: 'right' },
      autoFit: true,
    }),
    [flows],
  )

  return (
    <div style={{ width: 480, height: 480 }}>
      <Chord {...config} />
    </div>
  )
}
```
