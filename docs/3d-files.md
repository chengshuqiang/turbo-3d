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
another default. Imported models are never attached to this project
implicitly; users still choose or open a project before importing. If a user
deletes every project, the next list request recreates one default car project
because the account again has zero projects.

## Import, editing, and export

- Supported import: self-contained glTF 2.0 binary `.glb` only, maximum 20 MiB.
- Import validation also limits parsed scenes to 1,000 meshes, 5,000 nodes, and
  10 million accessor elements.
- External textures/resources, `.gltf`, `.obj`, and `.stl` are not supported.
- Export: `.glb` for the selected object or currently visible scene. Exported
  files can be imported again.
- Imported models join the current scene and project object list. If no
  project is open, the user must open or create one; imports are not silently
  attached to an unrelated project.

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
