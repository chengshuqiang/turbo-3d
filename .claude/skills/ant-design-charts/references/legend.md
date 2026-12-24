---
skill: ant-design-charts
title: legend
category: G2 配置项：坐标轴、交互与外观
names: [legend, tooltip]
summary: 图例位置与提示框内容的统一配置，决定颜色如何被解释
---

# `legend` / `tooltip`

> 返回目录：[index.md](../index.md)

## 用途

`legend` 控制图例的位置、方向与形态，负责解释"颜色/形状代表什么"；`tooltip` 控制悬浮提示框的标题字段与条目内容，负责给出精确数值。两者都是可读性配置：图例缺失时颜色没有含义，tooltip 口径不一致时图上的读数无法核对。它们都由 `colorField` 等映射自动生成，一般只需调整位置与内容。

## 何时使用 / 何时不用

- 用：多系列图必须有图例，位置（上/右/下）要按卡片布局选。
- 用：tooltip 需要把原始字段名换成业务名（`amt` → "销售额（万元）"）。
- 用：需要指定 tooltip 标题字段，让读者知道当前悬停的是哪一天/哪个类目。
- 用：图例项过多时需要改成可滚动或分列。
- 不用：单系列图不需要图例，关闭它把空间留给绘图区。
- 不用：阶段名已直接标在图形上的漏斗图，图例是冗余信息。
- 不用：在 tooltip 里堆砌内部字段名（`is_deleted`、`ext_json`），那属于调试信息。

## 关键配置

| 配置项                         | 说明与取值                                 | 默认值或注意事项                 |
| ------------------------------ | ------------------------------------------ | -------------------------------- |
| `legend.position`              | `top` / `bottom` / `left` / `right`        | 同页多图应统一位置               |
| `legend.color` / `legend.size` | 按通道分别配置图例                         | 通道名随版本不同，以安装版本为准 |
| `legend: false`                | 关闭图例                                   | 单系列或图上已直接标注时使用     |
| `tooltip.title`                | 作为提示框标题的字段                       | 2.x 常用 `title` 指定字段名      |
| `tooltip.items`                | 提示条目字段与名称映射                     | 用于把内部字段名换成业务文案     |
| `tooltip` 与 `interaction`     | 内容在 `tooltip`，交互开关在 `interaction` | 两处职责不同，不要混写           |

## 使用规范

1. 多系列图必须有图例；图例位置在同一页面内保持一致，避免视线来回跳。
2. 图例项超过 8 个时改为右侧竖排或可滚动，横排会被截断成"..."。
3. tooltip 里的名称与单位要和轴标题完全一致，禁止图上是"万元"、提示里是原始元。
4. `tooltip.title` 明确指向维度字段，避免悬停时标题显示一个无意义的数值。
5. 不要关闭 tooltip 却又把精确读数只放在图上标签，小尺寸容器下标签会被隐藏，读者拿不到值。
6. 1.x 常用 `legend.position` + `tooltip.formatter`，2.x 结构变化较大，迁移时按新写法重写。
7. 深色主题下检查图例文字与提示框背景的对比度，默认浅色样式在深底上不可读。

## 反例

错误：多系列图关闭图例，读者无法区分颜色。

```tsx
// 错误：三条线没有任何颜色说明
const config = { data, xField: 'date', yField: 'value', colorField: 'channel', legend: false }
```

错误：tooltip 直接暴露内部字段名。

```tsx
// 错误：字段名与业务语言不一致，读者看不懂
const config = {
  data,
  xField: 'dt',
  yField: 'amt',
  tooltip: { items: [{ channel: 'y', name: 'amt' }] },
}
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
      colorField: 'channel',
      legend: { position: 'top' },
      tooltip: {
        // 标题用维度字段，条目换成业务名
        title: 'month',
        items: [{ channel: 'y', name: '销售额' }],
      },
    }),
    [data],
  )

  return <Column {...config} />
}
```
