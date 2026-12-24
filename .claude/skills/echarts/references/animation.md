---
skill: echarts
title: animation
category: option 组件：数据与交互
names: [animation]
summary: 全局动画开关与时长缓动配置，大数据与截图场景必须显式关闭
---

# `animation`

> ECharts（echarts）· 分类：option 组件：数据与交互 · [返回目录](../index.md)

## 用途

控制图表首次渲染与数据更新时的动画行为：是否开启、时长、缓动、延迟，以及「数据量超过阈值自动关闭」的保护。它决定了数据刷新时图表的观感，也直接影响大数据量下的渲染性能与截图稳定性。

## 何时使用 / 何时不用

- 用：实时刷新的大屏需要「更新动画」更短更快，避免图形追赶数据。
- 用：标注、引导类图表需要延迟入场，让重点依次出现。
- 用：服务端渲染、截图导出、自动化测试必须关闭动画拿稳定帧。
- 不用：纯静态图（如导出的报告图），直接关闭动画，没必要引入过渡。
- 不用：只需要某一条系列的特殊入场，配置写在该 `series` 上，不要动全局。
- 不用：想用动画表达数值变化过程（如补间计数），ECharts 动画只作用于图形，文本数值需自己插值。

## 关键 API

| 属性                      | 说明与取值                         | 默认值或注意事项                                |
| ------------------------- | ---------------------------------- | ----------------------------------------------- |
| `animation`               | 是否开启动画                       | 默认 `true`；SSR、截图场景必须设 `false`        |
| `animationThreshold`      | 数据量阈值，超过则自动关闭动画     | 默认 `2000`（以安装版本为准），大屏建议显式调低 |
| `animationDuration`       | 首次渲染动画时长（毫秒）           | 默认约 `1000`；后台看板建议 `300` 以内          |
| `animationEasing`         | 首次渲染缓动                       | 默认 `cubicOut`                                 |
| `animationDelay`          | 首次渲染延迟，可给函数按数据项计算 | 默认 `0`；用于错峰入场                          |
| `animationDurationUpdate` | 数据更新的动画时长                 | 默认约 `300`，实时刷新场景应更短                |
| `animationEasingUpdate`   | 更新动画缓动                       | 默认 `cubicInOut`                               |
| `animationDelayUpdate`    | 更新动画延迟                       | 默认 `0`                                        |

以上属性都可以写在具体 `series` 上覆盖全局值。

## 使用规范

1. 数据量超过 `animationThreshold` 时 ECharts 会自动关动画，因此「为什么大盘没动画」通常不是配置错，而是数据量超了阈值，先算数据条数。
2. 实时刷新（秒级 `setOption`）必须把 `animationDurationUpdate` 调到 `0~200`，否则新旧动画叠加会出现图形滞后于数据。
3. 关闭动画要写在 `setOption` 的配置里（`{ animation: false }`），只在 `init` 传参无效。
4. 服务端渲染与截图导出：`animation: false` + 立即 `renderToSVGString()` / `getDataURL()`，否则拿到的是首帧。
5. `animationDelay` 传函数时入参是数据索引或参数对象（不同图表类型有差异，以官方文档对应系列为准），不要在函数里做重计算。
6. 不要用超长动画（>1500ms）掩盖数据加载慢的问题：用户等待的是数据，不是动画。
7. 移动端与低端设备应缩短或关闭动画，可结合 `matchMedia('(prefers-reduced-motion: reduce)')` 动态决定配置。
8. 动画只是观感，不改变数据结论；涉及对比的关键图表建议关闭动画以便精确读数。

## 反例

```ts
// 错误：只在 init 里传 animation: false，实际不生效
const chart = echarts.init(dom, null, { animation: false } as never)
chart.setOption(option)

// 错误：秒级刷新却保留默认更新动画，图形追不上数据
setInterval(() => chart.setOption(buildOption(latest)), 1000)

// 错误：截图前没关动画，导出的是首帧，柱状图高度全是 0
const url = chart.getDataURL()
```

## 示例

```ts
const option = {
  // 实时看板：首次入场短、更新几乎无动画
  animation: true,
  animationDuration: 300,
  animationEasing: 'cubicOut',
  animationDurationUpdate: 120,
  animationEasingUpdate: 'linear',
  animationThreshold: 1000, // 数据超过 1000 条自动关动画

  xAxis: { type: 'category', data: ['一月', '二月', '三月'] },
  yAxis: { type: 'value' },
  series: [
    {
      type: 'bar',
      data: [120, 200, 150],
      // 单系列微调，不影响全局
      animationDelay: (idx: number) => idx * 40,
    },
  ],
}

// 导出图片 / 服务端渲染时复用同一份配置，只覆盖动画
const snapshotOption = { ...option, animation: false }
```

```ts
// 尊重系统「减少动效」偏好
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
chart.setOption({ ...option, animation: !reduceMotion })
```
