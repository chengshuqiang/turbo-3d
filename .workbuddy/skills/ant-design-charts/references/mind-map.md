---
skill: ant-design-charts
title: MindMap
category: 关系图（@ant-design/graphs）
names: [MindMap]
summary: 可折叠展开的思维导图，用于梳理多级主题与子项结构
---

# `MindMap`

> 返回目录：[index.md](../index.md)

## 用途

（本页对应 `@ant-design/graphs` 的交互版思维导图。）组件以中心主题为根，向两侧（或单侧）放射出多级子主题，节点支持折叠/展开，画布可拖拽缩放。它适合把一段复杂内容拆成可视层级，让读者在同屏内掌握结构全貌。数据是树结构或 `{ nodes, edges }`。

## 何时使用 / 何时不用

- 用：内容梳理、方案拆解、需求脑图，层级 3~5 层。
- 用：需要交互折叠，避免一次性把所有细节铺开。
- 用：需要拖拽编辑或动态增删节点的场景。
- 不用：只是静态展示层级且不可交互，用 plots 版 `MindMap` 即可，不必引入 graphs 包。
- 不用：单向流程或时序，改用 `FlowGraph`。
- 不用：严格的上下级汇报关系，改用 `OrganizationGraph`。

## 关键配置

| 配置项             | 说明与取值                  | 默认值或注意事项                       |
| ------------------ | --------------------------- | -------------------------------------- |
| `data`             | 树结构或 `{ nodes, edges }` | 根节点唯一，`id` 唯一                  |
| `node` / `nodeCfg` | 节点文本、配色、尺寸        | 键名随 graphs 版本不同，以安装版本为准 |
| `edge` / `edgeCfg` | 连线样式                    | 建议弱化连线，突出节点文本             |
| `layout`           | 放射/左右分布参数           | 一级分支过多会挤在一侧，需控制分支数   |
| `behaviors`        | 折叠展开、拖拽、缩放        | 移动端限制缩放，避免与页面滚动冲突     |
| `autoFit`          | 容器自适应                  | 容器必须有确定宽高                     |

## 使用规范

1. 根节点只放一个主题，一级分支控制在 4~8 个；超过后放射布局会互相压盖。
2. 单节点文本控制在 12 个汉字以内，长文本用 tooltip 补充，不要靠缩小字号。
3. 默认折叠到 2~3 层，深层细节按需展开，避免首屏信息过载。
4. 需要拖拽编辑时，必须把编辑结果回写到状态并保持 `id` 稳定，否则节点会重新排布。
5. 纯静态展示不要引入 graphs 包，plots 版 `MindMap` 体积更小。
6. 两个 `MindMap`（graphs 版与 plots 版）不要同时导入，导入名相同，容易误用。
7. 容器宽高都要给足（≥ 640×480），放射布局在小尺寸下会退化成一条线。

## 反例

错误：纯静态展示却引入 graphs 包，多出 G6 依赖。

```tsx
// 错误：不需要折叠交互时，plots 版已经够用
import { MindMap } from '@ant-design/graphs'
```

错误：一级分支二十多个，节点文字全部重叠。

```tsx
// 错误：放射布局无法容纳过多一级分支
const data = {
  nodes: branches.map((b) => ({ id: b })),
  edges: branches.map((b) => ({ source: 'root', target: b })),
}
```

## 示例

```tsx
import { useMemo } from 'react'
import { MindMap } from '@ant-design/graphs'

export default ({ outline }: { outline: any }) => {
  const data = useMemo(() => {
    const nodes: any[] = []
    const edges: any[] = []
    const walk = (node: any, parent?: string, depth = 0) => {
      const id = String(node.id)
      // depth 用于控制默认展开层级
      nodes.push({ id, label: node.name, depth })
      if (parent) edges.push({ source: parent, target: id })
      ;(node.children || []).forEach((child: any) => walk(child, id, depth + 1))
    }
    walk(outline)
    return { nodes, edges }
  }, [outline])

  return (
    <div style={{ width: '100%', height: 560 }}>
      <MindMap data={data} autoFit />
    </div>
  )
}
```
