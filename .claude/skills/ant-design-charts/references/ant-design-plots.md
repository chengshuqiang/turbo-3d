---
skill: ant-design-charts
title: @ant-design/plots
category: 包选择
names: [@ant-design/plots]
summary: 统计图默认入口，按需具名导入 Line、Column 等组件，体积最小
---

# `@ant-design/plots`

> 返回目录：[index.md](../index.md)

## 用途

`@ant-design/plots` 是统计图的默认依赖包，内部基于 G2 5（2.x 版本）封装了 `Line`、`Column`、`Bar`、`Pie`、`Area`、`Scatter` 等常用图表，以及 `Tiny.*` 微型图和 `Chart` 原生入口。使用方式是具名导入单个组件，把配置对象展开给它，例如 `import { Line } from '@ant-design/plots'`。趋势、对比、占比、分布这几类需求都在这一包里。

## 何时使用 / 何时不用

- 用：时间趋势（`Line` / `Area`）、类目对比（`Column` / `Bar`）、占比（`Pie` / `Treemap`）、分布（`Histogram` / `Box` / `Violin`）。
- 用：列表、卡片里需要行内微型趋势，用 `Tiny.Line` / `Tiny.Column`。
- 用：plots 没有封装的图形，用 `Chart` 写 G2 原生 spec。
- 不用：关系网络、流程图、组织架构，改用 `@ant-design/graphs`。
- 不用：地理分布、轨迹、区域热力，改用 `@ant-design/maps`。
- 不用：为了少装一个依赖而引入聚合包 `@ant-design/charts`，会把 graphs/maps 一起打进产物。

## 关键配置

| 配置项                      | 说明与取值                                 | 默认值或注意事项                                        |
| --------------------------- | ------------------------------------------ | ------------------------------------------------------- |
| 具名导入                    | `import { Line } from '@ant-design/plots'` | 按需引入，比聚合包体积小一个量级                        |
| `data`                      | 对象数组，唯一数据源                       | 时间字段建议先格式化为字符串或时间戳                    |
| `xField` / `yField`         | 维度 / 指标字段名                          | 必须与 `data` 的 key 完全一致，拼错会得到空白图但无报错 |
| `colorField`                | 2.x 的分系列字段                           | 1.x 为 `seriesField`；同一份配置只保留一种分组键        |
| `axis` / `scale` / `legend` | 2.x 统一外观配置                           | 1.x 用 `xAxis` / `yAxis` / `legend.position` 等旧写法   |
| `autoFit`                   | 容器自适应宽高                             | 父容器必须有确定高度                                    |

## 使用规范

1. 只装 `@ant-design/plots`，不要顺带装 `@ant-design/charts`，避免两套 G2 实例。
2. 一个页面只引入实际用到的组件，`import * as Plots` 会把全部图表打进包。
3. 配置对象用 `useMemo` 或模块级常量，避免每次 render 新建对象导致图表重绘。
4. 2.x 与 1.x 的配置键严格区分：`colorField` 对 `seriesField`、`axis` 对 `xAxis`、`stack` 对 `isStack`，同一次提交里不要混。
5. 大版升级（1.x → 2.x）要看迁移说明，字段级配置名几乎全部变化，不要逐条猜。
6. SSR 下 plots 依赖 DOM 与 Canvas，首屏渲染为空，需动态导入或只在客户端挂载后再画。
7. 同一个 `data` 数组不要同时喂给 plots 组件与 graphs 组件，后者要求 `nodes` / `edges` 结构。

## 反例

错误：从聚合包导入统计图，产物里多了地图与图分析器。

```tsx
// 错误：只需要折线图
import { Line } from '@ant-design/charts'
```

错误：1.x 的 `seriesField` 写在 2.x 配置里，多系列颜色全一样。

```tsx
// 错误：2.x 应按 colorField 分组
const config = { data, xField: 'date', yField: 'value', seriesField: 'type' }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Column } from '@ant-design/plots'

export default ({ data }: { data: any[] }) => {
  // 配置对象缓存，data 不变就不会重建图表
  const config = useMemo(
    () => ({
      data,
      xField: 'category',
      yField: 'value',
      colorField: 'channel',
      stack: true,
      axis: { y: { title: '订单数' } },
      autoFit: true,
    }),
    [data],
  )

  return (
    <div style={{ width: '100%', height: 320 }}>
      <Column {...config} />
    </div>
  )
}
```
