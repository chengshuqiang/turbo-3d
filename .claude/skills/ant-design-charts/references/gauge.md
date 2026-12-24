---
skill: ant-design-charts
title: Gauge
category: 流程与指标类图表
names: [Gauge]
summary: 仪表盘，展示单一指标的当前值与达成率，可用色带划分健康区间
---

# `Gauge`

> 返回目录：[index.md](../index.md)

## 用途

仪表盘用一个弧形刻度 + 指针（或进度弧）展示单一指标的当前值相对于目标区间的水平，例如"可用率 99.2%，目标 99.5%"。它常配健康区间色带：`scale: { color: { range: [...] } }` 把刻度分段，绿色安全、黄色预警、红色告警。数据形态极简：一个数值字段，通常只有一条记录。

## 何时使用 / 何时不用

- 用：单个核心指标的当前状态 + 目标阈值（SLA、容量占用、完成率）。
- 用：需要直观的健康度色彩分区，让读者一眼判断是否越界。
- 用：指标详情页顶部的"结论区"，一个屏只放一个。
- 不用：同屏多个指标并排，多个仪表盘互相抢焦点，改用 `Tiny.Ring` 或进度条列表。
- 不用：表达趋势或历史变化，改用 `Line` / `Area`。
- 不用：需要比较多个类目的大小，改用 `Column` / `Bar`。

## 关键配置

| 配置项              | 说明与取值                        | 默认值或注意事项                         |
| ------------------- | --------------------------------- | ---------------------------------------- |
| `data`              | 单条记录，含数值字段              | 多条记录会叠加绘制，取最新一条即可       |
| 数值字段            | 当前值（如 `value` 或 `percent`） | 与 `scale.y.domain` 的单位保持一致       |
| `scale.y.domain`    | 刻度范围（如 `[0, 100]`）         | 不写时会按数据自适应，健康区间色带会错位 |
| `scale.color.range` | 区间分段色板                      | 颜色数量与区间数对应，语义为差 → 好      |
| `axis`              | 刻度与刻度文案                    | 刻度过多会挤，建议 4~6 个                |
| `style` / 指针配置  | 指针、进度弧样式                  | 键名随版本不同，以安装版本为准           |

## 使用规范

1. `scale.y.domain` 必须显式写死，否则数据一变色带区间与指针位置就对不上，健康判断失效。
2. 区间色带的颜色顺序要与业务语义一致（差→好 或 好→差），并在图注里说明阈值。
3. 一个屏只放一个仪表盘；多个指标用 `Tiny.Progress` 或进度条列表，信息密度更高。
4. 中心文字（当前值）要带单位与小数位约定（如 99.2%），并且与 tooltip 口径一致。
5. 不要在仪表盘上叠加折线或多条数据，弧形刻度只适合表达单一数值。
6. 2.x 用 `scale` / `axis`，1.x 用 `range`、`startAngle` 等旧配置，迁移时不要照搬。
7. 容器接近正方形（如 240×240），弧形在宽扁容器里会浪费大量空间。

## 反例

错误：不固定 domain，色带与指针各说各话。

```tsx
// 错误：数据变化后自动缩放，99% 与 60% 看起来一样"满"
const config = {
  data: [{ value: 99 }],
  scale: { color: { range: ['#F4664A', '#FAAD14', '#30BF78'] } },
}
```

错误：一屏并排四个仪表盘，读者不知道先看哪个。

```tsx
// 错误：多个 Gauge 抢焦点
<div style={{ display: 'flex' }}>
  <Gauge {...cpu} />
  <Gauge {...mem} />
  <Gauge {...disk} />
  <Gauge {...net} />
</div>
```

## 示例

```tsx
import { useMemo } from 'react'
import { Gauge } from '@ant-design/plots'

export default ({ value }: { value: number }) => {
  const config = useMemo(
    () => ({
      data: { value, name: '可用率' },
      // 锁定刻度，色带阈值才稳定
      scale: { y: { domain: [0, 100] }, color: { range: ['#F4664A', '#FAAD14', '#30BF78'] } },
      axis: { y: { title: '可用率（%）' } },
      // 中心展示当前值
      style: { textContent: (v: number) => `${v.toFixed(1)}%` },
      autoFit: true,
    }),
    [value],
  )

  return (
    <div style={{ width: 240, height: 240 }}>
      <Gauge {...config} />
    </div>
  )
}
```
