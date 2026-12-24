---
skill: ant-design-charts
title: Bullet
category: 对比类图表
names: [Bullet]
summary: 单类目目标与实际完成度对比，带区间背景带，适合逐个指标核对
---

# `Bullet`

> 返回目录：[index.md](../index.md)

## 用途

子弹图（Bullet Chart）把一个指标的"实际值、目标值、区间分档"画在同一行：主体是实际值的条，中间一道竖线是目标值，背景分段表示差/一般/良好等区间。它适合在一个指标清单里逐个核对完成度，信息密度高于 `Gauge`，占位又小于完整柱状图。

## 何时使用 / 何时不用

- 用：单个指标"实际 vs 目标"，并需要区间分档语义（如 0~60 差、60~90 良、90~100 优）。
- 用：多个指标纵向排列成清单，每行一个 Bullet，快速扫读完成情况。
- 用：目标值需要单独作为一列数据传入，而不是画成第二个系列。
- 不用：需要展示全局单一完成率，`Gauge` 或 `Tiny.Progress` 更聚焦。
- 不用：多个类目混在同一个 `Bullet` 里，一眼看不清谁对谁，改用 `Column` + 目标线。
- 不用：只需要趋势变化，改用 `Line`。

## 关键配置

| 配置项     | 说明与取值                     | 默认值或注意事项                           |
| ---------- | ------------------------------ | ------------------------------------------ |
| `data`     | 每行一条记录，含实际值与目标值 | 目标值单独一列，不要与系列混用             |
| `xField`   | 类目（指标名）字段             | 一行一个指标时保持类目唯一                 |
| `yField`   | 实际值字段                     | 主体条长                                   |
| 目标值字段 | 单独传入目标值                 | 键名随版本不同，以安装版本为准             |
| 区间配置   | 背景分段阈值与颜色             | 分段颜色建议由浅到深，不要用高饱和撞色     |
| `scale.y`  | 值域上限                       | 显式锁定为满分或目标上限，避免不同行不可比 |

## 使用规范

1. 每一行的值域上限必须一致（如统一 0~100 或 0~目标值的 120%），否则纵向无法比较。
2. 目标值走独立字段，不要塞进系列里变成第二根柱子，那已经不是 Bullet 的语义。
3. 背景区间不超过 3 段，段数多了会变成"彩色条"而失去信息。
4. 实际值条与目标线的颜色对比要强，目标线常用深色细线，不要用同色系导致看不见。
5. 一行一个指标；需要对比多个类目时改用 `Column` 加 `annotations` 目标线。
6. 2.x 用 `axis` 统一轴配置，1.x 用 `xAxis` / `yAxis`；不要照搬旧式段配置。
7. 图表高度按 `行数 × 32~48px` 估算，行太多时不要压缩高度，改分页。

## 反例

错误：把多个类目塞进一行，目标与实际无法对应。

```tsx
// 错误：一行里出现多个类目，Bullet 语义被破坏
const config = {
  data: [
    { name: '指标', actual: 80, target: 90 },
    { name: '指标2', actual: 60, target: 90 },
  ],
}
```

错误：每行值域上限不同，条长比例不可比。

```tsx
// 错误：没有统一 domain，长短完全取决于单行数据
const config = { data, xField: 'kpi', yField: 'actual', scale: { y: { nice: true } } }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Bullet } from '@ant-design/plots'

export default ({ items }: { items: any[] }) => {
  const config = useMemo(
    () => ({
      data: items,
      xField: 'kpi',
      yField: 'actual',
      // 目标值单独一列传入，不参与系列映射
      targetField: 'target',
      // 统一值域上限，保证多行可比
      scale: { y: { domain: [0, 120] } },
      axis: { y: { title: '完成率（%）' } },
      autoFit: true,
    }),
    [items],
  )

  return (
    <div style={{ width: '100%', height: Math.max(240, items.length * 40) }}>
      <Bullet {...config} />
    </div>
  )
}
```
