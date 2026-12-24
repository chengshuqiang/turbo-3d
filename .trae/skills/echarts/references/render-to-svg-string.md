---
skill: echarts
title: renderToSVGString
category: 实例 API
names: [renderToSVGString]
summary: 服务端或 Node 环境把图表渲染成 SVG 字符串，用于邮件报表与图片导出
---

# `renderToSVGString`

> ECharts（echarts）· 分类：实例 API · [返回目录](../index.md)

## 用途

在无浏览器 DOM 的环境（Node 服务、SSR、定时任务）把图表渲染成 SVG 字符串，直接写入 HTML 邮件、PDF 或图片文件。它走的是「SSR 模式实例」：`init` 的第一个参数传 `null`、`renderer` 必须是 `'svg'`、`ssr: true`，图表不挂载到任何容器，只在内存中生成矢量结果。

## 何时使用 / 何时不用

- 用：服务端定时生成日报图片 / 邮件内嵌图表。
- 用：导出 PDF 时需要矢量图（比 `getDataURL` 转 canvas 更清晰）。
- 用：无头环境做图表截图测试。
- 不用：浏览器里只需要下载图片，用 `getDataURL`。
- 不用：需要 WebGL 图表（`echarts-gl`、地图 3D），SVG 渲染器不支持。
- 不用：需要交互（tooltip、缩放、点击），SSR 模式没有事件。

## 关键 API

| 项                                         | 说明与取值                         | 默认值或注意事项                                   |
| ------------------------------------------ | ---------------------------------- | -------------------------------------------------- |
| `echarts.init(null, theme, opts)`          | SSR 初始化：`dom` 传 `null`        | 必须同时给 `renderer: 'svg'` 与 `ssr: true`        |
| `opts.width` / `opts.height`               | 输出画布尺寸（像素）               | 必填，SSR 下没有容器可测量                         |
| `opts.renderer`                            | `'svg'`                            | SSR 只支持 svg，canvas 需要额外原生依赖            |
| `chart.renderToSVGString()`                | 返回 SVG 字符串                    | 在 `setOption` 之后调用                            |
| `chart.dispose()`                          | 释放实例                           | 必须调用，否则批量生成会累积内存                   |
| `echarts.renderToSVGString(option, opts?)` | 静态方法：直接由 option 生成字符串 | 只有部分版本提供，是否可用以安装版本的类型声明为准 |

## 使用规范

1. `init` 的 `dom` 必须是 `null`，传真实 DOM 会在 SSR 环境抛错；`opts` 里 `width` / `height` 必填。
2. 关闭动画：`setOption({ animation: false, ... })`，否则 SSR 输出的是动画首帧，图形可能还没就位。
3. 按需引入时仍要 `echarts.use([...])` 注册所用图表与组件，SSR 不会自动补全。
4. 每次生成都要 `dispose()`，放在 `finally` 里，异常时也要释放。
5. 字体在服务端不一定存在：SVG 里的文字依赖客户端字体，服务端生成的图片若统一字体，需在 SVG 中显式指定系统已安装的字体族。
6. 图片、富文本等资源在 SSR 下不会自动加载，需要提前转成内联的 dataURL。
7. 输出给前端展示时要设置 `Content-Type: image/svg+xml`，或直接内联进 HTML。
8. 复杂图表（地图、自定义系列）在 SSR 下需要额外注册对应的 geo / map 数据，否则渲染为空白。

## 反例

```ts
// 错误：dom 传了容器、renderer 用默认 canvas，SSR 下直接报错或输出空白
const chart = echarts.init(document.getElementById('chart')!)
const svg = chart.renderToSVGString()

// 错误：没有 dispose，循环生成 100 张图后内存暴涨
for (const row of rows) {
  const chart = echarts.init(null, null, { renderer: 'svg', ssr: true, width: 600, height: 400 })
  chart.setOption(buildOption(row))
  files.push(chart.renderToSVGString())
}
```

## 示例

```ts
import * as echarts from 'echarts'

export function renderChartToSvg(option: echarts.EChartsOption) {
  const chart = echarts.init(null, null, {
    renderer: 'svg',
    ssr: true,
    width: 720,
    height: 400,
    // 高倍屏适配交给输出端，SSR 下保持 1 即可
    devicePixelRatio: 1,
  })

  try {
    chart.setOption({
      animation: false, // 关键：没有动画，输出稳定帧
      ...option,
    })
    return chart.renderToSVGString()
  } finally {
    chart.dispose() // 无论如何都要释放
  }
}
```

```ts
// 服务端接入：直接返回 SVG
app.get('/report/chart.svg', async (_req, res) => {
  const svg = renderChartToSvg({
    xAxis: { type: 'category', data: ['一月', '二月', '三月'] },
    yAxis: { type: 'value' },
    series: [{ type: 'bar', data: [120, 200, 150] }],
  })
  res.type('image/svg+xml').send(svg)
})
```
