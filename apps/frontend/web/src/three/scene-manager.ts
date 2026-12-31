import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js'
import { withGeometryDefaults } from '@3d-studio/shared'
import type { CameraState, SceneGroup, SceneObject, Transform } from '@3d-studio/shared'
import type { GlbInspection, SceneSelection, TransformMode } from '@/types'
import {
  AXES_OFFSET_Y,
  AXES_SIZE,
  CAMERA_DEFAULT_POSITION,
  CAMERA_DEFAULT_TARGET,
  CAMERA_FAR,
  CAMERA_FOCUS_PADDING,
  CAMERA_FOV,
  CAMERA_NEAR,
  CLICK_DRAG_THRESHOLD_PX,
  DEGREES_TO_RADIANS,
  GRID_COLOR_CENTER,
  GRID_COLOR_LINES,
  GRID_DIVISIONS,
  GRID_SIZE,
  GROUND_PLANE_OFFSET_Y,
  GROUND_SHADOW_OPACITY,
  GROUND_SHADOW_SIZE,
  LIGHT_INTENSITY_DIRECTIONAL,
  LIGHT_INTENSITY_HEMISPHERE,
  LIGHT_POSITION,
  MATERIAL_METALNESS,
  MATERIAL_ROUGHNESS,
  MAX_PIXEL_RATIO,
  ORBIT_DAMPING_FACTOR,
  ORBIT_MAX_DISTANCE,
  ORBIT_MAX_POLAR_ANGLE,
  ORBIT_MIN_DISTANCE,
  PRESET_SCENE_CACHE_PREFIX,
  SCENE_BACKGROUND_COLOR,
  SELECTION_BOX_COLOR,
  SELECTION_HELPER_RENDER_ORDER,
  SHADOW_CAMERA_BOUNDS,
  SHADOW_CAMERA_FAR,
  SHADOW_CAMERA_NEAR,
  SHADOW_MAP_SIZE,
} from '@/constant'
import { createGeometry, getMeshBaseRotation, isDoubleSided } from '@/three/geometry-factory'
import {
  collectGlbMeshes,
  exportGlb as exportGlbFile,
  findNodeByPath,
  parseGlb,
} from '@/three/glb-file'
import type { AssetVisualSource, ManagedObject, SceneManagerOptions } from '@/three/types'

function disposeMaterial(material: THREE.Material | THREE.Material[]): void {
  const materials = Array.isArray(material) ? material : [material]
  const textures = new Set<THREE.Texture>()
  for (const item of materials) {
    for (const value of Object.values(item)) {
      if (value instanceof THREE.Texture) {
        textures.add(value)
      }
    }
    item.dispose()
  }
  textures.forEach((texture) => texture.dispose())
}

/**
 * 释放节点及其子节点上的几何体与材质。
 * 注意 Group 自身不带 geometry/material，必须 traverse 才能覆盖到内部网格。
 */
function disposeNodeResources(node: THREE.Object3D): void {
  node.traverse((child) => {
    const candidate = child as unknown as {
      geometry?: THREE.BufferGeometry
      material?: THREE.Material | THREE.Material[]
    }
    candidate.geometry?.dispose()
    if (candidate.material) {
      disposeMaterial(candidate.material)
    }
  })
}

function getGeometrySignature(object: SceneObject): string {
  if (object.type === 'importedMesh') {
    return `importedMesh:${object.assetId ?? ''}:${object.nodePath ?? ''}`
  }
  if (object.type === 'presetMesh') {
    return `presetMesh:${object.presetId ?? ''}`
  }
  return JSON.stringify(withGeometryDefaults(object.type, object.geometry))
}

/**
 * Three.js 场景封装。
 *
 * 职责边界：
 * - 只负责渲染、相机、拾取与资源生命周期，不持有业务状态；
 * - 业务数据通过 `syncObjects` 单向流入，选中结果通过 `onSelect` 单向流出；
 * - `dispose()` 必须被调用，否则 WebGL 上下文与几何体会泄漏。
 */
export class SceneManager {
  private readonly container: HTMLElement
  private readonly canvas: HTMLCanvasElement
  private readonly onSelect: (id: string | null) => void
  private readonly onCameraChange: ((state: CameraState) => void) | undefined
  private readonly scene: THREE.Scene
  private readonly camera: THREE.PerspectiveCamera
  private readonly renderer: THREE.WebGLRenderer
  private readonly controls: OrbitControls
  private readonly transformControls: TransformControls
  private readonly grid: THREE.GridHelper
  private readonly axes: THREE.AxesHelper
  private readonly ground: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>
  private readonly raycaster = new THREE.Raycaster()
  private readonly pointer = new THREE.Vector2()
  private readonly objects = new Map<string, ManagedObject>()
  /** 组容器节点：对象挂在其下，组的变换即成员的世界偏移。 */
  private readonly groupNodes = new Map<string, THREE.Group>()
  private readonly resizeObserver: ResizeObserver
  private readonly onTransformChange:
    ((selection: SceneSelection, transform: Transform) => void) | undefined
  private readonly loadAsset: ((assetId: string) => Promise<ArrayBuffer>) | undefined
  private readonly loadPreset: ((presetId: string) => Promise<ArrayBuffer>) | undefined
  private readonly onAssetError: ((objectId: string, error: Error) => void) | undefined
  /** GLB 解析结果缓存：拆分后的多个对象共享同一份节点树，避免重复下载与解析。 */
  private readonly assetScenes = new Map<string, THREE.Group>()
  private readonly assetLoads = new Map<string, Promise<THREE.Group>>()

  private selectionHelper: THREE.BoxHelper | null = null
  private selected: SceneSelection | null = null
  /** 是否挂载 Gizmo：只读查看页关闭后仍可选中高亮，但不能拖动变换。 */
  private transformEnabled = true
  private animationFrameId = 0
  private pointerDownPosition: { x: number; y: number } | null = null
  private disposed = false

  constructor(options: SceneManagerOptions) {
    this.container = options.container
    this.canvas = options.canvas
    this.onSelect = options.onSelect
    this.onCameraChange = options.onCameraChange
    this.onTransformChange = options.onTransformChange
    this.loadAsset = options.loadAsset
    this.loadPreset = options.loadPreset
    this.onAssetError = options.onAssetError

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(SCENE_BACKGROUND_COLOR)

    this.camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, CAMERA_NEAR, CAMERA_FAR)

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true })
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap

    this.controls = new OrbitControls(this.camera, this.canvas)
    this.controls.enableDamping = true
    this.controls.dampingFactor = ORBIT_DAMPING_FACTOR
    this.controls.minDistance = ORBIT_MIN_DISTANCE
    this.controls.maxDistance = ORBIT_MAX_DISTANCE
    this.controls.maxPolarAngle = ORBIT_MAX_POLAR_ANGLE
    this.controls.screenSpacePanning = true

    this.transformControls = new TransformControls(this.camera, this.canvas)
    this.transformControls.setSpace('local')
    this.scene.add(this.transformControls.getHelper())

    this.grid = new THREE.GridHelper(GRID_SIZE, GRID_DIVISIONS, GRID_COLOR_CENTER, GRID_COLOR_LINES)
    this.axes = new THREE.AxesHelper(AXES_SIZE)
    this.axes.position.y = AXES_OFFSET_Y

    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(GROUND_SHADOW_SIZE, GROUND_SHADOW_SIZE),
      new THREE.ShadowMaterial({ opacity: GROUND_SHADOW_OPACITY }),
    )
    this.ground.rotation.x = -Math.PI / 2
    this.ground.position.y = GROUND_PLANE_OFFSET_Y
    this.ground.receiveShadow = true

    this.scene.add(this.grid, this.axes, this.ground)
    this.addLights()
    this.applyCameraState(null)
    this.handleResize()

    this.resizeObserver = new ResizeObserver(() => this.handleResize())
    this.resizeObserver.observe(this.container)

    this.canvas.addEventListener('pointerdown', this.handlePointerDown)
    this.canvas.addEventListener('pointerup', this.handlePointerUp)
    this.controls.addEventListener('end', this.handleControlsEnd)
    this.transformControls.addEventListener('dragging-changed', this.handleTransformDraggingChange)

    this.startRenderLoop()
  }

  private addLights(): void {
    const hemisphere = new THREE.HemisphereLight(0xffffff, 0x9aa7b8, LIGHT_INTENSITY_HEMISPHERE)
    const directional = new THREE.DirectionalLight(0xffffff, LIGHT_INTENSITY_DIRECTIONAL)
    directional.position.set(LIGHT_POSITION.x, LIGHT_POSITION.y, LIGHT_POSITION.z)
    directional.castShadow = true
    directional.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE)
    directional.shadow.camera.near = SHADOW_CAMERA_NEAR
    directional.shadow.camera.far = SHADOW_CAMERA_FAR
    directional.shadow.camera.left = -SHADOW_CAMERA_BOUNDS
    directional.shadow.camera.right = SHADOW_CAMERA_BOUNDS
    directional.shadow.camera.top = SHADOW_CAMERA_BOUNDS
    directional.shadow.camera.bottom = -SHADOW_CAMERA_BOUNDS
    this.scene.add(hemisphere, directional)
  }

  private handleResize = (): void => {
    const width = this.container.clientWidth
    const height = this.container.clientHeight
    if (width === 0 || height === 0) {
      return
    }
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO))
    this.renderer.setSize(width, height, false)
  }

  private startRenderLoop(): void {
    const render = (): void => {
      if (this.disposed) {
        return
      }
      this.animationFrameId = window.requestAnimationFrame(render)
      this.controls.update()
      if (this.selectionHelper?.visible) {
        this.selectionHelper.update()
      }
      this.renderer.render(this.scene, this.camera)
    }
    this.animationFrameId = window.requestAnimationFrame(render)
  }

  private handlePointerDown = (event: PointerEvent): void => {
    this.pointerDownPosition = { x: event.clientX, y: event.clientY }
  }

  /** 视角操作结束时上报相机状态（旋转/平移/缩放都会触发 end）。 */
  private handleControlsEnd = (): void => {
    this.onCameraChange?.(this.getCameraState())
  }

  private handleTransformDraggingChange = (event: { value: unknown }): void => {
    const isDragging = Boolean(event.value)
    this.controls.enabled = !isDragging
    if (!isDragging) {
      this.commitSelectedTransform()
    }
  }

  private commitSelectedTransform(): void {
    const selection = this.selected
    if (!selection || !this.onTransformChange) {
      return
    }
    const target = this.resolveSelection(selection)
    if (!target) {
      return
    }
    const { position, rotation, scale } = target.node
    const radiansToDegrees = 180 / Math.PI
    this.onTransformChange(selection, {
      position: { x: position.x, y: position.y, z: position.z },
      rotation: {
        x: rotation.x * radiansToDegrees,
        y: rotation.y * radiansToDegrees,
        z: rotation.z * radiansToDegrees,
      },
      scale: { x: scale.x, y: scale.y, z: scale.z },
    })
  }

  /** 选中的业务实体 → Three.js 节点；对象还带“视觉是否就绪”标记。 */
  private resolveSelection(
    selection: SceneSelection,
  ): { node: THREE.Object3D; isReady: boolean } | null {
    if (selection.kind === 'group') {
      const node = this.groupNodes.get(selection.id)
      return node ? { node, isReady: true } : null
    }
    const managed = this.objects.get(selection.id)
    return managed ? { node: managed.group, isReady: managed.isReady } : null
  }

  /** 节点及其所有祖先都可见时才真正渲染（隐藏组会连带隐藏成员）。 */
  private isEffectivelyVisible(node: THREE.Object3D): boolean {
    let current: THREE.Object3D | null = node
    while (current) {
      if (!current.visible) {
        return false
      }
      current = current.parent
    }
    return true
  }

  private handlePointerUp = (event: PointerEvent): void => {
    const start = this.pointerDownPosition
    this.pointerDownPosition = null
    if (!start) {
      return
    }
    // 拖动视角时不触发选中，避免旋转操作误改选择
    const movedDistance = Math.hypot(event.clientX - start.x, event.clientY - start.y)
    if (movedDistance > CLICK_DRAG_THRESHOLD_PX) {
      return
    }
    this.onSelect(this.pickObjectId(event))
  }

  private pickObjectId(event: PointerEvent): string | null {
    const bounds = this.canvas.getBoundingClientRect()
    if (bounds.width === 0 || bounds.height === 0) {
      return null
    }
    this.pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1
    this.pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1
    this.raycaster.setFromCamera(this.pointer, this.camera)

    const candidates = [...this.objects.values()]
      .filter((managed) => this.isEffectivelyVisible(managed.group))
      .map((managed) => managed.group)
    const hit = this.raycaster.intersectObjects(candidates, true)[0]
    if (!hit) {
      return null
    }
    let node: THREE.Object3D | null = hit.object
    while (node && typeof node.userData.objectId !== 'string') {
      node = node.parent
    }
    const id = node?.userData.objectId
    return typeof id === 'string' ? id : null
  }

  /** 按 ID 增量同步场景：组的容器节点、对象归属与增删改，避免整场景重建。 */
  syncObjects(objects: SceneObject[], groups: SceneGroup[]): void {
    if (this.disposed) {
      return
    }

    this.syncGroups(groups)

    const incomingIds = new Set(objects.map((object) => object.id))

    for (const object of objects) {
      const existing = this.objects.get(object.id)
      const managed = existing ?? this.createManagedObject(object)
      if (!existing) {
        this.objects.set(object.id, managed)
      }
      // 对象可能被合入/移出组：父节点变化时 Three.js 会自动从旧父节点摘除。
      const parent = object.groupId
        ? (this.groupNodes.get(object.groupId) ?? this.scene)
        : this.scene
      if (managed.group.parent !== parent) {
        parent.add(managed.group)
      }
      this.applyObjectState(managed, object)
    }

    for (const [id, managed] of this.objects) {
      if (incomingIds.has(id)) {
        continue
      }
      managed.group.removeFromParent()
      this.clearVisual(managed)
      this.objects.delete(id)
      if (this.selected?.kind === 'object' && this.selected.id === id) {
        this.setSelected(null)
      }
    }

    this.pruneAssetScenes(objects)
    this.refreshSelection()
  }

  /**
   * 同步组容器节点：先建/更新全部节点，再按 `parentGroupId` 挂到父组，
   * 避免父子顺序不同导致子组先挂到场景根级。
   */
  private syncGroups(groups: SceneGroup[]): void {
    const incomingGroupIds = new Set(groups.map((group) => group.id))

    for (const group of groups) {
      let node = this.groupNodes.get(group.id)
      if (!node) {
        node = new THREE.Group()
        node.name = `group-${group.id}`
        node.userData.groupId = group.id
        this.groupNodes.set(group.id, node)
        this.scene.add(node)
      }
      this.applyGroupState(node, group)
    }

    for (const group of groups) {
      const node = this.groupNodes.get(group.id)
      if (!node) {
        continue
      }
      const parent = group.parentGroupId
        ? (this.groupNodes.get(group.parentGroupId) ?? this.scene)
        : this.scene
      if (node.parent !== parent) {
        parent.add(node)
      }
    }

    for (const [id, node] of this.groupNodes) {
      if (incomingGroupIds.has(id)) {
        continue
      }
      node.removeFromParent()
      this.groupNodes.delete(id)
      if (this.selected?.kind === 'group' && this.selected.id === id) {
        this.setSelected(null)
      }
    }
  }

  private applyGroupState(node: THREE.Group, group: SceneGroup): void {
    const { position, rotation, scale } = group.transform
    node.position.set(position.x, position.y, position.z)
    node.rotation.set(
      rotation.x * DEGREES_TO_RADIANS,
      rotation.y * DEGREES_TO_RADIANS,
      rotation.z * DEGREES_TO_RADIANS,
    )
    node.scale.set(scale.x, scale.y, scale.z)
    node.visible = group.visible
    node.name = group.name
  }

  private createManagedObject(object: SceneObject): ManagedObject {
    const group = new THREE.Group()
    group.name = `object-${object.id}`
    group.userData.objectId = object.id
    const managed = { group, geometrySignature: '', isReady: false, usesSharedAsset: false }
    this.replaceVisual(managed, object)
    return managed
  }

  private applyObjectState(managed: ManagedObject, object: SceneObject): void {
    const geometrySignature = getGeometrySignature(object)
    if (managed.geometrySignature !== geometrySignature) {
      this.replaceVisual(managed, object)
    }

    const { position, rotation, scale } = object.transform
    managed.group.position.set(position.x, position.y, position.z)
    managed.group.rotation.set(
      rotation.x * DEGREES_TO_RADIANS,
      rotation.y * DEGREES_TO_RADIANS,
      rotation.z * DEGREES_TO_RADIANS,
    )
    managed.group.scale.set(scale.x, scale.y, scale.z)
    managed.group.visible = object.visible
    managed.group.name = object.name
  }

  private replaceVisual(managed: ManagedObject, object: SceneObject): void {
    this.clearVisual(managed)
    const signature = getGeometrySignature(object)
    managed.geometrySignature = signature
    if (object.type === 'importedMesh' || object.type === 'presetMesh') {
      const source = this.resolveVisualSource(object)
      if (!source) {
        return
      }
      void this.loadAssetScene(source).then(
        (root) => {
          // 期间对象可能被删除或改写（资源/节点变化），只接受仍然匹配的加载结果。
          if (
            this.disposed ||
            this.objects.get(object.id) !== managed ||
            managed.geometrySignature !== signature
          ) {
            return
          }
          this.attachImportedVisual(managed, object, root)
        },
        (error: unknown) => {
          managed.isReady = false
          this.onAssetError?.(
            object.id,
            error instanceof Error ? error : new Error('无法读取模型资源'),
          )
        },
      )
      return
    }

    const geometry = createGeometry(object.type, object.geometry)
    const material = new THREE.MeshStandardMaterial({
      color: object.color,
      roughness: MATERIAL_ROUGHNESS,
      metalness: MATERIAL_METALNESS,
      side: isDoubleSided(object.type) ? THREE.DoubleSide : THREE.FrontSide,
    })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = object.name
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.rotation.copy(getMeshBaseRotation(object.type))
    mesh.userData.objectId = object.id
    managed.group.add(mesh)
    managed.isReady = true
  }

  /** 移除对象当前视觉；GLB 资源被多个对象共享，交由缓存统一释放。 */
  private clearVisual(managed: ManagedObject): void {
    for (const child of [...managed.group.children]) {
      managed.group.remove(child)
      if (!managed.usesSharedAsset) {
        disposeNodeResources(child)
      }
    }
    managed.usesSharedAsset = false
  }

  /** 解析对象的 GLB 来源：预设模型走前端静态资源，导入模型走项目上传资源。 */
  private resolveVisualSource(object: SceneObject): AssetVisualSource | null {
    if (object.type === 'presetMesh') {
      if (!object.presetId || !this.loadPreset) {
        this.onAssetError?.(object.id, new Error('未配置预设模型读取能力'))
        return null
      }
      return {
        cacheKey: `${PRESET_SCENE_CACHE_PREFIX}${object.presetId}`,
        sourceId: object.presetId,
        load: this.loadPreset,
      }
    }
    if (!object.assetId || !this.loadAsset) {
      this.onAssetError?.(object.id, new Error('未配置导入模型资源读取能力'))
      return null
    }
    return { cacheKey: object.assetId, sourceId: object.assetId, load: this.loadAsset }
  }

  /** 加载并缓存 GLB 节点树；同一来源的对象（含拆分对象）共用一次下载与解析。 */
  private loadAssetScene(source: AssetVisualSource): Promise<THREE.Group> {
    const cached = this.assetScenes.get(source.cacheKey)
    if (cached) {
      return Promise.resolve(cached)
    }
    const pending = this.assetLoads.get(source.cacheKey)
    if (pending) {
      return pending
    }
    const promise = (async () => {
      const data = await source.load(source.sourceId)
      const gltf = await parseGlb(data)
      if (this.disposed) {
        disposeNodeResources(gltf.scene)
        throw new Error('3D 视口已释放，无法继续加载模型')
      }
      this.assetScenes.set(source.cacheKey, gltf.scene)
      return gltf.scene
    })()
    this.assetLoads.set(source.cacheKey, promise)
    // 无论成功失败都清掉进行中标记：失败时允许后续重试。
    promise.then(
      () => this.assetLoads.delete(source.cacheKey),
      () => this.assetLoads.delete(source.cacheKey),
    )
    return promise
  }

  /**
   * 把 GLB 节点挂到对象分组下。
   *
   * 拆分对象只渲染目标网格：世界旋转/缩放留在网格上，世界位置写入对象变换，
   * 使 Gizmo 原点与旋转中心都落在网格自身的坐标原点上。
   */
  private attachImportedVisual(
    managed: ManagedObject,
    object: SceneObject,
    root: THREE.Group,
  ): void {
    const node = object.nodePath === undefined ? root : findNodeByPath(root, object.nodePath)
    if (!node) {
      managed.isReady = false
      this.onAssetError?.(object.id, new Error('模型中找不到该网格，请重新导入文件'))
      return
    }
    const visual = node.clone(object.nodePath === undefined)
    if (object.nodePath !== undefined) {
      node.updateWorldMatrix(true, false)
      const worldPosition = new THREE.Vector3()
      const worldQuaternion = new THREE.Quaternion()
      const worldScale = new THREE.Vector3()
      node.matrixWorld.decompose(worldPosition, worldQuaternion, worldScale)
      visual.position.set(0, 0, 0)
      visual.quaternion.copy(worldQuaternion)
      visual.scale.copy(worldScale)
    }
    visual.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.userData.objectId = object.id
        child.castShadow = true
        child.receiveShadow = true
      }
    })
    managed.group.add(visual)
    managed.usesSharedAsset = true
    managed.isReady = true
    this.applyObjectState(managed, object)
    if (this.selected?.kind === 'object' && this.selected.id === object.id) {
      this.refreshSelection()
    }
  }

  /** 释放不再被任何对象引用的 GLB 缓存（含预设模型缓存）。 */
  private pruneAssetScenes(objects: readonly SceneObject[]): void {
    const usedKeys = new Set<string>()
    for (const object of objects) {
      if (object.type === 'importedMesh' && object.assetId) {
        usedKeys.add(object.assetId)
      }
      if (object.type === 'presetMesh' && object.presetId) {
        usedKeys.add(`${PRESET_SCENE_CACHE_PREFIX}${object.presetId}`)
      }
    }
    for (const [cacheKey, scene] of this.assetScenes) {
      if (usedKeys.has(cacheKey)) {
        continue
      }
      disposeNodeResources(scene)
      this.assetScenes.delete(cacheKey)
    }
  }

  /** 高亮选中的对象或组；传 null 清除高亮。 */
  setSelected(selection: SceneSelection | null): void {
    if (this.disposed) {
      return
    }
    this.selected = selection
    this.refreshSelection()
  }

  /** 依据当前选中实体重新挂载 TransformControls 与包围盒高亮。 */
  private refreshSelection(): void {
    if (this.disposed) {
      return
    }
    this.disposeSelectionHelper()

    const selection = this.selected
    const target = selection ? this.resolveSelection(selection) : null
    if (!selection || !target || !this.isEffectivelyVisible(target.node)) {
      this.transformControls.detach()
      return
    }
    if (selection.kind === 'object' && !target.isReady) {
      this.transformControls.detach()
      return
    }

    // 只读查看模式只保留选中高亮，不挂载 Gizmo，避免看起来可以拖动。
    if (this.transformEnabled) {
      this.transformControls.attach(target.node)
    } else {
      this.transformControls.detach()
    }
    // 空组没有网格，BoxHelper 会得到退化包围盒，此时只保留 Gizmo。
    if (target.node.children.length === 0) {
      return
    }
    const helper = new THREE.BoxHelper(target.node, SELECTION_BOX_COLOR)
    const material = helper.material as THREE.LineBasicMaterial
    material.depthTest = false
    helper.renderOrder = SELECTION_HELPER_RENDER_ORDER
    this.scene.add(helper)
    this.selectionHelper = helper
  }

  private disposeSelectionHelper(): void {
    if (!this.selectionHelper) {
      return
    }
    this.scene.remove(this.selectionHelper)
    disposeNodeResources(this.selectionHelper)
    this.selectionHelper = null
  }

  setGridVisible(visible: boolean): void {
    this.grid.visible = visible
  }

  setAxesVisible(visible: boolean): void {
    this.axes.visible = visible
  }

  setTransformMode(mode: TransformMode): void {
    this.transformControls.setMode(mode)
  }

  /** 只读模式下不挂载 Gizmo；恢复可编辑时会按当前选中重新挂载。 */
  setTransformEnabled(enabled: boolean): void {
    if (this.transformEnabled === enabled) {
      return
    }
    this.transformEnabled = enabled
    this.refreshSelection()
  }

  focusSelected(): boolean {
    const selection = this.selected
    if (!selection) {
      return false
    }
    const target = this.resolveSelection(selection)
    if (!target || !this.isEffectivelyVisible(target.node)) {
      return false
    }
    if (selection.kind === 'object' && !target.isReady) {
      return false
    }

    const bounds = new THREE.Box3().setFromObject(target.node)
    // 空组没有任何网格，没有可聚焦的包围球。
    if (bounds.isEmpty()) {
      return false
    }
    const sphere = bounds.getBoundingSphere(new THREE.Sphere())
    const direction = this.camera.position.clone().sub(this.controls.target)
    if (direction.lengthSq() === 0) {
      direction.set(1, 1, 1)
    }
    direction.normalize()

    const verticalHalfFov = THREE.MathUtils.degToRad(this.camera.fov / 2)
    const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * this.camera.aspect)
    const limitingHalfFov = Math.min(verticalHalfFov, horizontalHalfFov)
    const distance = Math.max(
      ORBIT_MIN_DISTANCE,
      (sphere.radius * CAMERA_FOCUS_PADDING) / Math.sin(limitingHalfFov),
    )
    this.controls.maxDistance = Math.max(ORBIT_MAX_DISTANCE, distance)
    this.camera.far = Math.max(CAMERA_FAR, distance + sphere.radius * 2)
    this.controls.target.copy(sphere.center)
    this.camera.position.copy(sphere.center).addScaledVector(direction, distance)
    this.camera.updateProjectionMatrix()
    this.controls.update()
    this.onCameraChange?.(this.getCameraState())
    return true
  }

  /** 读取当前相机状态用于保存项目。 */
  getCameraState(): CameraState {
    const { position } = this.camera
    const { target } = this.controls
    return {
      position: { x: position.x, y: position.y, z: position.z },
      target: { x: target.x, y: target.y, z: target.z },
    }
  }

  async exportGlb(selection?: SceneSelection): Promise<ArrayBuffer> {
    if (selection) {
      const target = this.resolveSelection(selection)
      if (!target) {
        throw new Error(selection.kind === 'group' ? '所选组不存在' : '所选对象不存在')
      }
      if (!this.isEffectivelyVisible(target.node)) {
        throw new Error('隐藏对象不能导出')
      }
      if (selection.kind === 'object' && !target.isReady) {
        throw new Error('模型尚未加载完成')
      }
      if (selection.kind === 'group') {
        const pending = [...this.objects.values()].some(
          (managed) => managed.group.parent === target.node && !managed.isReady,
        )
        if (pending) {
          throw new Error('模型尚未加载完成')
        }
      }
      return exportGlbFile([target.node])
    }

    const visibleObjects = [...this.objects.values()].filter((managed) =>
      this.isEffectivelyVisible(managed.group),
    )
    for (const item of visibleObjects) {
      if (!item.isReady) {
        throw new Error('模型尚未加载完成')
      }
    }
    if (visibleObjects.length === 0) {
      throw new Error('没有可导出的对象')
    }
    return exportGlbFile(visibleObjects.map((item) => item.group))
  }

  async inspectGlb(data: ArrayBuffer): Promise<GlbInspection> {
    const gltf = await parseGlb(data)
    const inspection = collectGlbMeshes(gltf.scene)
    disposeNodeResources(gltf.scene)
    return inspection
  }

  /** 应用相机状态；传 null 回到默认视角。 */
  applyCameraState(state: CameraState | null): void {
    const position = state?.position ?? CAMERA_DEFAULT_POSITION
    const target = state?.target ?? CAMERA_DEFAULT_TARGET
    const distance = Math.hypot(position.x - target.x, position.y - target.y, position.z - target.z)
    this.controls.maxDistance = Math.max(ORBIT_MAX_DISTANCE, distance)
    this.camera.far = Math.max(CAMERA_FAR, distance * 2)
    this.camera.position.set(position.x, position.y, position.z)
    this.controls.target.set(target.x, target.y, target.z)
    this.controls.update()
    this.camera.updateProjectionMatrix()
  }

  resetView(): void {
    this.applyCameraState(null)
  }

  /** 释放全部 GPU 资源与事件监听。组件卸载时必须调用。 */
  dispose(): void {
    if (this.disposed) {
      return
    }
    this.disposed = true

    window.cancelAnimationFrame(this.animationFrameId)
    this.resizeObserver.disconnect()
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown)
    this.canvas.removeEventListener('pointerup', this.handlePointerUp)
    this.controls.removeEventListener('end', this.handleControlsEnd)
    this.transformControls.removeEventListener(
      'dragging-changed',
      this.handleTransformDraggingChange,
    )

    this.disposeSelectionHelper()
    for (const managed of this.objects.values()) {
      managed.group.removeFromParent()
      this.clearVisual(managed)
    }
    this.objects.clear()
    for (const node of this.groupNodes.values()) {
      node.removeFromParent()
    }
    this.groupNodes.clear()

    // 缓存里的节点树持有共享几何体/材质，必须在所有对象视觉移除后释放。
    for (const scene of this.assetScenes.values()) {
      disposeNodeResources(scene)
    }
    this.assetScenes.clear()
    this.assetLoads.clear()

    this.controls.dispose()
    this.transformControls.dispose()
    const transformHelper = this.transformControls.getHelper()
    this.scene.remove(transformHelper)
    this.scene.remove(this.grid, this.axes, this.ground)
    disposeNodeResources(this.grid)
    disposeNodeResources(this.axes)
    disposeNodeResources(this.ground)
    this.scene.clear()

    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}
