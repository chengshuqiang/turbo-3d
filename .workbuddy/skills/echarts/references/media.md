---
skill: echarts
title: media
category: option 组件：数据与交互
names: [media]
summary: 按容器宽高设置响应式断点，在不同屏幕下切换图例位置、字号与系列形态。
---

# `media`

> ECharts（echarts）· 分类：option 组件：数据与交互
> 返回目录：[index.md](../index.md)

## 用途

`media` 是 option 层面的响应式布局：按容器宽高条件（`maxWidth`、`minWidth`、`maxHeight`…）覆盖部分配置，例如小屏隐藏图例、缩小字号、把横向柱改成竖向。它解决的是「同一个 option 在侧栏折叠、手机、大屏下都要好看」的问题，比在业务层复制多套 option 更易维护。

## 何时使用 / 何时不用

- 用：同一个图表要在手机、平板、桌面、大屏多种宽度下展示。
- 用：需要按容器宽度调整 `legend` 位置、`grid` 边距、`label` 字号。
- 用：窄屏要隐藏次要信息（如 `label`、`axisLabel`）以保住可读性。
- 不用：只需要整体等比缩放，用容器 CSS + `resize()` 即可。
- 不用：小屏需要完全不同的图表类型（如柱图改折线），用业务层条件渲染更清晰。
- 不用：断点超过 3 档，维护成本超过收益，考虑拆组件。

## 关键配置 / API

| 配置项 / 方法                             | 说明与取值                          | 默认值或注意事项                        |
| ----------------------------------------- | ----------------------------------- | --------------------------------------- |
| `query.maxWidth` / `minWidth`             | 容器宽度上限/下限（像素）           | 条件是「容器宽度」，不是窗口宽度        |
| `query.maxHeight` / `minHeight`           | 容器高度上下限                      | 高度驱动的断点较少用                    |
| `query.maxAspectRatio` / `minAspectRatio` | 宽高比条件                          | 以安装版本支持为准                      |
| `option`                                  | 命中条件后覆盖的配置片段            | 只写需要变化的键，不必重复全量 option   |
| `baseOption`                              | 基础配置块                          | 与 `media` 配对使用，未命中的部分继承它 |
| 多条 `media`                              | 数组顺序即匹配优先级                | 只有第一条命中的规则生效                |
| 兜底规则                                  | 不带 `query` 的 `{ option: {...} }` | 放在数组末尾作为默认值                  |

## 使用规范

1. `media` 属于 option 结构，无需额外组件注册，但必须通过 `setOption` 提交完整结构（`baseOption` + `media`）才能生效。
2. 容器高度确定；断点依据容器实际尺寸，`init` 时尺寸为 0 会让 `maxWidth` 条件全部命中，样式从小屏档开始。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；断点切换由 `resize()` 触发重算，不会重建实例。
4. 用 `ResizeObserver` 触发 `resize()`；这是 `media` 生效的前提，只监听 window 时侧栏折叠不会触发断点切换。
5. 坑：`media` 的 `option` 只做浅层覆盖，`series` 数组不会与基础配置按项合并，系列数量或结构要变时需在断点里完整写出。
6. 坑：断点条件是容器尺寸而非屏幕尺寸，同一份代码在侧栏布局中可能长期命中「小屏」规则。
7. 坑：多条规则都命中时只有第一条生效，规则顺序必须从窄到宽（或反之）保持一致，否则出现「大屏用了小屏样式」。
8. 坑：断点里改动 `grid` 边距后，`title`/`legend` 位置不会自动跟随，需要一起覆盖。

## 反例

```ts
// 错误：只监听 window resize，侧栏折叠不触发断点切换
window.addEventListener('resize', () => chart.resize())
```

```ts
// 错误：断点里只写了部分 series，浅覆盖导致系列丢失
media: [{ query: { maxWidth: 500 }, option: { series: [{ type: 'bar' }] } }]
```

## 示例

```ts
const baseOption: echarts.EChartsCoreOption = {
  title: { text: '月度销量', left: 12, top: 8 },
  legend: { top: 8, right: 12, orient: 'vertical' },
  grid: { left: 56, right: 120, top: 48, bottom: 40 },
  xAxis: { type: 'category', data: months },
  yAxis: { type: 'value' },
  series: [{ name: '销量', type: 'bar', barMaxWidth: 28, data: values }],
}

const option: echarts.EChartsCoreOption = {
  baseOption,
  media: [
    {
      query: { maxWidth: 480 }, // 小屏：图例横排到底部、缩小边距
      option: {
        legend: { orient: 'horizontal', left: 'center', top: 'auto', bottom: 0 },
        grid: { left: 40, right: 16, top: 44, bottom: 64 },
        xAxis: { axisLabel: { fontSize: 10, rotate: 30 } },
        series: [{ barMaxWidth: 16 }],
      },
    },
    {
      query: { minWidth: 900 }, // 大屏：留出更多绘图区
      option: { grid: { left: 72, right: 160, top: 56, bottom: 48 } },
    },
    { option: {} }, // 兜底规则放最后
  ],
}
```
