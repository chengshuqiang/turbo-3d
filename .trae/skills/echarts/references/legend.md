---
skill: echarts
title: legend
category: option 组件：数据与交互
names: [legend]
summary: 提供系列显隐开关与图例说明，名称与系列一一对应时才能正确联动。
---

# `legend`

> ECharts（echarts）· 分类：option 组件：数据与交互
> 返回目录：[index.md](../index.md)

## 用途

`legend` 既是「颜色到含义」的图例说明，也是用户逐项开关系列的交互入口。它通过名称把图例项与 `series.name`（或 `pie` 的 `data[].name`）关联：点击图例项即切换该系列显隐，并触发 `legendselectchanged` 事件。图例不参与布局计算，位置需要与 `grid` 协调。

## 何时使用 / 何时不用

- 用：存在两个以上系列，需要说明颜色/符号含义并可独立开关。
- 用：系列较多（>6）时用 `type: 'scroll'` 提供翻页，避免挤压图表。
- 用：需要默认隐藏某些系列，通过 `selected` 预置开关状态。
- 不用：只有一个系列，图例只是重复标题信息，用 `title` 或 `label`。
- 不用：需要按维度筛选（如只看某地区），用外部筛选器或 `dataZoom`。
- 不用：颜色含义已由轴标签/直接标注说清（如单系列柱状图）。

## 关键配置 / API

| 配置项 / 方法                            | 说明与取值                                       | 默认值或注意事项                               |
| ---------------------------------------- | ------------------------------------------------ | ---------------------------------------------- |
| `data`                                   | 图例项数组，字符串或 `{ name, icon, textStyle }` | 必须与 `series.name` 完全一致，否则该项无效    |
| `type`                                   | `'plain'`/`'scroll'`                             | `'scroll'` 需额外注册 `LegendScrollComponent`  |
| `orient`                                 | `'horizontal'`/`'vertical'`                      | 竖向图例适合放在右侧，需给 `grid.right` 留空间 |
| `selected`                               | `{ 系列名: false }` 预置显隐                     | 系列增删后需同步维护，否则状态错位             |
| `selectedMode`                           | `true`/`false`/`'single'`/`'multiple'`           | `'single'` 为单选（互斥显示）                  |
| `itemWidth`/`itemHeight`/`icon`          | 图例图形尺寸与形状                               | 图标过大时会挤压文字                           |
| `formatter`                              | 图例文字模板或函数                               | 可用它加单位，但不要改名称本身                 |
| `inactiveColor`                          | 关闭状态的文字色                                 | 深色主题下默认色可能不可辨                     |
| `scrollDataIndex` / `pageButtonPosition` | 滚动图例的初始页与翻页按钮位置                   | 仅在 `'scroll'` 类型下有效                     |

## 使用规范

1. 按需注册 `LegendComponent`；`type: 'scroll'` 还需 `LegendScrollComponent`，漏注册时图例不出现或无法翻页。
2. 容器高度确定；图例占据容器空间但不参与 `grid` 计算，需手动调整 `grid.top`/`bottom` 避免压图。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；图例状态（`selected`）在 `setOption` merge 时会保留。
4. `ResizeObserver` 触发 `resize()`；横向图例在窄容器会换行并侵占绘图区，需改用 `'scroll'` 或竖排。
5. 坑：`legend.data` 与 `series.name` 不一致时不报错，只表现为「点击图例没反应」或图例项缺失——先核对名称是否逐字一致。
6. 坑：多个系列同名时会共用同一个图例项，点击会同时开关，需要保证 `series.name` 唯一。
7. 坑：图例开关不会改变 `grid` 的轴范围计算方式，但会改变 y 轴极值（除了 `filterMode` 相关场景），轴刻度跳动会让读者困惑，必要时固定 `yAxis.min/max`。
8. 坑：不要在业务代码里操作图例的 DOM（canvas 内无 DOM），显隐必须走 `dispatchAction({ type: 'legendSelect' })` 或 `setOption`。

## 反例

```ts
// 错误：legend.data 与 series.name 不一致，点击图例无效
legend: { data: ['线上销量'] },
series: [{ name: '线上', type: 'bar', data: [1, 2] }]
```

```ts
// 错误：横向图例放在顶部但 grid.top 只有 8，图例压住绘图区
legend: { top: 0 },
grid: { top: 8 }
```

## 示例

```ts
const option: echarts.EChartsCoreOption = {
  legend: {
    type: 'scroll', // 系列多时用滚动图例，需 LegendScrollComponent
    top: 8,
    left: 'center',
    icon: 'roundRect',
    itemWidth: 12,
    itemHeight: 8,
    selectedMode: 'multiple',
    selected: { 目标: false }, // 默认隐藏目标系列
    inactiveColor: '#c2c9d6',
  },
  grid: { left: 56, right: 24, top: 56, bottom: 48 }, // 为图例留出空间
  tooltip: { trigger: 'axis' },
  xAxis: { type: 'category', data: ['Q1', 'Q2', 'Q3', 'Q4'] },
  yAxis: { type: 'value', min: 0, max: 200 }, // 开关系列时轴范围不跳
  series: [
    { name: '线上', type: 'bar', data: [120, 132, 101, 134] },
    { name: '线下', type: 'bar', data: [60, 72, 71, 74] },
    { name: '目标', type: 'line', data: [130, 140, 150, 160] }, // 名称与图例项一致
  ],
}
```
