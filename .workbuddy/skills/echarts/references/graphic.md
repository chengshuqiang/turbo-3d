---
skill: echarts
title: graphic
category: option 组件：数据与交互
names: [graphic]
summary: 在图表上叠加静态图形元素，用于水印、标注框、中心文字与自定义图例。
---

# `graphic`

> ECharts（echarts）· 分类：option 组件：数据与交互
> 返回目录：[index.md](../index.md)

## 用途

`graphic` 是「画布级别的自由绘制」：在最上层叠加文字、矩形、圆形、图片、路径或分组，用来做水印、标注框、环形图中心文字、自定义图例说明等。它不参与数据映射，位置以像素或相对容器百分比给出，随图表一起缩放导出。

## 何时使用 / 何时不用

- 用：需要水印、版权标识、备注说明等与数据无关的静态元素。
- 用：环形图/仪表盘中心放标题或数值（不依赖 `label` 的布局）。
- 用：需要把几个图元组合成整体（`type: 'group'`）并统一变换。
- 不用：需要随数据定位的标注，用 `markPoint`/`markArea`。
- 不用：需要交互响应（按钮、点击跳转），应使用外部 DOM，`graphic` 的交互能力有限。
- 不用：纯背景色或边框，用容器 CSS 或 `grid.backgroundColor`。

## 关键配置 / API

| 配置项 / 方法                         | 说明与取值                                                                     | 默认值或注意事项                               |
| ------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------- |
| `type`                                | `'text'`/`'rect'`/`'circle'`/`'line'`/`'polygon'`/`'image'`/`'path'`/`'group'` | `'group'` 用 `children` 组织子元素             |
| `left`/`top`/`right`/`bottom`         | 相对容器的定位，数字或百分比                                                   | 与 `x`/`y` 同时用会冲突                        |
| `shape`                               | 图元几何参数（如矩形 `width`/`height`/`r`）                                    | 不同 `type` 的字段不同，写错不报错但不可见     |
| `style`                               | `fill`/`stroke`/`lineWidth`/`font`/`fontSize`/`text`                           | 文字用 `text` + `style.font`，不是 `textStyle` |
| `z` / `zlevel`                        | 层级                                                                           | `zlevel` 变化会新建 canvas 层，慎用            |
| `silent`                              | 是否忽略交互                                                                   | 水印应设 `true`，避免挡住 tooltip              |
| `id`                                  | 元素唯一标识                                                                   | 用于增量更新，缺失时每次整体重建               |
| `onclick` 等事件                      | 图元级事件回调                                                                 | 复杂交互仍建议用 DOM                           |
| `$action: 'replace'/'merge'/'remove'` | 更新/删除已存在的 `graphic` 元素                                               | 用 `setOption` 增量维护元素时必须显式指定      |

## 使用规范

1. 按需注册 `GraphicComponent`；漏注册时所有 `graphic` 元素都不渲染，且没有报错提示。
2. 容器高度确定；`graphic` 的百分比定位相对容器，容器尺寸为 0 时元素全部堆到原点。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`graphic` 变更 merge 生效，但删除元素必须用 `$action: 'remove'`。
4. `ResizeObserver` 触发 `resize()`；用百分比定位的元素会跟随，用固定像素定位的不会，需自行重算。
5. 坑：用 `setOption` 增量维护同一批 `graphic` 时不给 `id`，每次都会整体重建，动画会闪、元素会重复叠加。
6. 坑：水印类元素不设 `silent: true` 会拦截鼠标事件，导致图例、tooltip 在某些区域失灵。
7. 坑：`graphic` 会被 `getDataURL` 一起导出，包含内部编号、试用版水印等信息时需注意脱敏。
8. 坑：`style.text` 不会自动换行，多行文字需要拆成多个 `text` 元素或用 `\n`（以版本支持为准）。

## 反例

```ts
// 错误：用 tspan 式写法把文字放在 shape 里，文字不显示
graphic: [{ type: 'text', shape: { text: '水印' } }]
```

```ts
// 错误：水印没设 silent，挡住整片区域的 tooltip
graphic: [{ type: 'text', left: 'center', top: 'middle', style: { text: '内部资料' } }]
```

## 示例

```ts
const option: echarts.EChartsCoreOption = {
  title: { text: '渠道构成', left: 'center', top: 8 },
  series: [
    {
      type: 'pie',
      radius: ['46%', '68%'],
      center: ['50%', '54%'],
      label: { show: false },
      data: pieData,
    },
  ],
  graphic: [
    {
      type: 'text', // 环形图中心文字
      id: 'center-total',
      left: 'center',
      top: '48%',
      silent: true, // 不拦截交互
      style: {
        text: '1,284',
        fontSize: 26,
        fontWeight: 'bold',
        fill: '#1f2d3d',
        textAlign: 'center',
      },
    },
    {
      type: 'text',
      id: 'center-label',
      left: 'center',
      top: '58%',
      silent: true,
      style: { text: '总订单', fontSize: 12, fill: '#8892a6', textAlign: 'center' },
    },
    {
      type: 'image', // 右上角 logo / 水印
      id: 'watermark',
      right: 12,
      top: 12,
      silent: true,
      style: { image: '/assets/logo.png', width: 64, height: 20, opacity: 0.6 },
    },
  ],
}
```
