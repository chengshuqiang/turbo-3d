import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import type request from 'supertest'
import { API_PREFIX, AUTH_CSRF_HEADER_NAME } from '@3d-studio/shared'
import type {
  ApiErrorBody,
  Project,
  ProjectListData,
  SceneGroup,
  SceneObject,
} from '@3d-studio/shared'
import { createAuthenticatedAgent, createTestContext } from './helpers/create-test-context.ts'
import type { TestContext } from './helpers/create-test-context.ts'

const PROJECTS_URL = `${API_PREFIX}/projects`
const HTTP_STATUS_OK = 200
const HTTP_STATUS_CREATED = 201
const HTTP_STATUS_BAD_REQUEST = 400
const HTTP_STATUS_NOT_FOUND = 404
const HTTP_STATUS_PAYLOAD_TOO_LARGE = 413

function buildObject(overrides: Partial<SceneObject> = {}): SceneObject {
  return {
    id: crypto.randomUUID(),
    name: '立方体 1',
    type: 'box',
    visible: true,
    color: '#5b8def',
    transform: {
      position: { x: 0, y: 0.5, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
    ...overrides,
  }
}

function buildGroup(overrides: Partial<SceneGroup> = {}): SceneGroup {
  return {
    id: crypto.randomUUID(),
    name: '车轮组',
    visible: true,
    transform: {
      position: { x: 1, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
    ...overrides,
  }
}

type TestAgent = ReturnType<typeof request.agent>

/** 从统一响应外壳中取出业务数据。 */
function dataOf<T>(response: { body: unknown }): T {
  return (response.body as { data: T }).data
}

function createProjectRequest(agent: TestAgent, csrfToken: string) {
  return {
    get: (path: string) => agent.get(path),
    post: (path: string) => agent.post(path).set(AUTH_CSRF_HEADER_NAME, csrfToken),
    put: (path: string) => agent.put(path).set(AUTH_CSRF_HEADER_NAME, csrfToken),
    delete: (path: string) => agent.delete(path).set(AUTH_CSRF_HEADER_NAME, csrfToken),
  }
}

describe('projects API', () => {
  let context: TestContext
  let client: ReturnType<typeof createProjectRequest>

  beforeEach(async () => {
    context = createTestContext()
    const authenticated = await createAuthenticatedAgent(context.app)
    client = createProjectRequest(authenticated.agent, authenticated.csrfToken)
  })

  afterEach(() => {
    context.cleanup()
  })

  it('创建项目并返回完整对象', async () => {
    const objects = [buildObject()]
    const response = await client
      .post(PROJECTS_URL)
      .send({ name: '我的场景', description: '第一个项目', objects })
      .expect(HTTP_STATUS_CREATED)

    const project = dataOf<Project>(response)
    expect(project.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(project.name).toBe('我的场景')
    expect(project.objectCount).toBe(1)
    expect(project.objects[0]?.color).toBe('#5b8def')
    expect(project.camera).toBeNull()
    expect(new Date(project.createdAt).toString()).not.toBe('Invalid Date')
  })

  it('缺省字段使用默认值（空场景、空描述）', async () => {
    const response = await client
      .post(PROJECTS_URL)
      .send({ name: '空项目' })
      .expect(HTTP_STATUS_CREATED)

    const project = dataOf<Project>(response)
    expect(project.description).toBe('')
    expect(project.objects).toEqual([])
    expect(project.objectCount).toBe(0)
  })

  it('首次读取列表时创建默认汽车项目且不会重复创建', async () => {
    const first = await client.get(PROJECTS_URL).expect(HTTP_STATUS_OK)
    const firstBody = dataOf<ProjectListData>(first)
    expect(firstBody.page.totalPage).toBe(1)
    expect(firstBody.list[0]?.name).toBe('我的汽车')

    const detail = await client
      .get(`${PROJECTS_URL}/${firstBody.list[0]?.id}`)
      .expect(HTTP_STATUS_OK)
    const project = dataOf<Project>(detail)
    const names = project.objects.map((object) => object.name)
    expect(names).toEqual(
      expect.arrayContaining([
        'Car Body',
        'Cabin',
        'Roof',
        'Left Front Wheel',
        'Right Front Wheel',
        'Left Rear Wheel',
        'Right Rear Wheel',
        'Left Headlight',
        'Right Headlight',
        'Left Taillight',
        'Right Taillight',
        'Front Bumper',
        'Rear Bumper',
      ]),
    )
    expect(project.objects.filter((object) => object.type === 'cylinder')).toHaveLength(4)
    expect(project.camera).not.toBeNull()
    expect(project.groups).toHaveLength(1)
    expect(project.groups[0]?.name).toBe('Car')
    expect(project.objects.every((object) => object.groupId === project.groups[0]?.id)).toBe(true)

    const second = await client.get(PROJECTS_URL).expect(HTTP_STATUS_OK)
    expect(dataOf<ProjectListData>(second).page.totalPage).toBe(1)
  })

  it('保存组并让成员对象引用组，读取与更新后仍然保留', async () => {
    const group = buildGroup()
    const objects = [
      buildObject({ groupId: group.id }),
      buildObject({ name: '未分组球', type: 'sphere' }),
    ]

    const created = await client
      .post(PROJECTS_URL)
      .send({ name: '分组场景', objects, groups: [group] })
      .expect(HTTP_STATUS_CREATED)
    const project = dataOf<Project>(created)

    expect(project.groups).toEqual([group])
    expect(project.objects[0]?.groupId).toBe(group.id)
    expect(project.objects[1]?.groupId).toBeUndefined()

    const updated = await client
      .put(`${PROJECTS_URL}/${project.id}`)
      .send({ groups: [{ ...group, name: '改名后的组' }] })
      .expect(HTTP_STATUS_OK)
    expect(dataOf<Project>(updated).groups[0]?.name).toBe('改名后的组')

    const fetched = await client.get(`${PROJECTS_URL}/${project.id}`).expect(HTTP_STATUS_OK)
    expect(dataOf<Project>(fetched).groups[0]?.name).toBe('改名后的组')
    expect(dataOf<Project>(fetched).objects[0]?.groupId).toBe(group.id)
  })

  it('对象引用不存在的组时拒绝保存', async () => {
    const response = await client
      .post(PROJECTS_URL)
      .send({ name: '坏引用', objects: [buildObject({ groupId: crypto.randomUUID() })] })
      .expect(HTTP_STATUS_BAD_REQUEST)

    const body = response.body as ApiErrorBody
    expect(body.code).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(body.msg).toContain('引用了不存在的组')
  })

  it('组重复 ID 被拒绝', async () => {
    const group = buildGroup()
    const response = await client
      .post(PROJECTS_URL)
      .send({ name: '重复组', objects: [], groups: [group, { ...group }] })
      .expect(HTTP_STATUS_BAD_REQUEST)

    expect((response.body as ApiErrorBody).msg).toContain('组 ID 不能重复')
  })

  it('嵌套组保存后保留父组关系', async () => {
    const parent = buildGroup({ name: '车身' })
    const child = buildGroup({ name: '车门', parentGroupId: parent.id })
    const object = buildObject({ groupId: child.id })

    const created = await client
      .post(PROJECTS_URL)
      .send({ name: '嵌套组', objects: [object], groups: [parent, child] })
      .expect(HTTP_STATUS_CREATED)
    const project = dataOf<Project>(created)

    expect(project.groups.find((group) => group.id === child.id)?.parentGroupId).toBe(parent.id)
    expect(project.groups.find((group) => group.id === parent.id)?.parentGroupId).toBeUndefined()
  })

  it('组把自己作为父组时拒绝保存', async () => {
    const group = buildGroup()
    const response = await client
      .post(PROJECTS_URL)
      .send({ name: '自引用组', objects: [], groups: [{ ...group, parentGroupId: group.id }] })
      .expect(HTTP_STATUS_BAD_REQUEST)

    expect((response.body as ApiErrorBody).msg).toContain('不能作为自己的父组')
  })

  it('父子关系成环时拒绝保存', async () => {
    const first = buildGroup({ name: '组 A' })
    const second = buildGroup({ name: '组 B', parentGroupId: first.id })
    const response = await client
      .post(PROJECTS_URL)
      .send({
        name: '环形组',
        objects: [],
        groups: [{ ...first, parentGroupId: second.id }, second],
      })
      .expect(HTTP_STATUS_BAD_REQUEST)

    expect((response.body as ApiErrorBody).msg).toContain('循环引用')
  })

  it('父组不存在时拒绝保存', async () => {
    const group = buildGroup({ parentGroupId: crypto.randomUUID() })
    const response = await client
      .post(PROJECTS_URL)
      .send({ name: '悬空父组', objects: [], groups: [group] })
      .expect(HTTP_STATUS_BAD_REQUEST)

    expect((response.body as ApiErrorBody).msg).toContain('引用了不存在的父组')
  })

  it('复制项目时生成独立副本且不影响原项目', async () => {
    const objects = [buildObject()]
    const created = await client
      .post(PROJECTS_URL)
      .send({ name: '原始项目', description: '可复制', objects })
      .expect(HTTP_STATUS_CREATED)
    const original = dataOf<Project>(created)

    const copied = await client
      .post(`${PROJECTS_URL}/${original.id}/duplicate`)
      .expect(HTTP_STATUS_CREATED)
    const copy = dataOf<Project>(copied)

    expect(copy.id).not.toBe(original.id)
    expect(copy.name).toBe('原始项目 副本')
    expect(copy.description).toBe('可复制')
    expect(copy.objects).toEqual(original.objects)

    const list = await client.get(PROJECTS_URL).expect(HTTP_STATUS_OK)
    expect(dataOf<ProjectListData>(list).list).toHaveLength(2)

    const originalAfter = await client.get(`${PROJECTS_URL}/${original.id}`).expect(HTTP_STATUS_OK)
    expect(dataOf<Project>(originalAfter).name).toBe('原始项目')

    const other = await createAuthenticatedAgent(context.app, 'duplicate-other@example.test')
    await other.agent
      .post(`${PROJECTS_URL}/${original.id}/duplicate`)
      .set(AUTH_CSRF_HEADER_NAME, other.csrfToken)
      .expect(HTTP_STATUS_NOT_FOUND)
  })

  it('项目目录被移除后，读取列表会重建目录并创建默认汽车项目', async () => {
    const projectsDirectory = path.join(context.dataDir, 'projects')
    fs.rmSync(projectsDirectory, { recursive: true, force: true })

    const response = await client.get(PROJECTS_URL).expect(HTTP_STATUS_OK)

    const body = dataOf<ProjectListData>(response)
    expect(body.page.totalPage).toBe(1)
    expect(body.list[0]?.name).toBe('我的汽车')
    expect(fs.existsSync(projectsDirectory)).toBe(true)
  })

  it('列表返回分页信息并按更新时间倒序', async () => {
    await client.post(PROJECTS_URL).send({ name: '项目 A' }).expect(HTTP_STATUS_CREATED)
    await client.post(PROJECTS_URL).send({ name: '项目 B' }).expect(HTTP_STATUS_CREATED)

    const response = await client
      .get(PROJECTS_URL)
      .query({ limit: 20, offset: 0 })
      .expect(HTTP_STATUS_OK)

    const body = dataOf<ProjectListData>(response)
    expect(body.page.totalPage).toBe(1)
    expect(body.page.pageSize).toBe(20)
    expect(body.page.curPage).toBe(1)
    expect(body.list).toHaveLength(2)
    expect(body.list[0]?.name).toBe('项目 B')
  })

  it('limit 超出允许范围时返回校验错误', async () => {
    const response = await client
      .get(PROJECTS_URL)
      .query({ limit: 500 })
      .expect(HTTP_STATUS_BAD_REQUEST)

    const body = response.body as ApiErrorBody
    expect(body.code).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(body.data.details?.[0]?.path).toBe('limit')
  })

  it('按 ID 读取项目', async () => {
    const created = await client
      .post(PROJECTS_URL)
      .send({ name: '读取测试', objects: [buildObject({ type: 'sphere' })] })
      .expect(HTTP_STATUS_CREATED)

    const project = dataOf<Project>(created)
    const response = await client.get(`${PROJECTS_URL}/${project.id}`).expect(HTTP_STATUS_OK)
    expect(dataOf<Project>(response).objects[0]?.type).toBe('sphere')
  })

  it('以可编辑 JSON 文件保存场景，并读取编辑器中的更新', async () => {
    const created = await client
      .post(PROJECTS_URL)
      .send({ name: 'JSON 场景', objects: [buildObject()] })
      .expect(HTTP_STATUS_CREATED)
    const project = dataOf<Project>(created)
    const projectPath = path.join(context.dataDir, 'projects', `${project.id}.json`)
    const savedFile = JSON.parse(fs.readFileSync(projectPath, 'utf8')) as {
      formatVersion: number
      name: string
      objects: SceneObject[]
    }

    expect(savedFile.formatVersion).toBe(1)
    expect(savedFile.name).toBe('JSON 场景')

    fs.writeFileSync(
      projectPath,
      `${JSON.stringify({ ...savedFile, name: '由编辑器修改' }, null, 2)}\n`,
      'utf8',
    )
    const response = await client.get(`${PROJECTS_URL}/${project.id}`).expect(HTTP_STATUS_OK)
    expect(dataOf<Project>(response).name).toBe('由编辑器修改')
  })

  it('读取并更新旧项目时保留 isDefault 元数据', async () => {
    const created = await client
      .post(PROJECTS_URL)
      .send({ name: '旧字段兼容测试' })
      .expect(HTTP_STATUS_CREATED)
    const project = dataOf<Project>(created)
    const projectPath = path.join(context.dataDir, 'projects', `${project.id}.json`)
    const savedFile = JSON.parse(fs.readFileSync(projectPath, 'utf8')) as Record<string, unknown>
    fs.writeFileSync(
      projectPath,
      `${JSON.stringify({ ...savedFile, isDefault: false }, null, 2)}\n`,
      'utf8',
    )

    await client.get(PROJECTS_URL).expect(HTTP_STATUS_OK)
    await client.get(`${PROJECTS_URL}/${project.id}`).expect(HTTP_STATUS_OK)
    await client.post(PROJECTS_URL).send({ name: '旧项目旁新建' }).expect(HTTP_STATUS_CREATED)
    await client
      .put(`${PROJECTS_URL}/${project.id}`)
      .send({ name: '更新后的旧项目' })
      .expect(HTTP_STATUS_OK)

    const updatedFile = JSON.parse(fs.readFileSync(projectPath, 'utf8')) as Record<string, unknown>
    expect(updatedFile.isDefault).toBe(false)
  })

  it('更新项目时整体替换对象并保留未提供字段', async () => {
    const created = await client
      .post(PROJECTS_URL)
      .send({ name: '原名', description: '原描述', objects: [buildObject()] })
      .expect(HTTP_STATUS_CREATED)

    const id = dataOf<Project>(created).id
    const renamed = buildObject({ name: '改名后的球', type: 'cylinder' })

    const response = await client
      .put(`${PROJECTS_URL}/${id}`)
      .send({ name: '新名字', objects: [renamed] })
      .expect(HTTP_STATUS_OK)

    const project = dataOf<Project>(response)
    expect(project.name).toBe('新名字')
    expect(project.description).toBe('原描述')
    expect(project.objects).toHaveLength(1)
    expect(project.objects[0]?.type).toBe('cylinder')
    expect(project.objectCount).toBe(1)
  })

  it('删除项目后再次读取返回 404', async () => {
    const created = await client
      .post(PROJECTS_URL)
      .send({ name: '待删除' })
      .expect(HTTP_STATUS_CREATED)
    const id = dataOf<Project>(created).id

    await client.delete(`${PROJECTS_URL}/${id}`).expect(HTTP_STATUS_OK)
    const response = await client.get(`${PROJECTS_URL}/${id}`).expect(HTTP_STATUS_NOT_FOUND)
    expect((response.body as ApiErrorBody).code).toBe(HTTP_STATUS_NOT_FOUND)
  })

  it('重复删除返回 404', async () => {
    await client.delete(`${PROJECTS_URL}/${crypto.randomUUID()}`).expect(HTTP_STATUS_NOT_FOUND)
  })

  it('项目名为空时返回字段级校验明细', async () => {
    const response = await client
      .post(PROJECTS_URL)
      .send({ name: '   ' })
      .expect(HTTP_STATUS_BAD_REQUEST)

    const body = response.body as ApiErrorBody
    expect(body.code).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(body.data.details?.some((detail) => detail.path === 'name')).toBe(true)
  })

  it('对象颜色格式非法时被拒绝', async () => {
    const response = await client
      .post(PROJECTS_URL)
      .send({ name: '颜色测试', objects: [buildObject({ color: 'red' })] })
      .expect(HTTP_STATUS_BAD_REQUEST)

    const body = response.body as ApiErrorBody
    expect(body.data.details?.some((detail) => detail.path.endsWith('color'))).toBe(true)
  })

  it('对象类型非法时被拒绝', async () => {
    const invalidObject = { ...buildObject(), type: 'mesh' }
    const response = await client
      .post(PROJECTS_URL)
      .send({ name: '类型测试', objects: [invalidObject] })
      .expect(HTTP_STATUS_BAD_REQUEST)

    expect((response.body as ApiErrorBody).code).toBe(HTTP_STATUS_BAD_REQUEST)
  })

  it('保存新增网格类型的可编辑几何参数', async () => {
    const object = buildObject({
      name: '自定义环面结',
      type: 'torusKnot',
      geometry: { radius: 0.8, tube: 0.18, p: 3, q: 5, tubularSegments: 48 },
    })
    const response = await client
      .post(PROJECTS_URL)
      .send({ name: '参数化模型', objects: [object] })
      .expect(HTTP_STATUS_CREATED)

    const savedObject = dataOf<Project>(response).objects[0]
    expect(savedObject?.type).toBe('torusKnot')
    expect(savedObject?.geometry).toEqual(object.geometry)
  })

  it('拒绝不属于网格类型的参数与过高细分', async () => {
    const unsupportedParameter = buildObject({
      type: 'box',
      geometry: { radius: 0.5 },
    })
    const unsupportedResponse = await client
      .post(PROJECTS_URL)
      .send({ name: '错误参数', objects: [unsupportedParameter] })
      .expect(HTTP_STATUS_BAD_REQUEST)
    expect(
      (unsupportedResponse.body as ApiErrorBody).data.details?.some((detail) =>
        detail.path.endsWith('geometry.radius'),
      ),
    ).toBe(true)

    const excessiveSegments = buildObject({
      type: 'sphere',
      geometry: { widthSegments: 1000 },
    })
    await client
      .post(PROJECTS_URL)
      .send({ name: '过高细分', objects: [excessiveSegments] })
      .expect(HTTP_STATUS_BAD_REQUEST)
  })

  it('未知字段被拒绝（严格对象校验）', async () => {
    await client
      .post(PROJECTS_URL)
      .send({ name: '多余字段', unexpected: true })
      .expect(HTTP_STATUS_BAD_REQUEST)
  })

  it('请求体不是合法 JSON 时返回 MALFORMED_JSON', async () => {
    const response = await client
      .post(PROJECTS_URL)
      .set('Content-Type', 'application/json')
      .send('{"name": ')
      .expect(HTTP_STATUS_BAD_REQUEST)

    expect((response.body as ApiErrorBody).code).toBe(HTTP_STATUS_BAD_REQUEST)
  })

  it('未知路由返回统一 404 结构', async () => {
    const response = await client.get(`${API_PREFIX}/unknown`).expect(HTTP_STATUS_NOT_FOUND)
    expect((response.body as ApiErrorBody).code).toBe(HTTP_STATUS_NOT_FOUND)
  })

  it('错误响应携带请求 ID', async () => {
    const response = await client
      .get(`${PROJECTS_URL}/${crypto.randomUUID()}`)
      .set('x-request-id', 'test-request-id-0001')
      .expect(HTTP_STATUS_NOT_FOUND)

    expect((response.body as ApiErrorBody).data.requestId).toBe('test-request-id-0001')
  })

  it('更新不存在的项目返回 404', async () => {
    const response = await client
      .put(`${PROJECTS_URL}/${crypto.randomUUID()}`)
      .send({ name: '不存在' })
      .expect(HTTP_STATUS_NOT_FOUND)

    expect((response.body as ApiErrorBody).code).toBe(HTTP_STATUS_NOT_FOUND)
  })

  it('相机状态随项目持久化', async () => {
    const camera = {
      position: { x: 4, y: 5, z: 6 },
      target: { x: 1, y: 0.5, z: 0 },
    }
    const created = await client
      .post(PROJECTS_URL)
      .send({ name: '相机测试', camera })
      .expect(HTTP_STATUS_CREATED)

    const id = dataOf<Project>(created).id
    expect(dataOf<Project>(created).camera).toEqual(camera)

    const fetched = await client.get(`${PROJECTS_URL}/${id}`).expect(HTTP_STATUS_OK)
    expect(dataOf<Project>(fetched).camera).toEqual(camera)
  })

  it('未知查询参数被拒绝', async () => {
    const response = await client
      .get(PROJECTS_URL)
      .query({ unexpected: 'value' })
      .expect(HTTP_STATUS_BAD_REQUEST)

    expect((response.body as ApiErrorBody).code).toBe(HTTP_STATUS_BAD_REQUEST)
  })

  it('请求体超过上限时返回 413', async () => {
    const oversizedName = 'x'.repeat(1_200_000)
    const response = await client
      .post(PROJECTS_URL)
      .send({ name: oversizedName })
      .expect(HTTP_STATUS_PAYLOAD_TOO_LARGE)

    expect((response.body as ApiErrorBody).code).toBe(HTTP_STATUS_PAYLOAD_TOO_LARGE)
  })

  it('新建项目默认私有，列表项标注可见性与归属', async () => {
    const created = await client
      .post(PROJECTS_URL)
      .send({ name: '私有场景' })
      .expect(HTTP_STATUS_CREATED)
    const project = dataOf<Project>(created)
    expect(project.visibility).toBe('private')
    expect(project.ownedByMe).toBe(true)

    const list = await client.get(PROJECTS_URL).expect(HTTP_STATUS_OK)
    const item = dataOf<ProjectListData>(list).list.find((entry) => entry.id === project.id)
    expect(item?.visibility).toBe('private')
    expect(item?.ownedByMe).toBe(true)
  })

  it('切换为公开展示后，其他用户可只读查看但不能修改', async () => {
    const created = await client
      .post(PROJECTS_URL)
      .send({ name: '公开场景', objects: [buildObject()] })
      .expect(HTTP_STATUS_CREATED)
    const project = dataOf<Project>(created)

    const published = await client
      .put(`${PROJECTS_URL}/${project.id}`)
      .send({ visibility: 'public' })
      .expect(HTTP_STATUS_OK)
    expect(dataOf<Project>(published).visibility).toBe('public')

    const other = await createAuthenticatedAgent(context.app, 'viewer@example.test')

    const viewable = await other.agent.get(`${PROJECTS_URL}/${project.id}`).expect(HTTP_STATUS_OK)
    expect(dataOf<Project>(viewable).visibility).toBe('public')
    expect(dataOf<Project>(viewable).ownedByMe).toBe(false)

    const ownList = await other.agent
      .get(PROJECTS_URL)
      .query({ scope: 'own' })
      .expect(HTTP_STATUS_OK)
    expect(dataOf<ProjectListData>(ownList).list.some((item) => item.id === project.id)).toBe(false)

    const sharedList = await other.agent
      .get(PROJECTS_URL)
      .query({ scope: 'visible' })
      .expect(HTTP_STATUS_OK)
    const sharedItem = dataOf<ProjectListData>(sharedList).list.find(
      (item) => item.id === project.id,
    )
    expect(sharedItem?.ownedByMe).toBe(false)
    expect(sharedItem?.visibility).toBe('public')

    await other.agent
      .put(`${PROJECTS_URL}/${project.id}`)
      .set(AUTH_CSRF_HEADER_NAME, other.csrfToken)
      .send({ name: '越权改名' })
      .expect(HTTP_STATUS_NOT_FOUND)

    await other.agent
      .delete(`${PROJECTS_URL}/${project.id}`)
      .set(AUTH_CSRF_HEADER_NAME, other.csrfToken)
      .expect(HTTP_STATUS_NOT_FOUND)
  })

  it('私有项目对其他用户返回 404 且不出现在其场景库中', async () => {
    const created = await client
      .post(PROJECTS_URL)
      .send({ name: '私有场景' })
      .expect(HTTP_STATUS_CREATED)
    const project = dataOf<Project>(created)

    const other = await createAuthenticatedAgent(context.app, 'stranger@example.test')

    await other.agent.get(`${PROJECTS_URL}/${project.id}`).expect(HTTP_STATUS_NOT_FOUND)

    const sharedList = await other.agent
      .get(PROJECTS_URL)
      .query({ scope: 'visible' })
      .expect(HTTP_STATUS_OK)
    expect(dataOf<ProjectListData>(sharedList).list.some((item) => item.id === project.id)).toBe(
      false,
    )
  })

  it('非法 scope 参数被拒绝', async () => {
    const response = await client
      .get(PROJECTS_URL)
      .query({ scope: 'all' })
      .expect(HTTP_STATUS_BAD_REQUEST)

    expect((response.body as ApiErrorBody).code).toBe(HTTP_STATUS_BAD_REQUEST)
  })
})
