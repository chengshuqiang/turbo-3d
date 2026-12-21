# 3D generation and file handling

## Three-view generation status

The web client accepts front, side, and top reference images. Each image must
be a readable PNG or JPEG, at most 10 MiB, and no wider or taller than 4,096
pixels. Users can preview, replace, and remove images. The API validates the
uploaded bytes and associates assets and the generation task with the
authenticated project owner.

There is currently **no real image-to-3D AI provider configured or integrated**.
The API persists a trackable task and returns its explicit failed/unconfigured
status; it does not create a placeholder model or report AI success. No AI
provider environment variable is currently required. A future provider must
be called server-side through an adapter, with credentials read only from
server environment variables.

## Default car project

When a user has zero projects, `GET /api/v1/projects` creates one default
project named `我的汽车` before returning the list. The scene uses the same
`SceneObject` schema as the editor and contains editable geometry for the car
body, cabin, roof, windows, four wheels, headlights, taillights, and front/rear
bumpers. Objects have stable IDs, readable names, transforms, materials, and
group metadata.

The operation is idempotent: once any project exists, listing never creates
another default. If a user deletes every project, the next list request
recreates one default car project because the account again has zero projects.

The project library can also start a new unsaved draft from built-in templates:
blank scene, car showcase, interior room, product stage, and city block. Draft
templates use the same editable primitive objects as the editor and are only
persisted after the user saves them; they never modify existing projects.

## Import, editing, and export

- Supported import: self-contained glTF 2.0 binary `.glb` only, maximum 20 MiB.
- Import validation also limits parsed scenes to 1,000 meshes, 5,000 nodes, and
  10 million accessor elements.
- External textures/resources, `.gltf`, `.obj`, and `.stl` are not supported.
- Export: `.glb` for the selected object or currently visible scene. Exported
  files can be imported again.
- Importing a GLB creates a new project named after the file, uploads the model
  into that project, and opens it in the editor. Imported models are not
  attached to the currently open project.
- Imported files are split per mesh: every mesh node becomes its own editable
  `importedMesh` object that shares the uploaded asset and references its node
  through `nodePath` (a child-index chain such as `0/3/1`). Object transforms
  store the mesh world position; the node's own rotation and scale are
  recomputed from the asset when rendering, so original poses are preserved.
- Skinned meshes are skipped because separating them from their bone hierarchy
  loses the pose; the import reports how many were skipped. If a file has more
  mesh nodes than `SCENE_MAX_OBJECTS`, only the first objects are imported and
  the editor reports the truncation. Files without any mesh fall back to a
  single whole-file object without `nodePath`.
- If any upload or project update step fails, the newly created project is
  deleted so no empty or half-imported project remains.

## Preset models

The toolbar's “添加模型” menu also lists built-in preset models: three height
bands of the open-air opera stage (base, column frame with bracket sets, roof)
and six material parts of the watermill workshop. Preset GLB files ship with the
web app under `apps/web/public/models/presets` and are registered in
`packages/shared/src/preset-models.ts`.

Adding a preset creates a `presetMesh` object that stores `presetId` instead of
an uploaded `assetId`; the client fetches the static GLB and caches the parsed
scene by preset ID. Preset geometry is pre-centered offline (bottom edge on the
ground plane, centered on X/Z) so each part can be placed independently. The API
rejects unknown preset IDs, and preset objects that reference uploaded assets,
node paths, or primitive geometry parameters.

The opera stage source GLB contains a single mesh, primitive, and material, so
importing it can only produce one object. Its preset files are the offline split
of that mesh into three horizontal bands; the watermill presets come from its
existing per-material meshes.

## Persistence and authorization

Scene JSON stores object metadata, transforms, visibility, and asset
references. Binary GLB and reference image bytes are stored separately under
the business API data directory, scoped by project and generated resource ID.
Project save/reopen resolves those references. The API validates file
structure and limits independently of filename or browser MIME type, and
checks authentication and project ownership for resource operations.

The API permits at most 500 file assets per project. Deleting a project removes
its associated assets and task records. The API data directory is local to the
business service; do not share it between unrelated users or multiple
uncoordinated API instances.
