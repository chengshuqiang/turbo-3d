---
skill: ant-design-charts
title: Chart
category: 高级组合
names: [Chart]
summary: 直写 G2 原生 spec 的兜底入口，用于 plots 未封装的图形组合
---

# `Chart`

> 返回目录：[index.md](../index.md)

## 用途

`Chart` 是 plots 提供的底层入口，直接把 G2 原生 spec（`mark` + `encode` + `scale` 等）交给渲染器，绕过封装组件的默认映射。它适合 plots 没有对应组件的图形，例如自定义 mark 组合、特殊的坐标变换、需要精细控制 layer 的场景。代价是没有组件级的类型提示与默认值，样式与交互全部要自己给。

## 何时使用 / 何时不用

- 用：plots 里找不到对应组件（特殊的 mark 组合、自定义图形）。
- 用：需要在同一坐标系里叠加多个不同 mark，且 `Mix` 表达不了。
- 用：需要直接操作 G2 5 的 spec 层能力（自定义 transform、自定义 shape）。
- 不用：`Column` / `Line` / `Pie` 能表达的需求，不要用裸 `Chart`，可维护性与类型提示都更差。
- 不用：双轴需求，用 `DualAxes`，手写两个坐标系容易轴错位。
- 不用：团队不熟悉 G2 spec 时，一次升级会牵动大量手写配置。

## 关键配置

| 配置项              | 说明与取值                                     | 默认值或注意事项                                     |
| ------------------- | ---------------------------------------------- | ---------------------------------------------------- |
| `data`              | 数据源对象或数组                               | spec 层可以用 `{ type, value }` 形式，以安装版本为准 |
| `children` / `type` | 图层或图形类型（`interval`、`line`、`point`…） | G2 5 的 mark 名，与 1.x 的几何标记名不同             |
| `encode`            | 字段到通道的映射                               | `x` / `y` / `color` / `size` / `shape`               |
| `transform`         | 数据变换数组                                   | 顺序即执行顺序                                       |
| `scale` / `axis`    | 比例尺与轴配置                                 | 与 2.x 组件配置同名同义                              |
| `autoFit`           | 容器自适应                                     | 底层渲染同样要求容器有确定高度                       |

## 使用规范

1. 优先封装组件，`Chart` 只在确实缺失能力时使用，并在代码里写清为什么非用它不可。
2. 手写 spec 要走 2.x（G2 5）的 `children` / `encode` 结构，不要混进 1.x 的 `geometryOptions` 之类旧字段。
3. 图层顺序即绘制顺序，后画的盖住先画的；面积/柱图层要放在线图层之前。
4. 所有比例尺、轴、图例显式配置，`Chart` 的默认值比封装组件少，缺省会得到"意外的默认样式"。
5. 升级 G2 大版本时必须单独回归 `Chart` 页面，mark 名与通道名变化最频繁。
6. 容器高度、`useMemo` 缓存配置这两条规则与普通组件一致，`Chart` 不会帮你兜底。
7. 大数据仍需 `transform` 聚合，裸 spec 不会自动降采样。

## 反例

错误：能用 `Column` 的表达却手写 spec，后续维护成本高。

```tsx
// 错误：普通柱状图不需要裸 Chart
<Chart data={data} children={[{ type: 'interval', encode: { x: 'type', y: 'value' } }]} />
```

错误：混入 1.x 的几何标记命名，渲染空白。

```tsx
// 错误：'column' 是 1.x 叫法，G2 5 用 interval
const spec = { type: 'column', data, encode: { x: 'type', y: 'value' } }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Chart } from '@ant-design/plots'

export default ({ data }: { data: any[] }) => {
  // 柱 + 折线叠加，plots 没有现成组件时才走裸 Chart
  const config = useMemo(
    () => ({
      data,
      children: [
        { type: 'interval', encode: { x: 'month', y: 'amount' }, style: { fill: '#5B8FF9' } },
        { type: 'line', encode: { x: 'month', y: 'rate' }, style: { stroke: '#F6BD16' } },
      ],
      axis: { y: { title: '金额（万元）' } },
      autoFit: true,
    }),
    [data],
  )

  return (
    <div style={{ width: '100%', height: 320 }}>
      <Chart {...config} />
    </div>
  )
}
```
