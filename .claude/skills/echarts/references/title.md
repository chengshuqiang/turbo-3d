---
skill: echarts
title: title
category: option 组件：数据与交互
names: [title]
summary: 绘制图表主标题与副标题，用于说明指标口径、单位与统计时间范围。
---

# `title`

> ECharts（echarts）· 分类：option 组件：数据与交互
> 返回目录：[index.md](../index.md)

## 用途

`title` 在 option 顶层绘制主标题（`text`）与副标题（`subtext`），是读者理解图表口径的第一信息源。它绘制在 canvas 内，随图表一起缩放与导出；位置通过 `left/top/right/bottom` 控制，但**不参与 `grid` 的布局计算**，需要手动避让。

## 何时使用 / 何时不用

- 用：图表需要说明指标名、单位、时间范围（建议放 `subtext`）。
- 用：一图多区（多 `grid`）时给整体或分区加标题。
- 用：导出图片场景，标题必须随图一起导出（DOM 标题不会进图片）。
- 不用：标题已由页面 DOM 承担且图表会被多次复用，避免重复显示。
- 不用：需要富文本排版或可交互链接，用 DOM 或 `graphic`。
- 不用：正文说明（数据来源、注释），超过两行会挤压绘图区。

## 关键配置 / API

| 配置项 / 方法                 | 说明与取值                          | 默认值或注意事项                   |
| ----------------------------- | ----------------------------------- | ---------------------------------- |
| `text` / `subtext`            | 主标题 / 副标题文本                 | 副标题适合放单位、口径、时间范围   |
| `left`/`top`/`right`/`bottom` | 定位，数字或百分比，也可 `'center'` | 默认 `'auto'`，会贴在左上角        |
| `textStyle` / `subtextStyle`  | 字号、颜色、字重、`fontFamily`      | 深色主题下必须显式设色             |
| `textAlign`                   | 文本水平对齐                        | 与 `left: 'center'` 配合可精确居中 |
| `itemGap`                     | 主副标题间距                        | 默认 10，副标题较长时可加大        |
| `link` / `target`             | 标题可点击跳转                      | 需要用户可发现性时谨慎使用         |
| `backgroundColor` / `padding` | 标题块底色与内边距                  | 可做标题条效果                     |
| `id`                          | 多标题时的标识                      | 数组形式多标题建议都写 `id`        |

## 使用规范

1. 按需注册 `TitleComponent`；漏注册时标题不显示且无提示，是最容易被误判为「样式写错」的一类问题。
2. 容器高度确定；`title` 占用的高度不会被自动扣除，必须在 `grid.top` 中预留（通常 40~56px）。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；文案变更 merge 即可，不需要重建。
4. `ResizeObserver` 触发 `resize()`；长标题在窄容器会溢出画布，需在业务层截断或改用 `subtext` 换行。
5. 坑：`title` 与 `grid.top` 不协调时标题会压在绘图区上，看起来像「坐标轴被截断」。
6. 坑：`left: 'center'` 与 `textAlign` 搭配不当时文字会偏出一半宽度，居中应同时设 `left: 'center'` 与 `textAlign: 'center'`。
7. 坑：数组形式多标题时若都不写 `id`，后续 `setOption` 增量更新可能匹配到错误的那一个。
8. 坑：标题不换行，超长文本会直接超出画布，需自己在业务层做字数控制。

## 反例

```ts
// 错误：标题压在绘图区上（grid.top 没给标题留空间）
title: { text: '月度销量' },
grid: { top: 4 }
```

```ts
// 错误：只写 left: 'center'，文字仍以左上角为锚点，视觉偏右
title: { text: '月度销量', left: 'center' }
// 应补 textAlign: 'center'
```

## 示例

```ts
const option: echarts.EChartsCoreOption = {
  title: {
    text: '月度销量', // 主标题
    subtext: '单位：万件 · 数据口径：已支付订单', // 副标题写清单位与口径
    left: 16,
    top: 8,
    itemGap: 6,
    textStyle: { fontSize: 16, fontWeight: 'bold', color: '#1f2d3d' },
    subtextStyle: { fontSize: 11, color: '#8892a6' },
  },
  grid: { left: 56, right: 24, top: 64, bottom: 40 }, // 为标题预留高度
  tooltip: { trigger: 'axis' },
  xAxis: { type: 'category', data: ['1月', '2月', '3月', '4月'] },
  yAxis: { type: 'value', name: '万件' },
  series: [{ name: '销量', type: 'bar', barMaxWidth: 28, data: [12.4, 9.8, 15.2, 13.6] }],
}
```
