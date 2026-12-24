---
skill: ant-design-charts
title: OrganizationGraph
category: 关系图（@ant-design/graphs）
names: [OrganizationGraph]
summary: 组织架构图，按上下级关系自动分层排布，展示汇报线结构
---

# `OrganizationGraph`

> 返回目录：[index.md](../index.md)

## 用途

组织架构图把汇报关系画成自上而下的树：上级在上、下级在下，同一层级横向排列，节点可携带姓名、职务、头像等字段。组件内置层级布局，只需要提供"谁汇报给谁"的关系数据，不需要手工算坐标。它是最典型的关系图之一，语义比通用 `Graph` 明确。

## 何时使用 / 何时不用

- 用：公司/团队的组织架构、汇报线展示。
- 用：需要在一屏内看层级深度与每个上级的下属规模。
- 用：节点需要展示头像、职位等多字段内容。
- 不用：需要展示项目协作的多对多关系，改用 `Graph`。
- 不用：审批流程（有先后与分支条件），改用 `FlowGraph`。
- 不用：只是分类目录，用 `IndentedTree` 更省空间。

## 关键配置

| 配置项             | 说明与取值                       | 默认值或注意事项                       |
| ------------------ | -------------------------------- | -------------------------------------- |
| `data`             | 树结构或 `{ nodes, edges }`      | 节点需标明上级引用，根节点唯一         |
| 上级字段           | 如 `parentId` / `managerId`      | 字段名要与组件要求一致，以安装版本为准 |
| `node` / `nodeCfg` | 节点渲染内容（头像、姓名、职位） | 键名随 graphs 版本不同，以安装版本为准 |
| `edge` / `edgeCfg` | 连线样式                         | 层级线建议统一正交折线，避免斜线混乱   |
| `behaviors`        | 缩放、拖拽、折叠                 | 层级深时需要拖动画布浏览               |
| `autoFit`          | 容器自适应                       | 容器需固定宽高                         |

## 使用规范

1. 必须只有一个根节点（如 CEO 或部门负责人）；多个根会被画成并排的多棵树。
2. `id` 与上级引用类型要统一（都用字符串），数字与字符串混用会导致部分节点"找不到上级"。
3. 汇报关系必须无环：出现 A→B→A 时布局会叠压，接入前做一次闭环检查。
4. 节点内容字段（头像 URL、职位）要允许缺失，缺失时回退为姓名首字，避免出现破图。
5. 层级超过 5 层时默认折叠第 4 层以下，否则横向宽度爆炸、需要频繁缩放。
6. 不要用通用 `Graph` 手写层级关系：位置语义与折线走向都要自己调，成本高且不统一。
7. 容器建议 ≥ 800×480，组织架构是横向铺开的，宽度不足时节点会互相压盖。

## 反例

错误：用通用 `Graph` 手写组织架构，层级排布杂乱。

```tsx
// 错误：有专门的组件就不要自己拼布局
const data = {
  nodes: staff.map((s) => ({ id: s.id })),
  edges: staff.map((s) => ({ source: s.managerId, target: s.id })),
}
```

错误：`id` 是数字、上级引用是字符串，部分节点丢失层级。

```tsx
// 错误：类型不一致导致匹配失败
const data = { nodes: [{ id: 1 }, { id: 2 }], edges: [{ source: '1', target: '2' }] }
```

## 示例

```tsx
import { useMemo } from 'react'
import { OrganizationGraph } from '@ant-design/graphs'

export default ({ staff }: { staff: any[] }) => {
  const data = useMemo(
    () => ({
      // id 与 parentId 统一转字符串，避免匹配失败
      nodes: staff.map((s) => ({
        id: String(s.id),
        name: s.name,
        title: s.title,
        parentId: s.parentId ? String(s.parentId) : undefined,
      })),
      edges: staff
        .filter((s) => s.parentId)
        .map((s) => ({ source: String(s.parentId), target: String(s.id) })),
    }),
    [staff],
  )

  return (
    <div style={{ width: '100%', height: 560 }}>
      <OrganizationGraph data={data} autoFit />
    </div>
  )
}
```
