---
skill: ant-design-charts
title: Sankey
category: 关系类图表
names: [Sankey]
summary: 桑基图，用带宽度量的连线展示流向与逐级拆解，数据为 nodes 加 links
---

# `Sankey`

> 返回目录：[index.md](../index.md)

## 用途

桑基图把流向画成左右分层的节点与带宽度量的连线：节点表示阶段或分类，连线宽度表示流量，流量在节点处被拆分或合并。它适合展示"总量从哪来、到哪去、中间怎么分叉"，例如预算分配、用户路径转化、能源流向。数据是 `nodes` + `links`（`source` / `target` / `value`）。

## 何时使用 / 何时不用

- 用：总量需要在多个层级间按流向拆解，且希望同时看到拆分比例。
- 用：展示用户路径中的分支与流失。
- 用：节点数适中（10~30）、层级 2~4 层。
- 不用：表达简单的整体构成，用 `Pie` / `Treemap` 就够。
- 不用：稠密的双向多对多关系，改用 `Chord`。
- 不用：只需看总流入流出而不关心拆分路径，用 `Bar` 更清晰。

## 关键配置

| 配置项                        | 说明与取值                 | 默认值或注意事项                                      |
| ----------------------------- | -------------------------- | ----------------------------------------------------- |
| `data`                        | `{ nodes, links }`         | `links` 里 `source` / `target` 必须是节点 `name`/`id` |
| `sourceField` / `targetField` | 连线的两端字段名           | 与数据 key 完全一致                                   |
| `weightField` / `valueField`  | 流量字段                   | 决定连线宽度，必须同单位                              |
| `nodeAlign`                   | 节点对齐方式（左/右/两端） | 影响层数观感，以安装版本为准                          |
| `colorField`                  | 2.x 分类着色               | 1.x 用 `seriesField`，不要混写                        |
| `scale.color.range`           | 固定色板                   | 按一级分类给色，保证跨图一致                          |

## 使用规范

1. 数据必须无环：先做一次环检测，有环时布局会报错或渲染异常。
2. 节点名称要唯一并复用同一个字符串：同一实体写成两种名称会被当成两个节点，连线断开。
3. 每个节点的流入总量与流出总量应大致平衡（除非是最左/最右端），不平衡说明数据缺失。
4. 层级控制在 2~4 层，层数过多时连线交叉严重。
5. 流量单位必须统一，禁止把金额与人数混在同一张桑基图里。
6. 颜色只表达一级分类，不要再用颜色深浅表达流量，双通道会互相干扰。

## 反例

错误：数据有环，布局失败。

```tsx
// 错误：A→B→C→A 闭环
const data = {
  nodes: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
  links: [
    { source: 'A', target: 'B', value: 10 },
    { source: 'B', target: 'C', value: 8 },
    { source: 'C', target: 'A', value: 3 },
  ],
}
```

## 示例

```tsx
import { useMemo } from 'react'
import { Sankey } from '@ant-design/plots'

export default ({ flows }: { flows: any[] }) => {
  const data = useMemo(() => {
    // 节点名必须唯一且与 links 完全一致
    const names = Array.from(new Set(flows.flatMap((f) => [f.from, f.to])))
    return {
      nodes: names.map((name) => ({ name })),
      links: flows.map((f) => ({ source: f.from, target: f.to, value: Number(f.value) })),
    }
  }, [flows])

  const config = useMemo(
    () => ({
      data,
      sourceField: 'source',
      targetField: 'target',
      weightField: 'value',
      // 固定色板，保证同层级同色
      scale: { color: { range: ['#5B8FF9', '#5AD8A6', '#F6BD16', '#E8684A', '#6DC8EC'] } },
      legend: { position: 'bottom' },
      autoFit: true,
    }),
    [data],
  )

  return (
    <div style={{ width: '100%', height: 440 }}>
      <Sankey {...config} />
    </div>
  )
}
```
