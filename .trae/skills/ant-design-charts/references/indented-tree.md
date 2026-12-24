---
skill: ant-design-charts
title: IndentedTree
category: 关系图（@ant-design/graphs）
names: [IndentedTree]
summary: 缩进树，用缩进表达层级，适合目录、分类与长文本节点
---

# `IndentedTree`

> 返回目录：[index.md](../index.md)

## 用途

缩进树（Indented Tree）把层级结构用纵向缩进列表呈现：每行一个节点，子节点相对父节点右缩进，父节点可折叠。它不像树图那样画连线，因此能给长文本留出完整的横向空间，适合目录、分类体系、文档大纲这类"层级深、文字长"的结构。

## 何时使用 / 何时不用

- 用：层级较深（4 层以上）且节点文本较长，放射状或自上而下的树会互相压盖。
- 用：目录、知识库大纲、配置项分类等需要逐行扫读的结构。
- 用：需要折叠展开交互，且读者更习惯列表形态。
- 不用：需要表达多对多关系（一个子节点属于多个父节点），改用 `Graph`。
- 不用：层级浅（2~3 层）且强调视觉对称，改用 `RadialTreeGraph`。
- 不用：数据本质是流程或时序，改用 `FlowGraph`。

## 关键配置

| 配置项             | 说明与取值                  | 默认值或注意事项                       |
| ------------------ | --------------------------- | -------------------------------------- |
| `data`             | 树结构或 `{ nodes, edges }` | 必须有唯一根节点，`id` 唯一            |
| `node` / `nodeCfg` | 节点文本、缩进、图标        | 键名随 graphs 版本不同，以安装版本为准 |
| `layout`           | 缩进布局参数                | 缩进步长与行高决定可读性               |
| `behaviors`        | 折叠、展开、拖动画布        | 折叠状态可以在初始数据里标记           |
| `autoFit`          | 容器自适应                  | 容器必须有确定宽高                     |
| 初始折叠           | 默认展开层级                | 层级深时先折叠到 2 层，避免首屏过长    |

## 使用规范

1. 必须有唯一根节点；多个根节点时先包一层虚拟根，否则布局会出现多段缩进错乱。
2. 初始只展开前 2 层，深层节点按需展开；一次性全展开会让首屏高度上万像素。
3. 节点文本长度差异大时截断加 tooltip，不要靠缩小字号来塞下长句。
4. 缩进步长建议为 16~24px，步长太小看不出层级，太大会把文本挤出画布。
5. 不要用它表达多对多关系：同一节点只能有一个父节点，否则会被复制成多行。
6. 容器高度按"可见行数 × 行高"估算，可滚动区域交给外层容器，不要压缩行高。
7. 节点数超过数百时必须有折叠策略，否则渲染与滚动都会明显卡顿。

## 反例

错误：多个根节点直接传入，缩进层级错乱。

```tsx
// 错误：没有统一根节点
const data = { nodes: [{ id: 'a' }, { id: 'b' }], edges: [{ source: 'a', target: 'b' }] }
```

错误：一次全部展开，首屏渲染上千行。

```tsx
// 错误：应默认折叠深层节点
const data = { nodes: allNodes, edges: allEdges, expanded: true }
```

## 示例

```tsx
import { useMemo } from 'react'
import { IndentedTree } from '@ant-design/graphs'

export default ({ categories }: { categories: any[] }) => {
  const data = useMemo(() => {
    const nodes: any[] = [{ id: 'root', label: '全部分类', depth: 0 }]
    const edges: any[] = []
    const walk = (list: any[], parent: string, depth: number) => {
      list.forEach((item) => {
        const id = String(item.id)
        // depth 用于控制默认展开层级
        nodes.push({ id, label: item.name, depth })
        edges.push({ source: parent, target: id })
        if (item.children?.length) walk(item.children, id, depth + 1)
      })
    }
    walk(categories, 'root', 1)
    return { nodes, edges }
  }, [categories])

  return (
    <div style={{ width: '100%', height: 520 }}>
      <IndentedTree data={data} autoFit />
    </div>
  )
}
```
