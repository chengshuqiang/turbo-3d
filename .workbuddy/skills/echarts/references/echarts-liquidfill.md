---
skill: echarts
title: echarts-liquidfill
category: 图表类型：扩展包
names: [echarts-liquidfill, liquidFill]
summary: 用波浪水位球展示单个百分比，多值叠加形成层次感，适合大屏指标卡。
---

# `echarts-liquidfill` / `liquidFill`

> ECharts（echarts）· 分类：图表类型：扩展包
> 返回目录：[index.md](../index.md)

## 用途

水波球（水位图）：一个圆形水位随数值升降，水面用正弦波动画表示，`data` 中多个百分比会叠加成多层波浪。视觉上是「装了液体的球」，语义是单个比例的直观表达，常用于大屏的完成率、达成率、健康度指标卡。

## 何时使用 / 何时不用

- 用：大屏上单个百分比指标的强调展示（达成率 78%），需要动效吸引注意。
- 用：多个相关比例叠加（本期/上期/目标）制造层次感。
- 用：指标卡位置有限，需要圆形视觉占位。
- 不用：需要精确读数或对比多个对象，用 `bar`/`gauge` 并在旁边配数字。
- 不用：比例语义不明确（如负值、超过 100%），水波球无法表达。
- 不用：静态报表/打印场景，波浪动画在导出图片时不稳定。

## 关键配置 / API

| 配置项 / 方法                     | 说明与取值                       | 默认值或注意事项                     |
| --------------------------------- | -------------------------------- | ------------------------------------ |
| `type`                            | 固定 `'liquidFill'`              | 需安装并注册扩展，否则类型无法识别   |
| `data`                            | 数字数组，如 `[0.6, 0.5, 0.4]`   | 取值 0~1 的比例；写 60 会溢出球外    |
| `radius`                          | 球半径，如 `'70%'`               | 默认 `'50%'`，容器小时容易溢出       |
| `center`                          | 球心位置                         | 需要给文字标签留出上下空间           |
| `outline.show` / `borderDistance` | 外圈轮廓与间距                   | 关掉轮廓只剩液体，视觉更轻           |
| `backgroundStyle.color`           | 球内背景色                       | 深色底上需显式设置，默认白底会突兀   |
| `itemStyle.opacity`               | 每层水的透明度                   | 多层叠加时逐层递减（0.6/0.4/0.2）    |
| `label.formatter`                 | 中心文字，可用 `{a}`/`{b}`/`{c}` | 默认显示百分比，需确认 `data` 是 0~1 |
| `waveAnimation` / `waveLength`    | 波浪动画开关与波长               | 大屏多图并发时关掉动画降 CPU         |

## 使用规范

1. 扩展必须单独安装并在 `init` 之前注册，且 ECharts 主包版本与其兼容（以安装版本为准）；版本不匹配时常表现为系列不渲染。
2. 容器高度确定且接近正方形；水波球按最小边计算半径，宽扁容器会溢出或缩小。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；波浪是持续动画，不销毁会一直占用 CPU 与定时器。
4. `ResizeObserver` 触发 `resize()`；`radius` 用百分比时随容器变化，改完布局要重新计算。
5. 坑：`data` 必须是 0~1 的比例而不是百分数，传 `60` 表示 60 倍水位，球会被完全填满并溢出。
6. 坑：多层 `data` 会叠加，但颜色相同则看不出层次，需要给每层单独 `itemStyle` 或透明度。
7. 坑：水波球不表达精确数值，中心 `label` 或旁边的数字卡片是必需的，否则读者只能估读。
8. 坑：导出图片时动画帧不确定，静态导出前应关 `waveAnimation` 或直接截取当前帧。
9. 坑：一个页面放多个水波球实例时动画各自计时，会出现明显 CPU 峰值，建议合并到一个实例用多 series + `center` 布局。

## 反例

```ts
// 错误：data 传百分数，球被填满且溢出
series: [{ type: 'liquidFill', data: [78, 60] }] // 应为 [0.78, 0.60]
```

```ts
// 错误：多层水但样式完全相同，看不出层次
series: [{ type: 'liquidFill', data: [0.8, 0.7, 0.6] }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import 'echarts-liquidfill' // 需额外安装并注册，顺序在 init 之前

echarts.use([CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  series: [
    {
      type: 'liquidFill',
      data: [0.68, 0.55, 0.42], // 0~1 的比例，多层波浪
      radius: '72%',
      center: ['50%', '50%'],
      outline: {
        show: true,
        borderDistance: 4,
        itemStyle: { borderWidth: 2, borderColor: '#3f7ef7' },
      },
      backgroundStyle: { color: '#f4f7fd' },
      itemStyle: { opacity: 0.6 }, // 多层叠加靠透明度区分层次
      label: {
        formatter: (p: any) => `${Math.round(p.value * 100)}%`, // 中心必须有数字
        fontSize: 28,
        color: '#1f2d3d',
        insideColor: '#1f2d3d',
      },
      waveAnimation: true,
      waveLength: '70%',
    },
  ],
}
```
