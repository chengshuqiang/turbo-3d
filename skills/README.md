# Skill 菜单

本文件是仓库内所有 skill 的唯一索引：说明每个 skill 放在哪、负责哪个项目、什么时候必须读取。
根 [`AGENTS.md`](../AGENTS.md) 是强制入口，任何任务先看这里的「项目 → skill」映射，再决定加载哪些 skill。

## 读取顺序

1. 任何改动都先完整读取 [`browser-3d-studio/SKILL.md`](./browser-3d-studio/SKILL.md)（全仓工程规范）。
2. 涉及界面、交互、视觉、文案时，完整读取 [`apple-design/SKILL.md`](./apple-design/SKILL.md)。
3. 按下方映射表加载对应项目的技术栈 skill：先读该 skill 的入口 `SKILL.md`，再按其目录说明按需读取子文件。
4. 技术栈 skill 只是库用法参考；与 `browser-3d-studio` 或产品需求冲突时，以后者为准。

## 项目 → skill 映射

| 范围                                           | 必读                  | 按需加载                                                                                                                          |
| ---------------------------------------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 全仓任意改动                                   | `browser-3d-studio`   | —                                                                                                                                 |
| UI / UX / 样式 / 交互                          | 以上 + `apple-design` | —                                                                                                                                 |
| `apps/web`（Vue 3 + Element Plus）             | 全仓两个              | `element-plus-skills`（用到 Element Plus 组件、主题、i18n、深色模式、设计规范时）<br>`vueuse-functions`（用到 `@vueuse/core` 时） |
| `apps/monitor-dashboard`（React + Ant Design） | 全仓两个              | `ant-design-vue`（**只作 API/属性对照**；本项目是 React，禁止照搬其中的 Vue 组件代码与 `.vue` 示例）                              |
| `apps/api`（Express 5）                        | `browser-3d-studio`   | —                                                                                                                                 |
| `apps/monitor-api`（遥测服务）                 | `browser-3d-studio`   | —                                                                                                                                 |
| `packages/shared`、`utils`、`monitor-sdk`      | `browser-3d-studio`   | —                                                                                                                                 |

## Skill 清单

| Skill                 | 入口路径                                                            | 适用项目                 | 触发条件                                                     |
| --------------------- | ------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------ |
| `browser-3d-studio`   | [`skills/browser-3d-studio/SKILL.md`](./browser-3d-studio/SKILL.md) | 全仓                     | 任何编码任务（强制全文读取）                                 |
| `apple-design`        | [`skills/apple-design/SKILL.md`](./apple-design/SKILL.md)           | `apps/web`               | 设计/改版界面、控件状态、排版配色、动效、无障碍              |
| `element-plus-skills` | `apps/web/.agents/skills/element-plus-skills/SKILL.md`              | `apps/web`               | 使用或改造 Element Plus 组件、主题、暗色模式、i18n、设计规范 |
| `vueuse-functions`    | `.agents/skills/vueuse-functions/SKILL.md`                          | `apps/web`               | 需要 `@vueuse/core` 组合式能力（事件、存储、观察器等）       |
| `ant-design-vue`      | `apps/monitor-dashboard/.agents/skills/ant-design-vue/SKILL.md`     | `apps/monitor-dashboard` | 大屏组件属性/事件/主题参照（React 项目，只取 API 语义）      |

`element-plus-skills` 是汇总入口，内含 77 个组件 skill（`components/el-*/SKILL.md`）、5 个设计规范
（`element-plus-design-*/SKILL.md`）与 6 个基础 skill（`element-plus-quickstart`、`element-plus-theming`、
`element-plus-i18n`、`element-plus-dark-mode`、`element-plus-ssr`、`element-plus-components`）。

## 副本与维护

- 项目自建规范（`browser-3d-studio`、`apple-design`）只保留一份，位于 `skills/`，**不复制**到 agent 目录。
- 第三方技术栈 skill 按工具约定在四个目录下各存一份，内容必须完全一致：
  `.agents/skills/`、`.claude/skills/`、`.codebuddy/skills/`、`.trae/skills/`。
  根级与 `apps/<app>/` 下各自独立，互不覆盖。
- 修改第三方 skill 后四份同步，并核对哈希一致；新增 skill 时四份一起提交，不要只留在本地。

```powershell
# 校验四份副本是否一致（以 element-plus-skills 为例，输出唯一哈希数应为 1）
@('.agents', '.claude', '.codebuddy', '.trae') | ForEach-Object {
  (Get-FileHash "apps/web/$_/skills/element-plus-skills/SKILL.md" -Algorithm SHA256).Hash
} | Select-Object -Unique
```

### 锁文件与本地修复

- 根 `skills-lock.json` 与 `apps/web/skills-lock.json` 由 skill 安装器生成，记录上游来源
  （`vueuse/skills`、`jiaiyan/element-plus-skills`）、commit 与内容哈希；`installMode: copy`
  表示把同一份文件复制到各 agent 目录。
- 副本已做过相对链接修复（`element-plus-skills` 的组件索引与子 skill、`vueuse-functions` 的交叉引用），
  修复后内容与锁文件记录的上游哈希不再一致；执行 skill 更新可能覆盖这些修复，更新后需重跑下方断链检查。
- 因此只改链接与事实性错误，不要改写上游 API 结论；如需长期定制，另建项目自有 skill 而不是改副本。

## 自查 skill 是否可读

`SKILL.md` 必须能被直接解析：首行为 `---` 的 frontmatter，且含非空 `name` 与 `description`。

```powershell
Get-ChildItem -Recurse -Filter SKILL.md -File |
  Where-Object { $_.FullName -notmatch 'node_modules' } |
  ForEach-Object {
    $head = Get-Content $_.FullName -TotalCount 6 -Encoding UTF8
    if ($head[0] -ne '---' -or -not ($head -match '^name:\s*\S') -or -not ($head -match '^description:\s*\S')) {
      "格式异常: $($_.FullName)"
    }
  }
```

断链检查：扫描 skill 文档中的相对链接，输出指向不存在文件的条目。

```powershell
Get-ChildItem skills, .agents, apps/web/.agents, apps/monitor-dashboard/.agents -Recurse -Filter *.md -File |
  ForEach-Object {
    $file = $_
    $text = Get-Content $file.FullName -Raw -Encoding UTF8
    [regex]::Matches($text, '\]\(([^)\s]+)\)') | ForEach-Object {
      $target = $_.Groups[1].Value.Split('#')[0]
      if ($target -and $target -notmatch '^(https?:|mailto:|#)' -and
          -not (Test-Path (Join-Path $file.DirectoryName $target))) {
        "$($file.FullName) -> $target"
      }
    }
  }
```

## 新增 skill 的登记流程

1. 判定归属：全仓工程/设计规范放 `skills/<name>/SKILL.md`；技术栈 skill 放对应
   `<app>/.agents|.claude|.codebuddy|.trae/skills/<name>/`。
2. 写 frontmatter：`name` 与目录同名，`description` 说明触发场景。
3. 在上方「Skill 清单」与「项目 → skill 映射」各登记一行。
4. 若是全仓强制规范，同步更新根 `AGENTS.md` 的读取要求。
