---
skill: echarts
title: dataZoom
category: option 组件：数据与交互
names: [dataZoom, inside, slider]
summary: 为长序列提供缩略轴与滚轮缩放，控制可视窗口而不重新请求数据。
---

# `dataZoom` / `inside` / `slider`

> ECharts（echarts）· 分类：option 组件：数据与交互
> 返回目录：[index.md](../index.md)

## 用途

`dataZoom` 控制「看哪一段」：`inside` 用滚轮/拖拽缩放，`slider` 在底部或侧边提供缩略轴与可视窗口。它只改变渲染窗口，不改变数据本身，因此配合全量数据可以做到「一次加载、局部浏览」，是长时序与大数据的必配组件。

## 何时使用 / 何时不用

- 用：时间序列点数超过一屏（>100 个点），需要局部放大。
- 用：类目数多（>50）的柱图/散点，需要平移浏览。
- 用：K 线等金融图，必须限定初始可视根数。
- 不用：数据很少且能一屏读清，`dataZoom` 只是多余的交互噪音。
- 不用：需要按维度筛选（如只看某地区），用 `brush` 或外部筛选器。
- 不用：移动端小屏且以阅读为主，滚轮缩放会与页面手势冲突，改用 `slider`。

## 关键配置 / API

| 配置项 / 方法                          | 说明与取值                                   | 默认值或注意事项                              |
| -------------------------------------- | -------------------------------------------- | --------------------------------------------- |
| `type`                                 | `'inside'`/`'slider'`                        | 两者常成对出现，需注册对应子组件              |
| `xAxisIndex` / `yAxisIndex`            | 作用轴，多 grid 时写数组                     | 漏写默认作用于所有轴，常导致意外联动          |
| `start` / `end`                        | 初始窗口百分比 0~100                         | 长序列应设 `start: 70, end: 100` 只显示最近段 |
| `startValue` / `endValue`              | 用具体值（时间或类目）指定窗口               | 与 `start`/`end` 二选一                       |
| `filterMode`                           | `'filter'`/`'weakFilter'`/`'empty'`/`'none'` | 影响窗口外的数据是否参与轴范围与统计          |
| `minValueSpan` / `maxValueSpan`        | 最小/最大窗口跨度                            | 防止缩放过度导致只剩一个点                    |
| `zoomLock`                             | 锁定缩放，只允许平移                         | 大屏固定视角时常开                            |
| `throttle`                             | 事件节流（ms）                               | 默认 100；重绘慢时调大                        |
| `zoomOnMouseWheel` / `moveOnMouseMove` | `inside` 的滚轮与拖拽行为                    | 嵌入页面滚动区时应关闭滚轮缩放                |

## 使用规范

1. 按需注册 `DataZoomComponent`（或分别注册 `DataZoomInsideComponent`/`DataZoomSliderComponent`）；漏注册时滑块不出现，但图表仍会渲染，容易误判为配置无效。
2. 容器高度确定；`slider` 会占用底部空间，需在 `grid.bottom` 留出 40~60px，否则会压住轴标签。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`dataZoom` 状态属于用户视角，刷新数据时用 merge 保留窗口。
4. `ResizeObserver` 触发 `resize()`；resize 不会重置缩放窗口，但 `notMerge: true` 会重置，需在更新数据时避免误清用户视角。
5. 坑：两个 `dataZoom` 作用于同一轴时必须都写 `xAxisIndex`，否则一个作用全轴、一个作用局部，缩放表现不一致。
6. 坑：`filterMode` 选错会让 y 轴范围不跟随窗口（`'none'`）或把边界数据裁掉（`'filter'` 在折线上会断线），一般图表用 `'filter'`、折线跨边界时用 `'weakFilter'`。
7. 坑：大数据场景不是「开 `dataZoom` 就够」，仍需 `sampling: 'lttb'` 与关闭 `animation`，否则缩放过程中重绘依然卡顿。
8. 坑：`inside` 的滚轮缩放会劫持页面滚动，嵌入长页面时应设 `zoomOnMouseWheel: false` 或用 `slider` 替代。

## 反例

```ts
// 错误：两个 dataZoom 都没写 xAxisIndex，一个作用全轴，缩放表现不一致
dataZoom: [{ type: 'inside' }, { type: 'slider' }]
```

```ts
// 错误：slider 占底部空间但 grid.bottom 只有 8px，滑块压住轴标签
grid: { bottom: 8 },
dataZoom: [{ type: 'slider', bottom: 4, height: 24 }]
```

## 示例

```ts
const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'axis' },
  grid: { left: 56, right: 24, top: 32, bottom: 72 }, // 为 slider 预留空间
  xAxis: { type: 'time' },
  yAxis: { type: 'value', scale: true },
  dataZoom: [
    {
      type: 'inside',
      xAxisIndex: 0, // 明确作用轴
      start: 70,
      end: 100, // 初始只看最近 30%
      minValueSpan: 3600 * 1000, // 最小窗口 1 小时，防缩放过度
      zoomOnMouseWheel: false, // 避免劫持页面滚动
      moveOnMouseMove: true,
    },
    {
      type: 'slider',
      xAxisIndex: 0,
      start: 70,
      end: 100,
      bottom: 16,
      height: 24,
      filterMode: 'filter', // 窗口外数据不参与轴范围计算
      showDetail: false,
    },
  ],
  series: [
    {
      type: 'line',
      showSymbol: false,
      sampling: 'lttb',
      animation: false, // 大数据仍需采样
      data: series,
    },
  ],
}
```
