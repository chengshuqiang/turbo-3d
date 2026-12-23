/**
 * 首页场景库页面专属常量。
 * 跨页面通用文案放 `src/constant.ts`，可见性等跨端边界来自 `@3d-studio/shared`。
 */

import type { ProjectListScope, ProjectVisibility } from '@3d-studio/shared'

/** 首页场景库分页起始页码。 */
export const GALLERY_FIRST_PAGE = 1

/** 首页展示范围：自己的项目 + 其他用户公开的项目。 */
export const GALLERY_LIST_SCOPE: ProjectListScope = 'visible'

/** 可见性文案与标签样式：状态不能只用颜色表达，因此同时显示文字。 */
export const VISIBILITY_LABELS: Readonly<Record<ProjectVisibility, string>> = {
  private: '私有',
  public: '公开',
}

export const VISIBILITY_TAG_TYPES: Readonly<Record<ProjectVisibility, 'info' | 'success'>> = {
  private: 'info',
  public: 'success',
}

/** 卡片上的操作文案随归属变化：自己的场景进入编辑，他人公开场景进入只读查看。 */
export const SCENE_ACTION_EDIT = '继续编辑'
export const SCENE_ACTION_VIEW = '只读查看'
export const SCENE_ACTION_DELETE = '删除场景'
export const SCENE_ACTION_MAKE_PUBLIC = '设为公开'
export const SCENE_ACTION_MAKE_PRIVATE = '设为私有'
export const SCENE_OWN_BADGE = '我的场景'
export const SCENE_SHARED_BADGE = '他人分享'

/** 页面标题与说明。 */
export const GALLERY_TITLE = '场景库'
export const GALLERY_SUBTITLE =
  '这里汇总你创建的场景，以及其他用户公开分享的场景。自己的场景可以直接进入编辑，公开场景仅支持只读查看。'
export const GALLERY_EMPTY_TITLE = '还没有可展示的场景'
export const GALLERY_EMPTY_DESCRIPTION = '从「新建」开始创建第一个场景，保存后会出现在这里。'
export const GALLERY_EMPTY_IMAGE_SIZE = 72
export const GALLERY_TOTAL_PREFIX = '共'
export const GALLERY_TOTAL_SUFFIX = '个场景'

/** 操作反馈文案。 */
export const MESSAGE_VISIBILITY_PUBLIC = '场景已设为公开，其他用户可只读查看'
export const MESSAGE_VISIBILITY_PRIVATE = '场景已设为私有，仅自己可见'
