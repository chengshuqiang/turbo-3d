import type {
  CameraState,
  GeometryParameters,
  SceneGroup,
  SceneObject,
  Transform,
} from './types.js'

/** Increment when the shared car seed's persisted scene contract changes. */
export const CAR_SCENE_SEED_SCHEMA_VERSION = 2 as const

/** Stable keys passed to the caller's ID factory for collision-free IDs. */
export type CarSceneIdKey =
  | 'group'
  | 'body'
  | 'cabin'
  | 'roof'
  | 'windshield-front'
  | 'windshield-rear'
  | 'window-front-left'
  | 'window-front-right'
  | 'window-rear-left'
  | 'window-rear-right'
  | 'wheel-front-left'
  | 'wheel-front-right'
  | 'wheel-rear-left'
  | 'wheel-rear-right'
  | 'headlight-front-left'
  | 'headlight-front-right'
  | 'taillight-rear-left'
  | 'taillight-rear-right'
  | 'bumper-front'
  | 'bumper-rear'

export type CarSceneIdFactory = (key: CarSceneIdKey) => string

export interface CarSceneSeed {
  schemaVersion: typeof CAR_SCENE_SEED_SCHEMA_VERSION
  objects: SceneObject[]
  groups: SceneGroup[]
  camera: CameraState
}

interface CarScenePart {
  key: Exclude<CarSceneIdKey, 'group'>
  name: string
  type: SceneObject['type']
  color: string
  geometry: GeometryParameters
  transform: Transform
}

const CAR_GROUP_NAME = 'Car'

const carParts: readonly CarScenePart[] = [
  {
    key: 'body',
    name: 'Car Body',
    type: 'box',
    color: '#c62828',
    geometry: { width: 2.4, height: 0.7, depth: 4.4 },
    transform: {
      position: { x: 0, y: 0.78, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'cabin',
    name: 'Cabin',
    type: 'box',
    color: '#b71c1c',
    geometry: { width: 1.8, height: 0.82, depth: 2.15 },
    transform: {
      position: { x: 0, y: 1.47, z: -0.18 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'roof',
    name: 'Roof',
    type: 'box',
    color: '#c62828',
    geometry: { width: 1.68, height: 0.12, depth: 1.55 },
    transform: {
      position: { x: 0, y: 1.94, z: -0.18 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'windshield-front',
    name: 'Front Windshield',
    type: 'box',
    color: '#8fd3f4',
    geometry: { width: 1.56, height: 0.57, depth: 0.06 },
    transform: {
      position: { x: 0, y: 1.52, z: 0.86 },
      rotation: { x: 12, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'windshield-rear',
    name: 'Rear Windshield',
    type: 'box',
    color: '#8fd3f4',
    geometry: { width: 1.56, height: 0.57, depth: 0.06 },
    transform: {
      position: { x: 0, y: 1.52, z: -1.22 },
      rotation: { x: -12, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'window-front-left',
    name: 'Left Front Window',
    type: 'box',
    color: '#8fd3f4',
    geometry: { width: 0.06, height: 0.55, depth: 0.72 },
    transform: {
      position: { x: -0.91, y: 1.52, z: 0.35 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'window-front-right',
    name: 'Right Front Window',
    type: 'box',
    color: '#8fd3f4',
    geometry: { width: 0.06, height: 0.55, depth: 0.72 },
    transform: {
      position: { x: 0.91, y: 1.52, z: 0.35 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'window-rear-left',
    name: 'Left Rear Window',
    type: 'box',
    color: '#8fd3f4',
    geometry: { width: 0.06, height: 0.55, depth: 0.72 },
    transform: {
      position: { x: -0.91, y: 1.52, z: -0.53 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'window-rear-right',
    name: 'Right Rear Window',
    type: 'box',
    color: '#8fd3f4',
    geometry: { width: 0.06, height: 0.55, depth: 0.72 },
    transform: {
      position: { x: 0.91, y: 1.52, z: -0.53 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'wheel-front-left',
    name: 'Left Front Wheel',
    type: 'cylinder',
    color: '#242424',
    geometry: { radiusTop: 0.43, radiusBottom: 0.43, height: 0.26, radialSegments: 24 },
    transform: {
      position: { x: -1.28, y: 0.45, z: 1.35 },
      rotation: { x: 0, y: 0, z: 90 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'wheel-front-right',
    name: 'Right Front Wheel',
    type: 'cylinder',
    color: '#242424',
    geometry: { radiusTop: 0.43, radiusBottom: 0.43, height: 0.26, radialSegments: 24 },
    transform: {
      position: { x: 1.28, y: 0.45, z: 1.35 },
      rotation: { x: 0, y: 0, z: 90 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'wheel-rear-left',
    name: 'Left Rear Wheel',
    type: 'cylinder',
    color: '#242424',
    geometry: { radiusTop: 0.43, radiusBottom: 0.43, height: 0.26, radialSegments: 24 },
    transform: {
      position: { x: -1.28, y: 0.45, z: -1.35 },
      rotation: { x: 0, y: 0, z: 90 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'wheel-rear-right',
    name: 'Right Rear Wheel',
    type: 'cylinder',
    color: '#242424',
    geometry: { radiusTop: 0.43, radiusBottom: 0.43, height: 0.26, radialSegments: 24 },
    transform: {
      position: { x: 1.28, y: 0.45, z: -1.35 },
      rotation: { x: 0, y: 0, z: 90 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'headlight-front-left',
    name: 'Left Headlight',
    type: 'box',
    color: '#fff2a8',
    geometry: { width: 0.36, height: 0.18, depth: 0.08 },
    transform: {
      position: { x: -0.78, y: 0.82, z: 2.22 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'headlight-front-right',
    name: 'Right Headlight',
    type: 'box',
    color: '#fff2a8',
    geometry: { width: 0.36, height: 0.18, depth: 0.08 },
    transform: {
      position: { x: 0.78, y: 0.82, z: 2.22 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'taillight-rear-left',
    name: 'Left Taillight',
    type: 'box',
    color: '#f4511e',
    geometry: { width: 0.34, height: 0.2, depth: 0.08 },
    transform: {
      position: { x: -0.78, y: 0.82, z: -2.22 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'taillight-rear-right',
    name: 'Right Taillight',
    type: 'box',
    color: '#f4511e',
    geometry: { width: 0.34, height: 0.2, depth: 0.08 },
    transform: {
      position: { x: 0.78, y: 0.82, z: -2.22 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'bumper-front',
    name: 'Front Bumper',
    type: 'box',
    color: '#424242',
    geometry: { width: 2.55, height: 0.18, depth: 0.2 },
    transform: {
      position: { x: 0, y: 0.48, z: 2.28 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  {
    key: 'bumper-rear',
    name: 'Rear Bumper',
    type: 'box',
    color: '#424242',
    geometry: { width: 2.55, height: 0.18, depth: 0.2 },
    transform: {
      position: { x: 0, y: 0.48, z: -2.28 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  },
]

const CAR_CAMERA_STATE: CameraState = {
  position: { x: 8, y: 6, z: 10 },
  target: { x: 0, y: 1, z: 0 },
}

/**
 * Creates an editable car from independent primitive scene objects.
 * The callback must return IDs unique within the caller's scene.
 */
export function createCarSceneSeed(idFactory: CarSceneIdFactory): CarSceneSeed {
  const groupId = idFactory('group')
  const objects = carParts.map((part): SceneObject => ({
    id: idFactory(part.key),
    name: part.name,
    type: part.type,
    visible: true,
    color: part.color,
    geometry: { ...part.geometry },
    transform: {
      position: { ...part.transform.position },
      rotation: { ...part.transform.rotation },
      scale: { ...part.transform.scale },
    },
    groupId,
  }))
  const groups: SceneGroup[] = [
    {
      id: groupId,
      name: CAR_GROUP_NAME,
      visible: true,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    },
  ]

  const ids = [groupId, ...objects.map(({ id }) => id)]
  if (ids.some((id) => !id.trim()) || new Set(ids).size !== ids.length) {
    throw new Error('The car scene ID factory must return distinct, non-empty IDs')
  }

  return {
    schemaVersion: CAR_SCENE_SEED_SCHEMA_VERSION,
    objects,
    groups,
    camera: {
      position: { ...CAR_CAMERA_STATE.position },
      target: { ...CAR_CAMERA_STATE.target },
    },
  }
}
