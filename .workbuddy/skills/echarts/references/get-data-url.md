---
skill: echarts
title: getDataURL
category: 实例 API
names: [getDataURL, getConnectedDataURL]
summary: 把当前图表导出为图片 DataURL，支持指定格式、分辨率与背景色。
---

# `getDataURL` / `getConnectedDataURL`

> ECharts（echarts）· 分类：实例 API
> 返回目录：[index.md](../index.md)

## 用途

`getDataURL(opts)` 把实例当前画面导出为 Base64 图片地址（PNG/JPEG/SVG），可直接做 `<img src>` 预览、触发下载或上传给后端归档。`getConnectedDataURL` 用于把 `echarts.connect` 联动的多个实例拼成一张图，适合「多图一屏」的报表快照。

## 何时使用 / 何时不用

- 用：需要「导出图片/保存报表快照」功能。
- 用：需要把图表嵌入富文本、邮件或 PDF 生成流程（传 DataURL 给后端）。
- 用：需要高分辨率输出（`pixelRatio` 2~3）。
- 不用：需要可交互的分享，导出静态图会丢失 tooltip 与缩放。
- 不用：需要矢量可编辑图形，SVG 渲染器导出更合适，但仍非设计稿。
- 不用：只是要展示，直接用 DOM 截图工具会更省事（但要处理 canvas 跨域）。

## 关键配置 / API

| 方法                           | 说明与取值                         | 默认值或注意事项                          |
| ------------------------------ | ---------------------------------- | ----------------------------------------- |
| `getDataURL({ type })`         | `'png'`/`'jpeg'`/`'svg'`           | SVG 需实例用 `renderer: 'svg'` 创建       |
| `pixelRatio`                   | 输出倍率，如 2~3                   | 默认 1；过大（>4）会有明显内存与耗时开销  |
| `backgroundColor`              | 背景色，如 `'#fff'`                | 默认透明，JPEG 必须显式给出（否则黑底）   |
| `excludeComponents`            | 导出时排除的组件，如 `['toolbox']` | 避免把工具按钮画进图片                    |
| `getConnectedDataURL({ ... })` | 导出联动组内所有实例               | 需配合 `echarts.connect` 且有共同 `group` |
| 返回格式                       | `data:image/png;base64,...`        | 直接可用于 `<img src>` 或下载             |

## 使用规范

1. 与组件注册无关，但导出的内容取决于已注册组件；漏注册的组件不会出现在图片里（本来也没渲染）。
2. 容器高度确定且**可见**；在 `display: none` 或高度为 0 的容器上导出会得到空白图，这是最典型的「导出白图」原因。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()` 后无法再导出，导出动作要在销毁前完成。
4. 导出前先 `resize()` 并等一帧（`requestAnimationFrame`），确保布局与动画状态已落定。
5. 坑：容器隐藏时导出为空白，需要先在可视区域渲染（或临时移到屏幕外但保持尺寸）再导出。
6. 坑：图片/图标类资源（`graphic` 的 `image`、`symbol: 'image://'`）若跨域且未开 CORS，canvas 会被污染，`getDataURL` 抛安全错误。
7. 坑：`type: 'jpeg'` 不设 `backgroundColor` 会得到黑底图，报表场景必须显式给白底。
8. 坑：动画进行中导出会截到某一帧的中间状态，建议导出前关闭 `animation` 或等 `finished` 事件。
9. 坑：中文与自定义字体在 SVG 渲染器下依赖目标环境字体，跨机器查看可能变形。

## 反例

```ts
// 错误：容器被隐藏后导出，得到空白图片
document.getElementById('chart')!.style.display = 'none'
const url = chart.getDataURL()
```

```ts
// 错误：导出 JPEG 没给背景色，图片是黑底
chart.getDataURL({ type: 'jpeg' })
```

## 示例

```ts
import * as echarts from 'echarts/core'

const chart = echarts.init(document.getElementById('chart')!, undefined, { renderer: 'canvas' })

// 导出前确保容器可见、尺寸正确，并等布局落定
function exportImage() {
  chart.resize()
  requestAnimationFrame(() => {
    const url = chart.getDataURL({
      type: 'png',
      pixelRatio: 2, // 高分辨率输出
      backgroundColor: '#fff', // 报表需要白底，JPEG 更是必需
      excludeComponents: ['toolbox'], // 不把工具按钮画进图片
    })
    const a = document.createElement('a')
    a.href = url
    a.download = 'chart.png'
    a.click()
  })
}

// 联动多图导出为一张图（需先 echarts.connect(group)）
function exportConnected() {
  const url = chart.getConnectedDataURL({
    type: 'png',
    pixelRatio: 2,
    backgroundColor: '#fff',
  })
  console.log('联动组快照长度', url.length)
}
```
