// Levels of detail for the 3D books (frida3d, rex3d). tools/slim.mjs packs every model with several lists of triangles over the same
// vertices; each time something is drawn, the lightest list that still looks right at that size is taken. Shadows get a light one.
// Works by itself for everything made from the library: props, figures, clones, many().
import { Mesh, Vector2, Vector3 } from "three";

const eye = new Vector3(), v = new Vector3(), size = new Vector2();
const CROWD = 1.6; // of many copies only one or two are the nearest: the rest decides
const ENOUGH = 0.85; // a list made for a little less will do
const length = (e, k = 0) => Math.hypot(e[k], e[k + 1], e[k + 2]);

/** after loading: where each list of triangles is */
export function gatherLods(root) {
  root.traverse((o) => {
    const g = o.geometry, lods = g?.userData.lods;
    if (!lods || !Array.isArray(lods[0])) return;
    let start = 0;
    g.userData.lods = lods.map(([px, count]) => ({ px, count, start: (start += count) - count }));
    g.setDrawRange(0, lods[0][1]);
  });
}

/** pixels a metre of the model gets on the screen at its nearest point */
function nearness(o, camera, height) {
  const e = o.matrixWorld.elements, unit = o.userData.unit || 1;
  eye.setFromMatrixPosition(camera.matrixWorld);
  let near = Infinity, scale;
  if (o.isSkinnedMesh) { // the nearest bone, and what is round it
    let best = -1;
    for (const b of o.skeleton.bones) {
      const s = length(b.matrixWorld.elements), d = Math.max(0.3, v.setFromMatrixPosition(b.matrixWorld).distanceTo(eye) - 0.2 * s);
      if (s / d > best) { best = s / d; near = d; scale = s; }
    }
  } else {
    const g = o.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const { center, radius } = g.boundingSphere;
    scale = length(e);
    if (o.isInstancedMesh) {
      const M = o.instanceMatrix.array, s0 = scale;
      let best = 0;
      for (let i = 0; i < o.count; i++) {
        const k = i * 16, s = s0 * length(M, k);
        const d = Math.max(0.3, v.set(M[k + 12], M[k + 13], M[k + 14]).applyMatrix4(o.matrixWorld).distanceTo(eye) - radius * s);
        if (s / d > best) { best = s / d; near = d * CROWD; scale = s; }
      }
    } else near = v.copy(center).applyMatrix4(o.matrixWorld).distanceTo(eye) - radius * scale;
    scale /= unit;
  }
  return (scale * height) / 2 / Math.tan((camera.fov * Math.PI) / 360) / Math.max(0.3, near);
}

function pick(geometry, px) {
  const { lods } = geometry.userData;
  let i = lods.length - 1;
  while (i > 0 && lods[i].px < px * ENOUGH) i--;
  geometry.setDrawRange(lods[i].start, lods[i].count);
}
const several = (geometry) => geometry.userData.lods?.length > 1;

Mesh.prototype.onBeforeRender = function (renderer, scene, camera, geometry) {
  if (several(geometry) && camera.isPerspectiveCamera) pick(geometry, nearness(this, camera, renderer.getSize(size).y));
};
Mesh.prototype.onBeforeShadow = function (renderer, object, camera, shadowCamera, geometry) {
  if (!several(geometry)) return;
  let s = this.isSkinnedMesh ? length(this.skeleton.bones[0].matrixWorld.elements) : length(this.matrixWorld.elements) / (this.userData.unit || 1);
  if (this.isInstancedMesh) s *= length(this.instanceMatrix.array);
  pick(geometry, (s * 0.7 * 2048) / (shadowCamera.right - shadowCamera.left)); // a dot of the shadow map is enough
};
