import type {
  CameraState,
  GeometryParameters,
  PrimitiveType,
  SceneGroup,
  SceneObject,
  Transform,
  Vec3,
} from './types.ts'
import { createCarSceneSeed } from './car-scene-seed.ts'

/** 项目模板标识；新增模板时同步补充场景构建逻辑。 */
export type ProjectTemplateId = 'blank' | 'car' | 'room' | 'product' | 'city'

export interface ProjectTemplateDefinition {
  id: ProjectTemplateId
  label: string
  projectName: string
  projectDescription: string
}

/** 项目库“新建项目”可选模板。 */
export const PROJECT_TEMPLATES: readonly ProjectTemplateDefinition[] = [
  {
    id: 'blank',
    label: '空白场景',
    projectName: '未命名场景',
    projectDescription: '',
  },
  {
    id: 'car',
    label: '汽车展示',
    projectName: '我的汽车',
    projectDescription: '包含车身、车顶、车窗、车轮、车灯和保险杠的可编辑汽车场景。',
  },
  {
    id: 'room',
    label: '室内房间',
    projectName: '室内房间',
    projectDescription: '包含地板、墙体、窗户、桌椅和落地灯的可编辑室内场景。',
  },
  {
    id: 'product',
    label: '产品展台',
    projectName: '产品展台',
    projectDescription: '包含圆形展台、背景板、展示模型和环形灯的产品展示场景。',
  },
  {
    id: 'city',
    label: '城市街区',
    projectName: '城市街区',
    projectDescription: '包含地面、道路、建筑、树木和路灯的低多边形街区场景。',
  },
]

export interface ProjectTemplateScene {
  objects: SceneObject[]
  groups: SceneGroup[]
  camera: CameraState
}

export type TemplateIdFactory = () => string

function vector(x: number, y: number, z: number): Vec3 {
  return { x, y, z }
}

function transform(position: Vec3, rotation: Vec3 = vector(0, 0, 0)): Transform {
  return {
    position,
    rotation,
    scale: vector(1, 1, 1),
  }
}

function camera(position: Vec3, target: Vec3): CameraState {
  return { position, target }
}

function createObject(
  idFactory: TemplateIdFactory,
  name: string,
  type: PrimitiveType,
  color: string,
  geometry: GeometryParameters,
  position: Vec3,
  rotation?: Vec3,
): SceneObject {
  return {
    id: idFactory(),
    name,
    type,
    visible: true,
    color,
    geometry: { ...geometry },
    transform: transform(position, rotation),
  }
}

function createRoomScene(idFactory: TemplateIdFactory): ProjectTemplateScene {
  const objects: SceneObject[] = [
    createObject(
      idFactory,
      '地板',
      'box',
      '#d7ccc8',
      { width: 10, height: 0.2, depth: 10 },
      vector(0, -0.1, 0),
    ),
    createObject(
      idFactory,
      '后墙',
      'box',
      '#efebe9',
      { width: 10, height: 3, depth: 0.2 },
      vector(0, 1.5, -5),
    ),
    createObject(
      idFactory,
      '左墙',
      'box',
      '#efebe9',
      { width: 0.2, height: 3, depth: 10 },
      vector(-5, 1.5, 0),
    ),
    createObject(
      idFactory,
      '右墙',
      'box',
      '#efebe9',
      { width: 0.2, height: 3, depth: 10 },
      vector(5, 1.5, 0),
    ),
    createObject(
      idFactory,
      '窗户',
      'box',
      '#90caf9',
      { width: 2.4, height: 1.2, depth: 0.05 },
      vector(0, 1.9, -4.88),
    ),
    createObject(
      idFactory,
      '地毯',
      'box',
      '#bcaaa4',
      { width: 4, height: 0.05, depth: 3 },
      vector(0, 0.03, 1),
    ),
    createObject(
      idFactory,
      '桌面',
      'box',
      '#8d6e63',
      { width: 2, height: 0.12, depth: 1.1 },
      vector(0, 0.82, 0),
    ),
    createObject(
      idFactory,
      '桌腿 1',
      'box',
      '#6d4c41',
      { width: 0.1, height: 0.8, depth: 0.1 },
      vector(-0.9, 0.4, -0.45),
    ),
    createObject(
      idFactory,
      '桌腿 2',
      'box',
      '#6d4c41',
      { width: 0.1, height: 0.8, depth: 0.1 },
      vector(0.9, 0.4, -0.45),
    ),
    createObject(
      idFactory,
      '桌腿 3',
      'box',
      '#6d4c41',
      { width: 0.1, height: 0.8, depth: 0.1 },
      vector(-0.9, 0.4, 0.45),
    ),
    createObject(
      idFactory,
      '桌腿 4',
      'box',
      '#6d4c41',
      { width: 0.1, height: 0.8, depth: 0.1 },
      vector(0.9, 0.4, 0.45),
    ),
    createObject(
      idFactory,
      '椅子坐垫',
      'box',
      '#a1887f',
      { width: 0.7, height: 0.1, depth: 0.7 },
      vector(0, 0.45, 1.1),
    ),
    createObject(
      idFactory,
      '椅子靠背',
      'box',
      '#a1887f',
      { width: 0.7, height: 0.7, depth: 0.1 },
      vector(0, 0.8, 1.45),
    ),
    createObject(
      idFactory,
      '落地灯灯杆',
      'cylinder',
      '#455a64',
      { radiusTop: 0.05, radiusBottom: 0.05, height: 1.6, radialSegments: 24 },
      vector(-2.5, 0.8, -2.5),
    ),
    createObject(
      idFactory,
      '落地灯灯罩',
      'cone',
      '#ffcc80',
      { radius: 0.4, height: 0.45, radialSegments: 24 },
      vector(-2.5, 1.85, -2.5),
    ),
  ]
  return { objects, groups: [], camera: camera(vector(4.2, 2.6, 4.2), vector(0, 1, 0)) }
}

function createProductScene(idFactory: TemplateIdFactory): ProjectTemplateScene {
  const objects: SceneObject[] = [
    createObject(
      idFactory,
      '展厅地面',
      'box',
      '#eceff1',
      { width: 8, height: 0.2, depth: 8 },
      vector(0, -0.1, 0),
    ),
    createObject(
      idFactory,
      '背景板',
      'box',
      '#263238',
      { width: 6, height: 3.5, depth: 0.2 },
      vector(0, 1.75, -2),
    ),
    createObject(
      idFactory,
      '展台底座',
      'cylinder',
      '#cfd8dc',
      { radiusTop: 1.4, radiusBottom: 1.6, height: 0.25, radialSegments: 48 },
      vector(0, 0.125, 0),
    ),
    createObject(
      idFactory,
      '展台立柱',
      'cylinder',
      '#90a4ae',
      { radiusTop: 0.9, radiusBottom: 1.1, height: 0.8, radialSegments: 48 },
      vector(0, 0.65, 0),
    ),
    createObject(
      idFactory,
      '展示模型',
      'torusKnot',
      '#009b62',
      { radius: 0.45, tube: 0.16, tubularSegments: 64, radialSegments: 12 },
      vector(0, 1.7, 0),
    ),
    createObject(
      idFactory,
      '环形灯',
      'torus',
      '#fff59d',
      { radius: 1.2, tube: 0.06, radialSegments: 16, tubularSegments: 64 },
      vector(0, 2.6, -0.5),
      vector(90, 0, 0),
    ),
    createObject(
      idFactory,
      '说明牌',
      'box',
      '#ffffff',
      { width: 1.2, height: 0.5, depth: 0.05 },
      vector(0, 0.8, 1.6),
    ),
  ]
  return { objects, groups: [], camera: camera(vector(5.5, 3.8, 7.5), vector(0, 1.2, 0)) }
}

function createCityScene(idFactory: TemplateIdFactory): ProjectTemplateScene {
  const objects: SceneObject[] = [
    createObject(
      idFactory,
      '地面',
      'box',
      '#7cb342',
      { width: 30, height: 0.2, depth: 30 },
      vector(0, -0.1, 0),
    ),
    createObject(
      idFactory,
      '道路',
      'box',
      '#546e7a',
      { width: 6, height: 0.05, depth: 30 },
      vector(0, 0.01, 0),
    ),
    createObject(
      idFactory,
      '左人行道',
      'box',
      '#b0bec5',
      { width: 1, height: 0.1, depth: 30 },
      vector(-4.5, 0.05, 0),
    ),
    createObject(
      idFactory,
      '右人行道',
      'box',
      '#b0bec5',
      { width: 1, height: 0.1, depth: 30 },
      vector(4.5, 0.05, 0),
    ),
    createObject(
      idFactory,
      '建筑 1',
      'box',
      '#ef5350',
      { width: 4, height: 6, depth: 4 },
      vector(-8, 3, -6),
    ),
    createObject(
      idFactory,
      '建筑 2',
      'box',
      '#42a5f5',
      { width: 4, height: 8, depth: 5 },
      vector(-8, 4, 2),
    ),
    createObject(
      idFactory,
      '建筑 3',
      'box',
      '#ffca28',
      { width: 5, height: 5, depth: 5 },
      vector(8, 2.5, -5),
    ),
    createObject(
      idFactory,
      '建筑 4',
      'box',
      '#ab47bc',
      { width: 4, height: 10, depth: 4 },
      vector(8, 5, 4),
    ),
    createObject(
      idFactory,
      '建筑 5',
      'box',
      '#26a69a',
      { width: 7, height: 12, depth: 4 },
      vector(0, 6, -12),
    ),
    createObject(
      idFactory,
      '行道树 1 树干',
      'cylinder',
      '#6d4c41',
      { radiusTop: 0.15, radiusBottom: 0.2, height: 1.2, radialSegments: 16 },
      vector(-4.5, 0.6, 6),
    ),
    createObject(
      idFactory,
      '行道树 1 树冠',
      'icosphere',
      '#2e7d32',
      { radius: 0.9, detail: 1 },
      vector(-4.5, 1.6, 6),
    ),
    createObject(
      idFactory,
      '行道树 2 树干',
      'cylinder',
      '#6d4c41',
      { radiusTop: 0.15, radiusBottom: 0.2, height: 1.2, radialSegments: 16 },
      vector(4.5, 0.6, -3),
    ),
    createObject(
      idFactory,
      '行道树 2 树冠',
      'icosphere',
      '#2e7d32',
      { radius: 0.9, detail: 1 },
      vector(4.5, 1.6, -3),
    ),
    createObject(
      idFactory,
      '路灯 1 灯杆',
      'cylinder',
      '#37474f',
      { radiusTop: 0.06, radiusBottom: 0.08, height: 3, radialSegments: 16 },
      vector(-4, 1.5, 0),
    ),
    createObject(
      idFactory,
      '路灯 1 灯头',
      'sphere',
      '#fff59d',
      { radius: 0.18, widthSegments: 24, heightSegments: 16 },
      vector(-4, 3.05, 0),
    ),
    createObject(
      idFactory,
      '路灯 2 灯杆',
      'cylinder',
      '#37474f',
      { radiusTop: 0.06, radiusBottom: 0.08, height: 3, radialSegments: 16 },
      vector(4, 1.5, 0),
    ),
    createObject(
      idFactory,
      '路灯 2 灯头',
      'sphere',
      '#fff59d',
      { radius: 0.18, widthSegments: 24, heightSegments: 16 },
      vector(4, 3.05, 0),
    ),
  ]
  return { objects, groups: [], camera: camera(vector(18, 14, 20), vector(0, 2, 0)) }
}

/** 根据模板创建可编辑场景；ID 由调用方提供，确保不与现有对象冲突。 */
export function createProjectTemplateScene(
  templateId: ProjectTemplateId,
  idFactory: TemplateIdFactory,
): ProjectTemplateScene {
  switch (templateId) {
    case 'car':
      return createCarSceneSeed(idFactory)
    case 'room':
      return createRoomScene(idFactory)
    case 'product':
      return createProductScene(idFactory)
    case 'city':
      return createCityScene(idFactory)
    case 'blank':
      return { objects: [], groups: [], camera: camera(vector(8, 6, 10), vector(0, 1, 0)) }
  }
}
