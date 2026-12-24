---
skill: ant-design-charts
title: FishboneDiagram
category: 关系图（@ant-design/graphs）
names: [FishboneDiagram]
summary: 鱼骨图，把问题作为鱼头、按人机料法环等原因分支归集影响因素
---

# `FishboneDiagram`

> 返回目录：[index.md](../index.md)

## 用途

鱼骨图（因果图）把待分析的问题画在鱼头，主干两侧延出若干原因分支（常见分类：人、机、料、法、环），每条分支下再挂具体原因。它用于根因分析的结构化呈现，数据形态是"根节点 + 多层子节点"的树，由组件按鱼骨布局自动排布，不需要手工算坐标。

## 何时使用 / 何时不用

- 用：复盘会、质量分析，需要把零散原因归到几个固定维度下。
- 用：原因之间有明确归类（人员、设备、物料、方法、环境）。
- 用：需要一次性展示"问题 + 全部候选原因"，强调结构而非顺序。
- 不用：表达执行顺序或时间线，鱼骨不是流程，改用 `FlowGraph`。
- 不用：原因之间存在多对多依赖，改用 `Graph`。
- 不用：只用一句结论说明原因，文字段落比图更省空间。

## 关键配置

| 配置项             | 说明与取值                  | 默认值或注意事项                             |
| ------------------ | --------------------------- | -------------------------------------------- |
| `data`             | 树结构或 `{ nodes, edges }` | 根节点即"问题"（鱼头），一级子节点为原因分类 |
| `node` / `nodeCfg` | 节点文本与样式              | 键名随 graphs 版本不同，以安装版本为准       |
| `edge` / `edgeCfg` | 连线样式                    | 鱼骨图的边是结构骨架，建议弱化颜色           |
| `label`            | 节点文本配置                | 分支名要短，长句会互相挤压                   |
| `behaviors`        | 缩放、拖拽                  | 原因多时需要拖动画布，移动端要限制缩放       |
| `autoFit`          | 容器自适应                  | 容器需固定宽高，否则画布为 0                 |

## 使用规范

1. 根节点只放一个明确的问题陈述（"交付延迟率上升"），不要写成一句话结论。
2. 一级分支固定 4~6 个分类，多了会挤成刺猬；分类名统一用 2~4 个字。
3. 每个分支下原因数量控制在 5 个以内，超出时说明该分支还能再拆一层或应该先合并。
4. 节点文本长度直接决定可读性：超过 12 个字的描述放到 tooltip 或备注里。
5. 鱼骨图表达因果关系而非顺序，不要用它画审批流或时序任务（改用 `FlowGraph`）。
6. 容器建议接近 16:9，鱼骨是横向展开的结构，正方形会浪费纵向空间。
7. 节点数量多时先折叠次要分支，展开交互由 `behaviors` 提供，不要指望全量堆在一个屏里。

## 反例

错误：用鱼骨图表达流程顺序。

```tsx
// 错误：鱼骨没有方向与先后语义，审批链路要画成流程
const data = {
  nodes: [{ id: 'submit' }, { id: 'review' }, { id: 'approve' }],
  edges: [{ source: 'submit', target: 'review' }],
}
```

错误：一级分支塞了十几个，图变成一团线。

```tsx
// 错误：分支过多，节点文本互相压盖
const data = {
  nodes: categories.map((c) => ({ id: c })),
  edges: categories.map((c) => ({ source: 'root', target: c })),
}
```

## 示例

```tsx
import { useMemo } from 'react'
import { FishboneDiagram } from '@ant-design/graphs'

export default ({ causes }: { causes: any[] }) => {
  const data = useMemo(() => {
    // 根节点是问题，一级子节点是原因分类（人/机/料/法/环）
    const nodes = [{ id: 'root', label: '交付延迟率上升' }]
    const edges: any[] = []
    causes.forEach((group) => {
      nodes.push({ id: group.id, label: group.name })
      edges.push({ source: 'root', target: group.id })
      ;(group.items || []).forEach((item: any) => {
        nodes.push({ id: item.id, label: item.name })
        edges.push({ source: group.id, target: item.id })
      })
    })
    return { nodes, edges }
  }, [causes])

  return (
    <div style={{ width: '100%', height: 480 }}>
      <FishboneDiagram data={data} autoFit />
    </div>
  )
}
```
