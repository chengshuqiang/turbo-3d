---
skill: echarts
title: axisPointer
category: option 组件：数据与交互
names: [axisPointer]
summary: 配置坐标轴指示器，实现十字准线与多绘图区、多图表的联动跟随。
---

# `axisPointer`

> ECharts（echarts）· 分类：option 组件：数据与交互
> 返回目录：[index.md](../index.md)

## 用途

`axisPointer` 是坐标轴指示器：鼠标移动时在轴上画出影子（`shadow`）、竖线（`line`）或十字线（`cross`），并在多个坐标系之间同步位置。它通常由 `tooltip.trigger: 'axis'` 隐式驱动，也可在顶层单独配置以实现「K 线 + 成交量」这类多 grid 联动。

## 何时使用 / 何时不用

- 用：柱状图/折线图需要 `shadow` 或 `line` 指示当前类目位置。
- 用：多个 `grid` 上下分栏时，让准线在所有栏中同步移动。
- 用：需要 `cross` 十字准线读二维坐标（散点、K 线）。
- 不用：`pie`/`funnel` 等无坐标系图表，指示器无处可画。
- 不用：需要跨实例联动，还得额外 `echarts.connect`，单靠 `link` 只作用于同一实例。
- 不用：移动端小屏，十字准线会遮挡数据，改为点击触发 tooltip。

## 关键配置 / API

| 配置项 / 方法                              | 说明与取值                                            | 默认值或注意事项                                 |
| ------------------------------------------ | ----------------------------------------------------- | ------------------------------------------------ |
| `type`                                     | `'line'`/`'shadow'`/`'none'`/`'cross'`                | `cross` 用于直角坐标双轴；`shadow` 适合类目柱图  |
| `link`                                     | `[{ xAxisIndex: 'all' }]` 或 `{ xAxisIndex: [0, 1] }` | 多 grid 联动必须显式写，否则各轴独立             |
| `snap`                                     | 是否吸附到最近的数据点                                | 默认 `false`；类目轴常设 `true` 提升手感         |
| `label.show`                               | 轴上是否显示当前数值标签                              | 默认 `false`（tooltip 内联时设 `true`）          |
| `label.formatter`                          | 标签文案模板                                          | 可在此统一单位，避免 tooltip 重复处理            |
| `lineStyle` / `crossStyle` / `shadowStyle` | 各类型的样式                                          | 深色背景下需改颜色，默认浅灰会看不清             |
| `triggerTooltip`                           | 是否同时触发 tooltip                                  | 默认 `true`；只想要准线不要 tooltip 时设 `false` |
| `axisPointer.handle`                       | 拖拽手柄（需配合 `dataZoom`）                         | 以安装版本为准                                   |

## 使用规范

1. 按需注册 `AxisPointerComponent`；只注册 `TooltipComponent` 时简单 tooltip 可用，但顶层 `axisPointer` 的联动配置不会生效。
2. 容器高度确定；准线跨越多个 grid 时，各 grid 的 `left`/`right` 必须一致，否则准线无法对齐。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；指示器是交互层，切页不销毁会残留事件监听。
4. `ResizeObserver` 触发 `resize()`；联动状态下 resize 后需重新 `setOption` 或 `resize`，否则准线位置会偏。
5. 坑：`link` 没写时，上下两个 grid 的准线各走各的，看起来像「读数是错的」。
6. 坑：只有 `tooltip.trigger: 'axis'` 才会驱动指示器；`trigger: 'item'` 下配置 `axisPointer` 基本无效。
7. 坑：跨实例（两个独立 `init` 的图）联动仅靠 `link` 无效，必须给实例设相同 `group` 后 `echarts.connect(group)`。
8. 坑：`snap: true` 在类目轴上会吸附到类目中心，若数据稀疏会让读数「跳格」，需与业务确认手感。

## 反例

```ts
// 错误：两个 grid 联动没写 link，准线各自独立
tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } }
```

```ts
// 错误：饼图配 axisPointer，没有坐标系，永远不会显示
tooltip: { trigger: 'axis', axisPointer: { type: 'line' } },
series: [{ type: 'pie', data: [{ value: 1, name: 'A' }] }]
```

## 示例

```ts
const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'axis', axisPointer: { type: 'cross', label: { show: false } } },
  axisPointer: {
    link: [{ xAxisIndex: 'all' }], // 所有 x 轴联动，多 grid 同步
    snap: true, // 吸附到最近数据点
    lineStyle: { color: '#8aa0c0', width: 1, type: 'dashed' },
    crossStyle: { color: '#8aa0c0', width: 1 },
    label: { backgroundColor: '#3f7ef7' },
  },
  grid: [
    { left: 56, right: 24, top: 40, height: '52%' }, // 两 grid 的左右必须一致
    { left: 56, right: 24, top: '70%', height: '16%' },
  ],
  xAxis: [
    { type: 'category', gridIndex: 0, data: dates, axisPointer: { show: true } },
    { type: 'category', gridIndex: 1, data: dates, axisPointer: { show: true } },
  ],
  yAxis: [
    { type: 'value', gridIndex: 0, scale: true },
    { type: 'value', gridIndex: 1 },
  ],
  series: [
    { type: 'line', xAxisIndex: 0, yAxisIndex: 0, showSymbol: false, data: prices },
    { type: 'bar', xAxisIndex: 1, yAxisIndex: 1, data: volumes },
  ],
}
```
