---
skill: ant-design-charts
title: axis
category: G2 配置项：坐标轴、交互与外观
names: [axis]
summary: 2.x 统一坐标轴配置，集中管理 x/y 轴标签、标题、网格与刻度
---

# `axis`

> 返回目录：[index.md](../index.md)

## 用途

`axis` 是 2.x（G2 5）设置坐标轴外观的配置入口，用 `{ x: {...}, y: {...} }` 分别控制横轴与纵轴：标签格式化、是否自动旋转、轴标题、网格线、刻度线。它在 config 里承担"可读性"职责——把字段名换成业务语言、把原始数字换成带单位的显示值。1.x 使用平级的 `xAxis` / `yAxis`。

## 何时使用 / 何时不用

- 用：轴标题需要补单位（"金额（万元）"），否则读者无法判断量级。
- 用：类目名长、标签拥挤时开 `labelAutoRotate` 或 `labelAutoHide`。
- 用：时间轴需要格式化（`2026-12-22` → `12/22`）。
- 用：需要弱化网格线让图形更突出（看板、深色主题）。
- 不用：Tiny 系列微型图，坐标轴应整体隐藏。
- 不用：数值轴已经由 `label` 完整标注且图很小，额外轴标题会挤占绘图区。
- 不用：想改数据口径时改 `data`，不要靠 `labelFormatter` 假装换口径。

## 关键配置

| 配置项                   | 说明与取值           | 默认值或注意事项                             |
| ------------------------ | -------------------- | -------------------------------------------- |
| `axis.x` / `axis.y`      | 2.x 的分轴配置对象   | 1.x 写 `xAxis` / `yAxis`，2.x 中无效         |
| `axis.*.title`           | 轴标题文案           | 建议带单位；不写时多数图默认不显示标题       |
| `axis.*.labelFormatter`  | 标签格式化函数或模板 | 只改显示，不改数据与 tooltip 原始值          |
| `axis.*.labelAutoRotate` | 标签自动旋转         | 类目多、标签长时开启，旋转过度会增高原图高度 |
| `axis.*.labelAutoHide`   | 标签自动隐藏重叠项   | 与旋转二选一，同时开会互相干扰               |
| `axis.*.grid`            | 网格线显隐与样式     | 数据墨水比优先，看板可关闭纵向网格           |
| `axis.*.line` / `tick`   | 轴线、刻度线样式     | 极简风格常直接隐藏轴线                       |

## 使用规范

1. 轴标题必须带单位，且与 tooltip、图例使用同一个单位口径。
2. 标签拥挤优先 `labelAutoRotate`，仍不够再 `labelAutoHide`，两个一起写会出现跳动的标签。
3. 2.x 只认 `axis`，1.x 只认 `xAxis` / `yAxis`；迁移时全局搜一遍旧键，漏改不会报错只是不生效。
4. `labelFormatter` 只做展示层转换（千分位、万元），不要在格式化里改变量级含义。
5. 数值轴默认从 0 开始；确实需要截断时在 `scale.y.domain` 里显式写，并在图表标题里说明。
6. 同页多图轴标题风格统一（位置、字号），否则视觉上像来自两个系统。
7. Tiny 图与缩略图必须隐藏坐标轴，避免 8px 字号挤成一团。

## 反例

错误：2.x 里写 1.x 的轴配置，标题与格式化全部丢失。

```tsx
// 错误：2.x 不识别 xAxis / yAxis
const config = {
  data,
  xField: 'date',
  yField: 'value',
  xAxis: { title: '日期' },
  yAxis: { title: '金额' },
}
```

错误：轴标题不带单位，读者无法判断量级。

```tsx
// 错误：金额可能是元、万元、亿元
const config = { data, xField: 'date', yField: 'value', axis: { y: { title: '金额' } } }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Column } from '@ant-design/plots'

export default ({ data }: { data: any[] }) => {
  const config = useMemo(
    () => ({
      data,
      xField: 'month',
      yField: 'amount',
      axis: {
        x: { labelAutoRotate: true, title: '月份' },
        y: {
          title: '金额（万元）',
          // 只影响显示，tooltip 仍为原始值
          labelFormatter: (v: number) => `${(v / 10000).toFixed(0)}`,
          grid: { lineDash: [4, 4] },
        },
      },
    }),
    [data],
  )

  return <Column {...config} />
}
```
