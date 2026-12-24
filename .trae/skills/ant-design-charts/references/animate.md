---
skill: ant-design-charts
title: animate
category: G2 配置项：坐标轴、交互与外观
names: [animate]
summary: 控制入场、更新、退出三个阶段的动画类型与时长，可整体关闭
---

# `animate`

> 返回目录：[index.md](../index.md)

## 用途

`animate` 是 2.x（G2 5）的动画配置入口，接收一个对象，按 `enter` / `update` / `exit` 三个阶段指定动画类型与时长，例如 `{ enter: { type: 'growInX' } }`。它只影响图形出现与变化的过程，不参与编码，所以关掉它不会改变任何数据结论。1.x 中对应的是组件级布尔属性 `animation`。

## 何时使用 / 何时不用

- 用：首屏单图入场动画，帮助用户理解图形从哪个方向生长出来（柱向上、条向右）。
- 用：筛选项切换、时间轴拖动时用 `update` 做过渡，弱化图形的跳变。
- 用：演示、汇报截图前临时关闭，得到稳定的一帧。
- 不用：表格单元格内的 Tiny 系列、看板首屏多图并排，动画会互相干扰阅读。
- 不用：数据量数千以上的散点、热力图，绘制耗时已经很高，动画只会放大掉帧。

## 关键配置

| 配置项                   | 说明与取值                                 | 默认值或注意事项                                  |
| ------------------------ | ------------------------------------------ | ------------------------------------------------- |
| `animate: false`         | 整体关闭动画                               | 2.x 写法；1.x 写 `animation: false`，两者互不识别 |
| `animate.enter.type`     | 入场类型，如 `growInX`、`fadeIn`、`zoomIn` | 类型名随 G2 版本变化，以安装版本为准              |
| `animate.enter.duration` | 入场时长（毫秒）                           | 建议 200~600，超过 1000 会被感知为卡顿            |
| `animate.update.type`    | 数据更新时的过渡类型                       | 时间轴、筛选联动场景用它，而不是重播入场          |
| `animate.exit.type`      | 数据项消失时的退出动画                     | 大量数据删除场景建议关闭                          |
| `animation`              | 1.x 的布尔开关                             | 2.x 中写了不生效                                  |

## 使用规范

1. 大数据图（上千 mark）直接 `animate: false`，比调 `duration` 更有效，也更好排查性能问题。
2. 同页多图只让「主图」播放入场，其余图关闭，避免视线被四处跳动的图形拉走。
3. `enter.duration` 控制在 600ms 以内；看板会自动轮播刷新时，刷新帧不要带入场动画。
4. 图表放在弹窗、抽屉里时先关闭动画，等容器尺寸稳定（如 `afterOpenChange`）后再开启，否则动画从 0 高度开始播。
5. SSR 场景关闭动画，避免水合前后首帧表现不一致导致内容闪动。
6. 不要给 `update` 配 `growInX` 这类入场专属类型，数据刷新时会重复「生长」一次，像在重新加载。
7. Tiny 图（`Tiny.Line` 等）在表格里会出现几十上百个实例，必须关闭动画，否则滚动明显掉帧。

## 反例

错误：2.x 里写了 1.x 的开关，图照样播动画。

```tsx
// 错误：2.x 不识别 animation 布尔值
const config = { data, xField: 'date', yField: 'value', animation: false }
```

错误：两万点散点播放入场动画，首屏出现长时间空白。

```tsx
// 错误：大数据 + 长动画 = 假死
const config = {
  data: bigData,
  xField: 'x',
  yField: 'y',
  animate: { enter: { type: 'growInX', duration: 2000 } },
}
```

## 示例

```tsx
import { useMemo } from 'react'
import { Line } from '@ant-design/plots'

export default ({ data, loading }: { data: any[]; loading: boolean }) => {
  const config = useMemo(
    () => ({
      data,
      xField: 'date',
      yField: 'value',
      // 请求中关闭动画，避免 loading 骨架与动画叠加
      animate: loading
        ? false
        : { enter: { type: 'fadeIn', duration: 300 }, update: { type: 'fadeIn', duration: 200 } },
    }),
    [data, loading],
  )

  return <Line {...config} />
}
```
