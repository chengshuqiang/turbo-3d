---
skill: ant-design-charts
title: interaction
category: G2 配置项：坐标轴、交互与外观
names: [interaction]
summary: 声明式开启提示、框选高亮、缩放平移等交互，替代手写事件监听
---

# `interaction`

> 返回目录：[index.md](../index.md)

## 用途

`interaction` 是 2.x（G2 5）声明交互的配置入口，用对象或数组开启内置交互：`tooltip`（提示框）、`brushXHighlight` / `brushYHighlight`（框选高亮）、`elementHighlight`（悬浮高亮同组元素）、缩放平移等。它把过去需要手写事件监听的交互变成配置，同时也决定了大图上的性能开销。

## 何时使用 / 何时不用

- 用：多系列折线/柱状需要悬浮高亮同组元素，帮助读同一时刻的对比。
- 用：时间跨度长，需要框选放大某段区间。
- 用：需要自定义提示框行为（是否显示十字准星、是否合并同 x 的点）。
- 不用：表格里的 Tiny 图，交互在小尺寸下无法使用，反而增加实例开销。
- 不用：移动端场景开启只在鼠标上生效的框选交互，手指无法完成操作。
- 不用：数据量极大且用户只是"看一眼"的看板，交互会显著拖慢首屏。

## 关键配置

| 配置项                         | 说明与取值                                | 默认值或注意事项                               |
| ------------------------------ | ----------------------------------------- | ---------------------------------------------- |
| `interaction.tooltip`          | 提示框交互配置，如 `{ crosshairs: true }` | 十字准星适合折线，柱状图通常不需要             |
| `interaction.brushXHighlight`  | 横向框选并高亮                            | 只在鼠标设备可用，移动端不要开                 |
| `interaction.elementHighlight` | 悬浮高亮同类元素                          | 多系列图默认值得开启                           |
| `interaction` 为数组           | 多项交互同时开启                          | 顺序会影响事件优先级                           |
| `tooltip` 顶层配置             | 提示框内容与样式                          | 内容配置在 `tooltip`，交互开关在 `interaction` |
| 1.x 对应项                     | `interactions: [{ type: '...' }]`         | 2.x 的键名与结构不同，不要照搬                 |

## 使用规范

1. 交互开关在 `interaction`，内容与样式在 `tooltip`，两者职责不同，不要混着写。
2. 移动端只保留 `tooltip` 的点击触发，`brushXHighlight` 这类鼠标交互不要开，否则手势被截获。
3. 同一图表最多开 2~3 个交互，叠太多会出现事件互相抢的情况（例如拖动与框选）。
4. 大数据图（上万点）关闭框选与元素高亮，只保留必要 tooltip，否则交互响应明显延迟。
5. 交互与 `animate` 不要同时全开：数据更新时动画 + 高亮重绘会叠加卡顿。
6. 1.x 用 `interactions` 数组（`type` 写法），2.x 用 `interaction` 对象，迁移时逐项对照重写。
7. 自定义 tooltip 内容时保持与图表轴单位一致，不要在交互层引入第二套口径。

## 反例

错误：2.x 里写 1.x 的 `interactions` 数组，交互全部失效。

```tsx
// 错误：1.x 写法
const config = { data, xField: 'date', yField: 'value', interactions: [{ type: 'tooltip' }] }
```

错误：移动端页面开了只能鼠标用的框选，页面无法正常滑动。

```tsx
// 错误：触摸设备上框选会拦截手势
const config = { data, xField: 'date', yField: 'value', interaction: { brushXHighlight: true } }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Line } from '@ant-design/plots'

export default ({ data, isMobile }: { data: any[]; isMobile: boolean }) => {
  const config = useMemo(
    () => ({
      data,
      xField: 'date',
      yField: 'value',
      colorField: 'channel',
      interaction: {
        // 折线图开十字准星便于对齐同一时间点
        tooltip: { crosshairs: true },
        // 鼠标端才开启高亮与框选
        elementHighlight: !isMobile,
        brushXHighlight: !isMobile,
      },
    }),
    [data, isMobile],
  )

  return <Line {...config} />
}
```
