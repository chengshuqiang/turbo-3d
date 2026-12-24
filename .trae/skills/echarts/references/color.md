---
skill: echarts
title: color
category: option 组件：数据与交互
names: [color, colorBy]
summary: 全局调色盘与取色规则，统一改色在 color 数组而不是逐个系列写 itemStyle
---

# `color` / `colorBy`

> ECharts（echarts）· 分类：option 组件：数据与交互 · [返回目录](../index.md)

## 用途

`color` 是全局调色盘：按系列顺序循环取色，同时决定 `legend`、`tooltip` 标记的颜色。`colorBy` 决定颜色按「系列」分配还是按「数据项」分配。统一改色只改这一处，系列内的 `itemStyle.color` 只用于个别强调。

## 何时使用 / 何时不用

- 用：需要把图表颜色对齐品牌色 / 设计规范。
- 用：饼图、柱状图需要每个数据项不同颜色，用 `colorBy: 'data'` 配合 `color` 数组。
- 用：同一页面多张图需要一致的系列配色。
- 不用：颜色由数值大小决定（热力、地图着色），用 `visualMap`。
- 不用：只强调某一个数据点，直接在该数据项上写 `itemStyle.color`。
- 不用：整体换肤（含坐标轴、背景、字体），用 `registerTheme` 注册主题。

## 关键 API

| 属性                     | 说明与取值                                  | 默认值或注意事项                                |
| ------------------------ | ------------------------------------------- | ----------------------------------------------- |
| `color`                  | 颜色数组，支持 `#RRGGBB`、`rgb()`、`rgba()` | 数量不足时循环取色，同色会被复用                |
| `colorBy`                | `'series'` / `'data'`                       | 默认按系列；饼图等默认按数据项                  |
| `series.itemStyle.color` | 覆盖单个图形颜色                            | 优先级高于全局 `color`                          |
| `series.lineStyle.color` | 折线颜色                                    | 折线图颜色需同时考虑 `lineStyle` 与 `itemStyle` |
| `backgroundColor`        | 画布背景色                                  | 与 `color` 无关，透明用 `'transparent'`         |
| `legend.textStyle.color` | 图例文字颜色                                | 图例色块跟随 `color`，文字需单独设置            |

## 使用规范

1. 颜色只在顶层 `color` 里定义一次，系列里不要重复写 `itemStyle.color`，否则换肤时要改十几处。
2. `color` 数组长度要覆盖最大系列数（或数据项数），不够会循环取色导致两个系列同色，用户无法区分。
3. 需要每项不同色时显式设 `colorBy: 'data'`，只改 `color` 数组在柱状图 / 折线图上不会生效。
4. 颜色值不要硬编码在组件里散落：放进项目主题常量（`constant.ts`），图表配置引用常量。
5. 语义色（成功 / 警告 / 危险）与品牌色分开维护，避免主题切换后语义色被覆盖。
6. 颜色对比度要考虑可访问性：浅色背景上用深色系，深色大屏上提亮饱和度，并用 `aria` 描述辅助。
7. 用 `registerTheme` 换肤时，主题里的 `color` 是默认值，`option.color` 会覆盖它，两处都定义时以 option 为准。
8. 导出图片时若需要白底，用 `backgroundColor: '#fff'`，不要靠 CSS 背景，`getDataURL` 不会带上页面背景。

## 反例

```ts
// 错误：柱状图想按数据项上色，只改 color 数组不生效（默认按系列取色）
const option = {
  color: ['#1677ff', '#52c41a', '#faad14'],
  series: [{ type: 'bar', data: [1, 2, 3] }],
}

// 错误：每个系列都写一遍颜色，换肤要改十几处，且遗漏后与其他系列撞色
const series = rows.map((row) => ({
  type: 'line',
  data: row.data,
  itemStyle: { color: '#1677ff' },
}))
```

## 示例

```ts
// 品牌色与语义色统一放常量，图表配置只引用
const CHART_COLORS = ['#1677ff', '#52c41a', '#faad14', '#eb2f96', '#722ed1']
const SEMANTIC_COLOR = { success: '#52c41a', warning: '#faad14', danger: '#f5222d' }

const option = {
  // 按数据项取色：适合「各渠道占比」这类每项需要区分的场景
  colorBy: 'data',
  color: CHART_COLORS,
  backgroundColor: '#fff', // 导出图片需要白底
  tooltip: { trigger: 'item' },
  legend: { textStyle: { color: '#595959' } }, // 图例文字单独设色
  series: [
    {
      type: 'pie',
      data: [
        { name: '线上', value: 1048 },
        { name: '门店', value: 735 },
        { name: '代理', value: 580 },
      ],
      // 只强调异常项时才在数据项上覆盖颜色
      itemStyle: { borderColor: '#fff', borderWidth: 2 },
    },
  ],
}
```
