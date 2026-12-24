---
skill: echarts
title: aria
category: option 组件：数据与交互
names: [aria]
summary: 为图表生成读屏文本与色弱纹理，让 canvas 内容对辅助技术可读。
---

# `aria`

> ECharts（echarts）· 分类：option 组件：数据与交互
> 返回目录：[index.md](../index.md)

## 用途

`aria` 在 option 顶层为图表附加无障碍信息：开启后 ECharts 会把图表内容生成一段自然语言描述写入容器的 `aria-label`，供屏幕阅读器朗读；还可开启 `decal` 用纹理图案替代纯色区分系列。canvas 本身对读屏软件是不可见的，`aria` 是让它「可读」的唯一官方手段。

## 何时使用 / 何时不用

- 用：面向公众或内部办公系统的正式页面，需要满足无障碍/等保合规要求。
- 用：图表是唯一信息载体（没有等价表格）时，必须提供文字描述。
- 用：需要照顾色觉障碍用户，用 `decal` 纹理区分系列。
- 不用：纯装饰性图表（无信息量），应直接从无障碍树中隐藏容器。
- 不用：已有等价数据表格时，描述可选择简写，避免重复朗读。
- 不用：只在大屏轮播展示的看板（无键鼠/读屏交互），优先保证性能。

## 关键配置 / API

| 配置项 / 方法                     | 说明与取值                             | 默认值或注意事项                     |
| --------------------------------- | -------------------------------------- | ------------------------------------ |
| `aria.enabled`                    | 是否开启无障碍                         | 默认 `false`，必须显式打开           |
| `aria.label.description`          | 自定义整体描述，覆盖自动生成           | 自动生成内容冗长，重要图表建议手写   |
| `aria.label.general.withTitle`    | 有标题时的描述模板                     | 默认包含标题与系列概览               |
| `aria.label.general.withoutTitle` | 无标题时的描述模板                     | 建议在模板中补齐业务口径             |
| `aria.label.series.maxCount`      | 每个系列最多描述多少个数据项           | 数据多时控制朗读长度                 |
| `aria.decal.show`                 | 是否用纹理图案区分系列                 | 默认 `false`；与配色同时使用效果最佳 |
| `aria.decal.decals`               | 自定义纹理（`symbol`/`dashArrayX` 等） | 不配则用默认图案集                   |

## 使用规范

1. 按需注册 `AriaComponent`；漏注册时 `aria` 配置被忽略且无提示，容器不会出现 `aria-label`。
2. 容器作为可访问元素需要有语义：给外层加 `role="img"` 与 `aria-label` 兜底，避免读屏把 canvas 当空节点。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`aria` 变更 merge 即可生效。
4. `ResizeObserver` 触发 `resize()` 与无障碍无关，但容器被隐藏（`display: none`）时 `getDataURL` 与描述生成都可能异常。
5. 坑：`aria.enabled` 默认关闭，不显式打开等于没有无障碍支持——这是最常被漏掉的一步。
6. 坑：自动生成的描述会把所有系列与数据项罗列出来，几十个类目时读屏体验极差，须用 `label.description` 或 `maxCount` 控制。
7. 坑：`decal` 会改变视觉样式（系列变成纹理填充），设计稿需要同步确认，不能上线前临时打开。
8. 坑：描述文字里不要堆砌数值细节，读屏用户需要的是结论（趋势、极值、异常）而不是数据表。

## 反例

```ts
// 错误：只写了 aria.label 却没打开 enabled，描述完全不生效
aria: {
  label: {
    description: '2024 年销量趋势'
  }
}
```

```ts
// 错误：30 个类目全部自动朗读，读屏用户需听数十秒
aria: {
  enabled: true
}
```

## 示例

```ts
const option: echarts.EChartsCoreOption = {
  aria: {
    enabled: true, // 必须显式开启
    label: {
      description: '2024 年上半年销量趋势：整体上升，6 月达到峰值 1034 件，2 月为最低点 701 件。',
      general: { withTitle: '这是一个展示{title}的图表。' },
      series: { maxCount: 5 }, // 控制朗读长度，避免罗列全部数据
    },
    decal: { show: true }, // 用纹理辅助色觉障碍用户区分系列
  },
  title: { text: '2024 年上半年销量', left: 12 },
  tooltip: { trigger: 'axis' },
  xAxis: { type: 'category', data: ['1月', '2月', '3月', '4月', '5月', '6月'] },
  yAxis: { type: 'value' },
  series: [{ name: '销量', type: 'line', data: [820, 701, 932, 901, 934, 1034] }],
}

// 容器同时给语义角色，保证读屏能定位到图表
// <div id="chart" role="img" aria-label="2024 年上半年销量趋势图" style="height: 320px" />
```
