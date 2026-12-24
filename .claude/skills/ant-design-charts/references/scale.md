---
skill: ant-design-charts
title: scale
category: G2 配置项：数据与图形映射
names: [scale]
summary: 比例尺配置，锁定值域与固定色板，保证多图与筛选前后语义一致
---

# `scale`

> 返回目录：[index.md](../index.md)

## 用途

`scale` 控制字段到视觉通道的映射规则：`scale.y.domain` 锁定数值轴的值域，`scale.color.range` 固定色板，`scale.color.domain` 固定分类与颜色的对应关系，还可以设置对数轴、时间轴格式等。它在 config 里承担"语义稳定性"职责——同一份指标在多图、多筛选状态下，颜色与轴范围不漂移。

## 何时使用 / 何时不用

- 用：同页多图需要统一 y 轴范围，读者才能横向比较。
- 用：分类颜色必须固定（品牌色、状态色），筛选后不能变色。
- 用：长尾数据需要对数轴（`type: 'log'`）。
- 不用：单图单次渲染、数据不变化的静态图，默认比例尺已经够用。
- 不用：想通过改 `scale` 隐藏数据问题（如截断轴让波动看起来更平），这是误导而非配置。

## 关键配置

| 配置项               | 说明与取值                    | 默认值或注意事项                         |
| -------------------- | ----------------------------- | ---------------------------------------- |
| `scale.y.domain`     | 数值轴值域，如 `[0, 1000]`    | 不锁定时筛选后轴自动缩放，视觉波动被放大 |
| `scale.color.range`  | 色板数组                      | 长度要与分类数匹配，短了会循环取色       |
| `scale.color.domain` | 分类顺序，与 `range` 一一对应 | 保证"渠道 A 永远是蓝色"                  |
| `scale.y.type`       | 比例尺类型，如 `log`          | 对数轴要在轴标题里注明，否则读者误读     |
| 1.x 对应写法         | `yAxis.min/max`、`color` 配置 | 2.x 统一用 `scale`，旧键不生效           |

## 使用规范

1. 多图联动（同一指标不同维度）必须锁 `scale.y.domain`，否则视觉上无法比较。
2. 颜色语义固定：`scale.color.domain` 与 `range` 成对配置，避免筛选后同一分类换色。
3. 对数轴必须写进轴标题（"（对数轴）"），并且不要用在对数下无意义的 0 值数据上。
4. 显式 `domain` 还能补齐缺失分类，保证图例始终显示全部分类。
5. 不要在 `scale` 里做数据换算（如把元换算成万元），换算应在 `data` 侧完成一次。
6. 2.x 写 `scale`，1.x 写 `yAxis.min/max`，迁移时逐项对照，漏改不会报错只是不生效。
7. 色板要与主题配套：深色主题下默认浅色板对比不足，需同步替换。

## 反例

错误：多图不锁值域，同一指标在两图里高度完全不同。

```tsx
// 错误：左图最高 200、右图最高 2000，视觉上一样高
const configA = { data: a, xField: 'date', yField: 'value' }
const configB = { data: b, xField: 'date', yField: 'value' }
```

错误：只给 `range` 不给 `domain`，筛选后颜色错位。

```tsx
// 错误：分类与颜色的对应关系不稳定
const config = { data, colorField: 'channel', scale: { color: { range: ['#5B8FF9', '#5AD8A6'] } } }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Line } from '@ant-design/plots'

const CHANNELS = ['自然流量', '付费广告', '社交推荐']

export default ({ data }: { data: any[] }) => {
  const config = useMemo(
    () => ({
      data,
      xField: 'date',
      yField: 'value',
      colorField: 'channel',
      scale: {
        // 锁定值域，多图之间可横向比较
        y: { domain: [0, 5000] },
        color: {
          // domain 与 range 一一对应，分类颜色固定
          domain: CHANNELS,
          range: ['#5B8FF9', '#5AD8A6', '#F6BD16'],
        },
      },
    }),
    [data],
  )

  return <Line {...config} />
}
```
