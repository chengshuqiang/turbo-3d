---
skill: echarts
title: grid
category: option 组件：坐标系与布局
names: [grid]
summary: 定义直角坐标系绘图区的位置与尺寸，是所有直角坐标系列的唯一容器。
---

# `grid`

> ECharts（echarts）· 分类：option 组件：坐标系与布局
> 返回目录：[index.md](../index.md)

## 用途

`grid` 是直角坐标系的「画布区域」：它决定了绘图区在容器中的上下左右边界，`xAxis`/`yAxis` 与所有 `bar`/`line`/`scatter` 系列都画在它里面。没有 `grid`（或未注册 `GridComponent`）时，直角坐标系列无处安放，图面只会空白。它在 option 顶层以对象或对象数组出现，数组形式即多绘图区。

## 何时使用 / 何时不用

- 用：任何使用 `xAxis`/`yAxis` 的图表，都需要 `grid` 参与布局。
- 用：需要给标题、图例、`dataZoom` 滑块留出空间，避免元素互相压叠。
- 用：上下分栏（K 线 + 成交量）、左右对比（两组不同量纲），用数组 + `gridIndex`。
- 不用：`pie`/`funnel`/`graph`/`tree`/`geo` 等无直角坐标系的图表，`grid` 不参与布局。
- 不用：只是想把图放大，不要靠负值 `grid` 硬撑，应调整容器尺寸。

## 关键配置 / API

| 配置项 / 方法                 | 说明与取值                     | 默认值或注意事项                                   |
| ----------------------------- | ------------------------------ | -------------------------------------------------- |
| `left`/`right`/`top`/`bottom` | 距容器四边的距离，数字或百分比 | 默认自动留白；百分比随容器变化，更适配响应式       |
| `width`/`height`              | 显式指定绘图区宽高             | 与 `left`+`right` 同时设会冲突，二选一             |
| `containLabel`                | 是否把轴标签计算在内           | 默认 `false`；开启后 `left` 等被视为含标签的外边界 |
| `show`                        | 是否绘制背景边框               | 默认 `false`                                       |
| `borderColor`/`borderWidth`   | 边框样式                       | 多 grid 时用于区分区域                             |
| `backgroundColor`             | 绘图区背景                     | 深色主题下常设深底色                               |
| `gridIndex`（系列侧）         | 系列绑定第几个 grid            | 多 grid 时漏写即默认第 0 个，图会画到错误区域      |

## 使用规范

1. 按需注册 `GridComponent`，并确保在 `init` 之前 `use`；漏注册时所有直角坐标系列都空白，且控制台没有报错。
2. 容器必须有确定高度；`grid` 的百分比是相对容器的，容器高度为 0 时绘图区高度也是 0。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`grid` 变更属于布局变更，直接 merge 即可生效。
4. 用 `ResizeObserver` 触发 `resize()`；`left`/`right` 用百分比可减少手工计算，但标签宽度变化仍需复核。
5. 坑：`containLabel: true` 与固定 `width`/`height` 混用会让绘图区溢出容器，二者只取一种策略。
6. 坑：多 `grid` 时 `yAxisIndex`（系列侧）与 `gridIndex` 必须成对对齐，错配会让系列画到另一块区域并共用错误的轴范围。
7. 坑：`grid` 不留 `top`/`bottom` 时，`title`、`legend`、`dataZoom` 会压在绘图区上，看起来像「坐标轴被截断」。
8. 坑：一个 `grid` 内挂了多个 `yAxis` 时，每个 `yAxis` 都需要自己的 `gridIndex`；漏写会全部叠到第一个 grid。

## 反例

```ts
// 错误：两个 grid 只给一个 yAxis，第二个系列的 yAxisIndex 指向不存在的轴
grid: [{ left: 40 }, { left: '55%' }],
yAxis: [{ type: 'value' }],
series: [{ type: 'bar', yAxisIndex: 1, data: [1, 2] }]
```

```ts
// 错误：containLabel 与固定高度混用，绘图区溢出容器
grid: { containLabel: true, height: 300, top: 20 }
```

## 示例

```ts
const option: echarts.EChartsCoreOption = {
  title: { text: '上下分栏：K 线 + 成交量', left: 12, top: 8 },
  tooltip: { trigger: 'axis', axisPointer: { link: [{ xAxisIndex: 'all' }] } }, // 两栏联动
  grid: [
    { left: 56, right: 24, top: 56, height: '52%' }, // 上栏
    { left: 56, right: 24, top: '72%', height: '16%' }, // 下栏
  ],
  xAxis: [
    { type: 'category', gridIndex: 0, data: dates, axisLabel: { show: false } },
    { type: 'category', gridIndex: 1, data: dates },
  ],
  yAxis: [
    { type: 'value', gridIndex: 0, scale: true }, // 必须与 gridIndex 对齐
    { type: 'value', gridIndex: 1, name: '成交量' },
  ],
  dataZoom: [
    { type: 'inside', xAxisIndex: [0, 1] },
    { type: 'slider', xAxisIndex: [0, 1], bottom: 4 },
  ],
  series: [
    { type: 'candlestick', xAxisIndex: 0, yAxisIndex: 0, data: bars },
    { type: 'bar', xAxisIndex: 1, yAxisIndex: 1, data: volumes },
  ],
}
```
