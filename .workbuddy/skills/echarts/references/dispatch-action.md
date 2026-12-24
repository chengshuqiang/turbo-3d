---
skill: echarts
title: dispatchAction
category: 实例 API
names: [dispatchAction]
summary: 以代码触发高亮、提示、图例开关、数据缩放等交互，实现图表与业务联动。
---

# `dispatchAction`

> ECharts（echarts）· 分类：实例 API
> 返回目录：[index.md](../index.md)

## 用途

`dispatchAction` 让代码代替鼠标去操作图表：`highlight`/`downplay` 高亮、`showTip`/`hideTip` 弹提示、`legendSelect`/`legendUnSelect` 开关系列、`dataZoom` 移动窗口、`select`/`unselect` 选中数据项。典型场景是「表格行悬停 → 高亮图中对应柱」「点击外部标签 → 定位到某数据点的 tooltip」。

## 何时使用 / 何时不用

- 用：外部组件（表格、列表、地图搜索）需要驱动图表的选中与高亮。
- 用：需要程序化地滚动 `dataZoom` 窗口或切换图例项。
- 用：联动多图时主动触发某图的 tooltip 展示。
- 不用：只是为了改样式，直接在 `setOption` 里改 `itemStyle` 更可靠。
- 不用：需要改变数据结构，用 `setOption`；action 只影响交互态。
- 不用：无用户交互的静态图，`dispatchAction` 只会增加复杂度。

## 关键配置 / API

| 配置项 / 方法                                                        | 说明与取值                                  | 默认值或注意事项                                                   |
| -------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------ |
| `type: 'highlight'` / `'downplay'`                                   | 高亮 / 取消高亮                             | 需同时给 `seriesIndex`（或 `seriesId`/`seriesName`）与 `dataIndex` |
| `type: 'showTip'` / `'hideTip'`                                      | 显示 / 隐藏 tooltip                         | `showTip` 需 `TooltipComponent` 已注册                             |
| `type: 'legendSelect'` / `'legendUnSelect'` / `'legendToggleSelect'` | 图例开关                                    | 需给 `name`（系列名）                                              |
| `type: 'dataZoom'`                                                   | 改变可视窗口                                | 用 `start`/`end` 或 `batch` 批量作用于多个 `dataZoom`              |
| `type: 'select'` / `'unselect'` / `'toggleSelect'`                   | 数据项选中态                                | 需系列开启 `selectedMode`                                          |
| `type: 'timelineChange'`                                             | 切换 timeline 帧                            | 参数为 `currentIndex`                                              |
| `type: 'brush'`                                                      | 设置/清空框选区域                           | `areas: []` 表示清空                                               |
| `query`（部分 action）                                               | 目标选择器，如 `{ seriesIndex, dataIndex }` | 与顶层参数二选一，写法以版本为准                                   |

## 使用规范

1. 所有 action 依赖的组件必须已注册（`TooltipComponent`、`LegendComponent`、`DataZoomComponent`、`TimelineComponent` 等），否则 action 静默无效。
2. 容器高度确定；`showTip` 需要真实的像素坐标，容器隐藏时提示位置会错乱。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`dispose` 后再 `dispatchAction` 会直接抛错。
4. `ResizeObserver` 触发 `resize()`；resize 后已高亮的项仍保持高亮，但 tooltip 位置需要重新触发。
5. 坑：`highlight` 只给 `dataIndex` 不给 `seriesIndex` 时可能全部系列一起高亮，多系列图必须两个都给。
6. 坑：连续 `dispatchAction` 在同一帧内会互相覆盖，需要批量效果时用 `{ batch: [...] }` 或合并为一次调用。
7. 坑：`showTip` 在移动端的触发与显示行为与桌面不同（无悬停态），需实测后再依赖它做引导。
8. 坑：action 改变的是交互态而不是数据，后续 `setOption(notMerge)` 会把高亮/选中状态清空，需要在数据更新后重新 dispatch。

## 反例

```ts
// 错误：多系列图只给 dataIndex，所有系列的同索引项都被高亮
chart.dispatchAction({ type: 'highlight', dataIndex: 2 })
```

```ts
// 错误：实例已销毁还调用 action，直接抛错
chart.dispose()
chart.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: 1 })
```

## 示例

```ts
// 表格行悬停 → 高亮图中对应柱子并显示 tooltip
function focusRow(rowIndex: number, chart: echarts.ECharts) {
  chart.dispatchAction({ type: 'downplay', seriesIndex: 0 }) // 先清掉上一次
  chart.dispatchAction({
    type: 'highlight', // 高亮态
    seriesIndex: 0,
    dataIndex: rowIndex,
  })
  chart.dispatchAction({
    type: 'showTip', // 同步弹出读数
    seriesIndex: 0,
    dataIndex: rowIndex,
  })
}

// 外部按钮切换图例显隐
function toggleSeries(name: string, chart: echarts.ECharts) {
  chart.dispatchAction({ type: 'legendToggleSelect', name })
}

// 批量移动缩放窗口（一次调用避免同帧覆盖）
function zoomTo(start: number, end: number, chart: echarts.ECharts) {
  chart.dispatchAction({ type: 'dataZoom', start, end })
}
```
