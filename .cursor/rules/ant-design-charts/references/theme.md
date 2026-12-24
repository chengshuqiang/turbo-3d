---
skill: ant-design-charts
title: theme
category: G2 配置项：坐标轴、交互与外观
names: [theme]
summary: 统一图表主题配色与字号，内置 classic 与 classicDark 两套主题
---

# `theme`

> 返回目录：[index.md](../index.md)

## 用途

`theme` 是全局外观配置，用 `{ type: 'classic' }` 或 `{ type: 'classicDark' }` 切换整套配色与文字样式。它影响色板、背景、坐标轴与图例的默认颜色，是让图表与产品设计系统（亮色/暗色）保持一致的最省事方式。在 config 里它属于"整图级"设置，优先级低于具体的 `scale.color` / `style`。

## 何时使用 / 何时不用

- 用：应用支持亮/暗主题切换，图表需要跟着切。
- 用：需要统一多张图的默认色板与字号，减少逐图配置。
- 用：快速验证配色方案（切换 theme 比改十几个色值快）。
- 不用：需要品牌色精确落地（应配 `scale.color.range`，主题色板只是默认值）。
- 不用：单图特例调整（改 `style` 更精准，改主题会牵连其他图）。
- 不用：主题切换后仍需逐图微调时，说明该建立统一的配置工厂，而不是到处覆盖。

## 关键配置

| 配置项                  | 说明与取值                          | 默认值或注意事项                   |
| ----------------------- | ----------------------------------- | ---------------------------------- |
| `theme.type`            | 主题名：`classic`、`classicDark` 等 | 可用值与版本相关，以安装版本为准   |
| 与 `scale.color` 的关系 | 色板的最终取值                      | `scale.color.range` 优先于主题色板 |
| 与 `style` 的关系       | 图形样式                            | `style` 优先于主题默认样式         |
| 1.x 对应写法            | `theme` 对象或 `defaultTheme`       | 1.x 结构不同，迁移时不要照搬       |
| 容器背景                | 主题只改图表内部背景                | 外层容器背景需自行跟随主题         |

## 使用规范

1. 全站统一由一处计算 `theme`（如根据主题 Context），不要在每个图表里各写一遍。
2. 切换主题时外层容器背景要同步切换，图表内部背景与页面背景不一致会出现"白框"。
3. 暗色主题下检查色板对比度：默认色板中的浅色在深底上几乎不可见，必要时覆盖 `scale.color.range`。
4. `theme` 不负责字体族，字体仍由页面 CSS 决定，图表内字号只做微调。
5. 品牌色要精确时用 `scale.color.range` 覆盖，不要修改主题对象的色板（升级会失效）。
6. 1.x 与 2.x 的主题配置结构不同，升级时重写，不要保留旧字段。

## 反例

错误：图表用暗色主题，但外层容器仍是白底，出现白色方块。

```tsx
// 错误：只改图表主题，容器背景没跟着改
<div style={{ background: '#fff' }}>
  <Line {...config} theme={{ type: 'classicDark' }} />
</div>
```

错误：在每张图里各写一份主题配置，后期无法统一维护。

```tsx
// 错误：主题应集中计算后下发
<Line theme={{ type: 'classic' }} />
<Column theme={{ type: 'classic' }} />
```

## 示例

```tsx
import { useMemo } from 'react'
import { Column } from '@ant-design/plots'

export default ({ data, dark }: { data: any[]; dark: boolean }) => {
  const config = useMemo(
    () => ({
      data,
      xField: 'month',
      yField: 'value',
      // 主题集中计算，亮暗切换只需改 status 判断
      theme: { type: dark ? 'classicDark' : 'classic' },
      // 品牌色仍用 scale 覆盖，主题只提供默认色板
      scale: { color: { range: ['#5B8FF9', '#5AD8A6'] } },
      autoFit: true,
    }),
    [data, dark],
  )

  // 容器背景要跟随主题，否则图表与页面出现色块边界
  return (
    <div style={{ width: '100%', height: 320, background: dark ? '#141414' : '#fff' }}>
      <Column {...config} />
    </div>
  )
}
```
