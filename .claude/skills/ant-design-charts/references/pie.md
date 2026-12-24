---
skill: ant-design-charts
title: Pie
category: 占比类图表
names: [Pie]
summary: 饼图与环形图，展示整体构成，类别控制在 6 个以内
---

# `Pie`

> 返回目录：[index.md](../index.md)

## 用途

饼图用扇形角度表达各部分占整体的比例，`angleField` 给数值、`colorField` 给分类，`innerRadius` 大于 0 时变成环形图。它回答的是"整体切成几块、各占多少"。人眼对角度的分辨能力有限，所以它的适用前提很明确：类别少、只看大致构成、且各部分能加总到 100%。

## 何时使用 / 何时不用

- 用：类别 3~6 个，需要展示整体构成（渠道占比、机型分布）。
- 用：其中一块明显主导，需要一眼看出"大头在哪"。
- 用：环形图中心可以放总量文字，作为卡片头部的结论图表。
- 不用：类别超过 8 个，扇区角度难以分辨，改用 `Bar` / `Treemap`。
- 不用：需要精确比较相邻两块的大小，改用 `Bar`（长度比角度更易比较）。

## 关键配置

| 配置项              | 说明与取值               | 默认值或注意事项                                  |
| ------------------- | ------------------------ | ------------------------------------------------- |
| `angleField`        | 数值字段，决定扇形角度   | 组件会自动归一化为 100%，不需要预转百分比         |
| `colorField`        | 分类字段，决定扇区与图例 | 2.x 写法；1.x 用 `seriesField`                    |
| `innerRadius`       | 内半径（0~1 的比例）     | 大于 0 即环形图，环形中心可放总量                 |
| `radius`            | 外半径                   | 留出空间给外侧标签                                |
| `label`             | 标签文本与位置           | 长标签放外侧（`position: 'outside'`），别放扇区内 |
| `scale.color.range` | 固定色板                 | 长度与分类数匹配，保证筛选后颜色不漂移            |
| `legend`            | 图例位置                 | 分类多时放右侧竖排                                |

## 使用规范

1. 分类控制在 6 个以内，最多不超过 8 个；其余合并为"其他"，否则扇区挤成细线。
2. 不要自己把数值换算成百分比再传给 `angleField`，组件会归一化，手算会导致口径混乱。
3. 标签放外侧并保持简短（分类名 + 百分比），扇区内标签在小屏上会被裁掉。
4. 多个饼图对比时扇区顺序要一致（按同一分类顺序传数据），否则两块颜色对不上。
5. 禁止 3D、阴影、爆炸切片等装饰：它们会扭曲面积感知，让占比看起来不真实。
6. 占比合计不为 100% 时必须在图注或标题里说明原因（多选、重复计数）。
7. 1.x 用 `seriesField`；2.x 推荐 `colorField` + `scale.color`，一份配置只保留一种分组键。

## 反例

错误：12 个分类硬塞进饼图，扇区角度无法分辨。

```tsx
// 错误：应合并为"其他"或用 Bar
const config = { data: categories, angleField: 'value', colorField: 'name' }
```

错误：手算百分比后再取整，合计变成 99% 或 101%。

```tsx
// 错误：归一化交给组件，不要自己取整
const data = raw.map((d) => ({ ...d, value: Math.round((d.value / total) * 100) }))
```

## 示例

```tsx
import { useMemo } from 'react'
import { Pie } from '@ant-design/plots'

export default ({ data }: { data: any[] }) => {
  const config = useMemo(
    () => ({
      data,
      angleField: 'value',
      colorField: 'channel',
      // 环形图，中心留白可放总量
      innerRadius: 0.6,
      radius: 0.9,
      label: { text: 'channel', position: 'outside' },
      scale: { color: { range: ['#5B8FF9', '#5AD8A6', '#F6BD16', '#E8684A'] } },
      legend: { position: 'right' },
      autoFit: true,
    }),
    [data],
  )

  return (
    <div style={{ width: '100%', height: 320 }}>
      <Pie {...config} />
    </div>
  )
}
```
