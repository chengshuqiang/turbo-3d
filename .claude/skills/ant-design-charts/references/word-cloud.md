---
skill: ant-design-charts
title: WordCloud
category: 分布类图表
names: [WordCloud]
summary: 词云图，用字号表达词频高低，只适合做概览不适合精确比较
---

# `WordCloud`

> 返回目录：[index.md](../index.md)

## 用途

词云把词条排布在画布内，字号（有时还有颜色）对应词频或权重，用于给出一眼可见的"关键词概览"。它的信息价值在"哪些词最大"，不在"具体频次多少"。数据形态是"词 + 权重"的数组，通常来自分词与频次统计结果。

## 何时使用 / 何时不用

- 用：快速呈现一批文本的高频关键词（评论、工单、搜索词）。
- 用：汇报页/大屏需要视觉化地展示"大家都在说什么"。
- 用：词条数量 50~200 之间，且已做过停用词与同义词清洗。
- 不用：需要精确比较词频，用横向 `Bar`（长度可精确比较）。
- 不用：词条超过 300 条或长词很多，画布无法排布，会出现大量截断。
- 不用：权重差异很小（相差不到 10%），字号差异肉眼不可辨。

## 关键配置

| 配置项                      | 说明与取值                 | 默认值或注意事项                    |
| --------------------------- | -------------------------- | ----------------------------------- |
| `data`                      | 词与权重数组               | 需先做停用词、同义词合并            |
| `wordField`                 | 词字段                     | 词长建议 ≤ 6 字，长词在画布中难排布 |
| `weightField` / `sizeField` | 权重字段                   | 权重需归一化，避免个别极值撑爆字号  |
| `colorField`                | 2.x 词色字段（如情感极性） | 1.x 用 `seriesField`，不要混写      |
| `fontSize` 范围             | 字号上下限                 | 不设上限时最大词会占满画布          |
| `spiral` / 布局参数         | 排布算法                   | 词多时布局耗时明显，以安装版本为准  |

## 使用规范

1. 词条控制在 50~200 个，超过 300 个布局会明显变慢，且小词变成噪点。
2. 权重先归一化并限制字号上下限，否则单个极值词会吃满画布。
3. 长词要截断或过滤：8 个汉字以上的词在紧凑布局里几乎一定会被挤掉。
4. 词云不能用于精确比较，若结论依赖具体频次，必须配一张 `Bar` 或表格。
5. 颜色不要同时表达权重和情感两个维度，选一个（通常颜色表达极性，字号表达频次）。
6. 布局有随机性：同一份数据两次渲染的排布可能不同，需要稳定截图时先固定随机种子（以安装版本为准）。
7. 词云对容器尺寸敏感，宽高比接近 4:3 或 16:9 时排布效果最好。

## 反例

错误：权重不归一化，一个词占满半张图。

```tsx
// 错误：没有字号上限
const config = { data: words, wordField: 'text', weightField: 'count' }
```

错误：用词云下"词频下降了 3%"这类精确结论。

```tsx
// 错误：字号差异是视觉效果，不承载精确比例
const config = { data: words, wordField: 'text', sizeField: 'count', colorField: 'text' }
```

## 示例

```tsx
import { useMemo } from 'react'
import { WordCloud } from '@ant-design/plots'

export default ({ words }: { words: any[] }) => {
  const config = useMemo(
    () => ({
      // 已做停用词过滤与同义词合并的词频数据
      data: words,
      wordField: 'text',
      weightField: 'count',
      // 颜色表达情感极性，字号表达频次，两个通道分工明确
      colorField: 'sentiment',
      // 限制字号范围，避免极值词占满画布
      fontSize: [12, 64],
      legend: { position: 'bottom' },
      autoFit: true,
    }),
    [words],
  )

  return (
    <div style={{ width: '100%', height: 400 }}>
      <WordCloud {...config} />
    </div>
  )
}
```
