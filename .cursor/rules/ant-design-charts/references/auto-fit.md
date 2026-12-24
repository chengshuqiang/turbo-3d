---
skill: ant-design-charts
title: autoFit
category: G2 配置项：坐标轴、交互与外观
names: [autoFit, height, width]
summary: 让图表跟随容器宽高自适应，固定尺寸场景直接给 height 与 width
---

# `autoFit` / `height` / `width`

> 返回目录：[index.md](../index.md)

## 用途

这三个键共同决定图表画布的尺寸来源。`autoFit: true` 表示不写死尺寸，由图表读取父容器的实际宽高来绘制；`height` / `width` 表示直接指定像素尺寸。响应式布局（栅格、flex、抽屉、弹窗）几乎都靠 `autoFit`，而微型图、缩略图、打印快照更适合写死尺寸。

## 何时使用 / 何时不用

- 用：图表放在栅格列、flex 容器、`Card` 里，宽度随视口变化。
- 用：抽屉、弹窗内的图表，尺寸在打开后才确定。
- 用：同一页面多个图表需要严格等高时，统一写 `height` 更可控。
- 不用：父容器高度由内容撑开（`height: auto`）时开 `autoFit`，会得到 0 高度。
- 不用：需要导出固定像素图片（如 800×600 快照）时依赖自适应，尺寸不可预期。
- 不用：表格里的 Tiny 图，写死 60~120px 更稳定。

## 关键配置

| 配置项     | 说明与取值                       | 默认值或注意事项                              |
| ---------- | -------------------------------- | --------------------------------------------- |
| `autoFit`  | `true` 时读取父容器尺寸          | 容器必须有确定宽高，否则画布为 0              |
| `height`   | 画布高度（像素）                 | 与 `autoFit` 同时写时行为互相覆盖，只保留一种 |
| `width`    | 画布宽度（像素）                 | 响应式场景不写，交给容器                      |
| `forceFit` | 1.x 的"跟随容器宽度"开关         | 2.x 用 `autoFit`，1.x 用 `forceFit`，不要混写 |
| 容器样式   | 外层 `div` 的 `width` / `height` | 推荐 `height: 320` + `width: '100%'`          |

## 使用规范

1. 用 `autoFit` 时外层容器必须写确定高度（`320px`、`100%` 且父级有高度），不能交给内容撑开。
2. `width` / `height` 与 `autoFit` 不要同时写，冲突时以一方为准，排查尺寸问题会非常耗时。
3. 弹窗、抽屉里首次打开尺寸可能是 0，等 `afterOpenChange` 或下一帧再挂载图表。
4. flex 布局中要加 `min-width: 0`，否则子项被内容撑宽，图表宽度溢出。
5. 同一行多个图表等高时统一传 `height`，不要靠内容自然高度凑齐。
6. Tiny 图必须写死宽高，不能依赖 `autoFit`，表格重排会导致尺寸抖成 0。
7. 1.x 的 `forceFit` 在 2.x 无效，迁移时统一替换为 `autoFit` + 容器高度。

## 反例

错误：父容器高度由内容决定，`autoFit` 拿到 0。

```tsx
// 错误：外层没有高度，图表高度为 0
<div style={{ width: '100%' }}>
  <Line {...config} autoFit />
</div>
```

错误：同时写死尺寸又开自适应，互相覆盖。

```tsx
// 错误：autoFit 与 width/height 语义冲突
const config = { data, xField: 'date', yField: 'value', autoFit: true, width: 600, height: 300 }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Line } from '@ant-design/plots'

export default ({ data }: { data: any[] }) => {
  const config = useMemo(() => ({ data, xField: 'date', yField: 'value', autoFit: true }), [data])

  return (
    // 宽度交给栅格，高度写死，minWidth 防止 flex 撑破
    <div style={{ width: '100%', height: 320, minWidth: 0 }}>
      <Line {...config} />
    </div>
  )
}
```
