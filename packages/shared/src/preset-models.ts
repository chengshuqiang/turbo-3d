/**
 * 内置预设模型清单。
 *
 * 预设模型是随前端静态发布的 GLB 文件（`apps/frontend/web/public/models/presets`），
 * 添加后生成 `presetMesh` 对象：与导入模型一样引用外部 GLB 资源，但不属于
 * 任何项目的上传资源，因此用 `presetId` 而不是 `assetId` 标识。
 *
 * 新增预设时必须同步：GLB 文件、本清单、`SceneObject.presetId` 的取值校验。
 */

/** 预设模型分组标识。 */
export type PresetModelCategoryId = 'opera-stage' | 'watermill'

export interface PresetModelCategory {
  id: PresetModelCategoryId
  label: string
}

/** 单个预设模型：`url` 相对站点根目录，由前端静态服务直接返回。 */
export interface PresetModelDefinition {
  id: string
  label: string
  categoryId: PresetModelCategoryId
  url: string
}

export const PRESET_MODEL_CATEGORIES: readonly PresetModelCategory[] = [
  { id: 'opera-stage', label: '古建戏台' },
  { id: 'watermill', label: '水磨坊部件' },
]

/**
 * 预设模型顺序决定下拉菜单顺序。
 *
 * 戏台原始 GLB 只有一个网格，无法按网格拆分，因此按高度切成台基、柱身斗拱与屋顶三段；
 * 水磨坊原始 GLB 已按材质拆成多个网格，直接逐个导出为独立部件。
 */
export const PRESET_MODELS = [
  {
    id: 'opera-stage-base',
    label: '戏台·台基',
    categoryId: 'opera-stage',
    url: '/models/presets/opera-stage-base.glb',
  },
  {
    id: 'opera-stage-body',
    label: '戏台·柱身斗拱',
    categoryId: 'opera-stage',
    url: '/models/presets/opera-stage-body.glb',
  },
  {
    id: 'opera-stage-roof',
    label: '戏台·屋顶',
    categoryId: 'opera-stage',
    url: '/models/presets/opera-stage-roof.glb',
  },
  {
    id: 'watermill-stone-base',
    label: '水磨坊·石砌基座',
    categoryId: 'watermill',
    url: '/models/presets/watermill-stone-base.glb',
  },
  {
    id: 'watermill-wood-frame',
    label: '水磨坊·木构架',
    categoryId: 'watermill',
    url: '/models/presets/watermill-wood-frame.glb',
  },
  {
    id: 'watermill-tile-roof',
    label: '水磨坊·瓦屋面',
    categoryId: 'watermill',
    url: '/models/presets/watermill-tile-roof.glb',
  },
  {
    id: 'watermill-plaster-wall',
    label: '水磨坊·抹灰墙',
    categoryId: 'watermill',
    url: '/models/presets/watermill-plaster-wall.glb',
  },
  {
    id: 'watermill-iron-wheel',
    label: '水磨坊·铁轮件',
    categoryId: 'watermill',
    url: '/models/presets/watermill-iron-wheel.glb',
  },
  {
    id: 'watermill-grain-sack',
    label: '水磨坊·谷物袋',
    categoryId: 'watermill',
    url: '/models/presets/watermill-grain-sack.glb',
  },
] as const satisfies readonly PresetModelDefinition[]

/** 所有预设模型 ID 的联合类型，由清单推导，避免两处维护。 */
export type PresetModelId = (typeof PRESET_MODELS)[number]['id']

/** 供 zod 枚举与遍历使用。 */
export const PRESET_MODEL_IDS: readonly PresetModelId[] = PRESET_MODELS.map((preset) => preset.id)

/** 按 ID 查找预设；未知 ID 返回 undefined，由调用方决定兜底文案。 */
export function findPresetModel(id: string): PresetModelDefinition | undefined {
  return PRESET_MODELS.find((preset) => preset.id === id)
}

/** 按分组列出预设，供工具栏下拉分组展示。 */
export function listPresetModelsByCategory(
  categoryId: PresetModelCategoryId,
): readonly PresetModelDefinition[] {
  return PRESET_MODELS.filter((preset) => preset.categoryId === categoryId)
}

/** 分组 + 成员：下拉菜单直接遍历，避免组件里重复过滤。 */
export const PRESET_MODEL_GROUPS: readonly {
  category: PresetModelCategory
  models: readonly PresetModelDefinition[]
}[] = PRESET_MODEL_CATEGORIES.map((category) => ({
  category,
  models: listPresetModelsByCategory(category.id),
}))
